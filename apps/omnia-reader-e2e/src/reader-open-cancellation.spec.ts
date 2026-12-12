import { expect, test, type Page } from '@playwright/test';
import { createEpubFixture, createPdfFixture } from './publication-fixtures';

test.use({ serviceWorkers: 'block' });

test('returns to the PDF card during a delayed reader open and can reopen it', async ({
  page,
}) => {
  await importPublication(page, {
    name: 'slow.pdf',
    mimeType: 'application/pdf',
    buffer: createPdfFixture(),
  });
  const reader = page.getByRole('button', { name: 'Read PDF' });
  await reader.press('Enter');
  await expect(page.getByTestId('reader-page-status')).toHaveText(
    'Page 1 of 2',
  );
  await page.getByRole('slider', { name: 'Book progress' }).fill('100');
  await expect(page.getByTestId('reader-page-status')).toHaveText(
    'Page 2 of 2',
  );
  await page.goBack();

  const worker = '**/assets/pdfjs/pdf.worker.min.mjs';
  const deferred = Promise.withResolvers<void>();
  const requested = Promise.withResolvers<void>();
  await page.route(worker, async (route) => {
    requested.resolve();
    await deferred.promise;
    // The reader can destroy the intercepted worker before the route is released.
    await route.abort().catch(() => undefined);
  });
  await page.reload();
  const resume = page.getByRole('button', { name: 'Resume PDF' });
  try {
    await resume.press('Enter');
    await requested.promise;
    await returnFromLoading(page);
    await expect(resume).toBeFocused();
  } finally {
    deferred.resolve();
  }
  await page.unroute(worker);
  await page.reload();
  await resume.press('Enter');
  await expect(page.getByTestId('reader-page-status')).toHaveText(
    'Page 2 of 2',
  );
});

test('aborts an EPUB cover request when returning to the library', async ({
  page,
}) => {
  await importPublication(page, {
    name: 'slow.epub',
    mimeType: 'application/epub+zip',
    buffer: await createEpubFixture(),
  });
  const read = page.getByRole('button', { name: 'Read EPUB' });
  await expect(read).toBeVisible();

  await page.evaluate(() => {
    const fetchResource = window.fetch.bind(window);
    window.fetch = async (input, options) => {
      const response = await fetchResource(input, options);
      if (
        typeof input !== 'string' ||
        !input.startsWith('blob:') ||
        !response.headers.get('content-type')?.startsWith('image/')
      ) {
        return response;
      }
      document.documentElement.dataset['coverRequest'] = 'started';
      return new Promise<Response>((_resolve, reject) => {
        options?.signal?.addEventListener(
          'abort',
          () => {
            document.documentElement.dataset['coverRequest'] = 'aborted';
            reject(options.signal?.reason);
          },
          { once: true },
        );
      });
    };
  });

  await read.press('Enter');
  const root = page.locator('html');
  await expect(root).toHaveAttribute('data-cover-request', 'started');
  await returnFromLoading(page);
  await expect(root).toHaveAttribute('data-cover-request', 'aborted');
  await expect(read).toBeFocused();

  await page.reload();
  await read.press('Enter');
  await expect(page.getByTestId('reader-page-status')).toContainText(
    'in this section',
  );
});

async function returnFromLoading(page: Page): Promise<void> {
  const opening = page
    .getByRole('status')
    .filter({ hasText: 'Opening publication' });
  await expect(opening).toBeVisible();
  const back = page.getByRole('link', { name: 'Return to library' });
  await expect(back).toBeVisible();
  await back.press('Enter');
  await expect(
    page.getByRole('heading', { name: 'Library', exact: true }),
  ).toBeVisible();
  await expect(page.getByTestId('publication-viewport')).toHaveCount(0);
}

async function importPublication(
  page: Page,
  file: { name: string; mimeType: string; buffer: Buffer },
): Promise<void> {
  await page.goto('/library');
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Import books' }).click();
  await (await chooser).setFiles(file);
}
