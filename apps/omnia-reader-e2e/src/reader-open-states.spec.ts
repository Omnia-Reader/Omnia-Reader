import { expect, test, type Page } from '@playwright/test';
import { clearStoredPublicationBinaries } from './canonical-recovery-inventory';
import {
  createEncryptedPdfFixture,
  createPdfFixture,
} from './publication-fixtures';

test.use({ serviceWorkers: 'block' });

test('announces active loading and then distinguishes a PDF display failure', async ({
  page,
}) => {
  await importPdf(page, 'renderer.pdf', createPdfFixture());
  await page.reload();

  const worker = '**/assets/pdfjs/pdf.worker.min.mjs';
  const deferred = Promise.withResolvers<void>();
  await page.route(worker, async (route) => {
    await deferred.promise;
    await route.abort();
  });

  try {
    await page.getByRole('button', { name: 'Read PDF' }).press('Enter');
    await expect(
      page.getByRole('status').filter({ hasText: 'Opening publication' }),
    ).toBeVisible();
  } finally {
    deferred.resolve();
  }

  const failure = page.getByRole('alert');
  await expect(
    failure.getByRole('heading', {
      name: 'Could not display this publication',
    }),
  ).toBeVisible();
  const back = failure.getByRole('link', { name: 'Return to library' });
  await back.press('Enter');
  await page.unroute(worker);
  await page.reload();
  await page.getByRole('button', { name: 'Read PDF' }).press('Enter');
  await expect(page.getByTestId('reader-page-status')).toHaveText(
    'Page 1 of 2',
  );
});

test('labels a missing edition as unavailable and offers its library recovery path', async ({
  page,
}) => {
  await importPdf(page, 'missing.pdf', createPdfFixture());
  await page.getByRole('button', { name: 'Read PDF' }).press('Enter');
  await expect(page.getByTestId('reader-page-status')).toHaveText(
    'Page 1 of 2',
  );
  await clearStoredPublicationBinaries(page);
  await page.reload();

  const unavailable = page.getByRole('alert');
  await expect(
    unavailable.getByRole('heading', { name: 'Publication unavailable' }),
  ).toBeVisible();
  await expect(unavailable).toContainText(
    'Restore a copy of the exact edition.',
  );
  await unavailable
    .getByRole('link', { name: 'Return to library' })
    .press('Enter');
  await expect(
    page.getByRole('button', { name: 'PDF (Unavailable: missing)' }),
  ).toBeVisible();
});

test('shows a focused password challenge in place of active loading', async ({
  page,
}) => {
  await importPdf(page, 'protected.pdf', createEncryptedPdfFixture());
  await page.getByRole('button', { name: 'Read PDF' }).press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Protected PDF' });
  await expect(dialog.getByLabel('Password')).toBeFocused();
  await expect(
    page.getByRole('status').filter({ hasText: 'Opening publication' }),
  ).toHaveCount(0);
  await dialog.getByLabel('Password').fill('open-sesame');
  await dialog.getByRole('button', { name: 'Unlock' }).press('Enter');
  await expect(dialog).toHaveCount(0);
  await expect(page.getByTestId('reader-page-status')).toHaveText(
    'Page 1 of 2',
  );
});

test('cancels protected PDF opening, returns focus, and reopens without retaining a password', async ({
  page,
}) => {
  await importPdf(page, 'reopen-protected.pdf', createEncryptedPdfFixture());
  const read = page.getByRole('button', { name: 'Read PDF' });
  await read.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Protected PDF' });
  const password = dialog.getByLabel('Password');
  await expect(password).toBeFocused();
  await password.fill('Incomplete password');
  await dialog.getByRole('button', { name: 'Cancel' }).press('Enter');
  await expect(dialog).toHaveCount(0);
  await expect(page.getByTestId('publication-viewport')).toBeHidden();
  const back = page.getByRole('link', { name: 'Return to library' });
  await expect(back).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(read).toBeFocused();

  await read.press('Enter');
  await expect(password).toBeFocused();
  await expect(password).toHaveValue('');
  await password.fill('incorrect');
  const unlock = dialog.getByRole('button', { name: 'Unlock' });
  await unlock.press('Enter');
  await expect(dialog.getByRole('alert')).toContainText(/incorrect/i);
  await expect(password).toBeFocused();
  await expect(password).toHaveValue('');
  await password.fill('open-sesame');
  await unlock.press('Enter');
  await expect(dialog).toHaveCount(0);
  await expect(page.getByTestId('reader-page-status')).toHaveText(
    'Page 1 of 2',
  );
});

async function importPdf(
  page: Page,
  name: string,
  buffer: Buffer,
): Promise<void> {
  await page.goto('/library');
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Import books' }).click();
  await (await chooser).setFiles({ name, mimeType: 'application/pdf', buffer });
  await expect(page.getByRole('button', { name: 'Read PDF' })).toBeVisible();
}
