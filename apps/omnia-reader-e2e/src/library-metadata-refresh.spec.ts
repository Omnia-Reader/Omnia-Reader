import { expect, test } from '@playwright/test';
import { libraryFormatAction } from './library-format-menu';
import { createPdfFixture } from './publication-fixtures';

test('refreshes fallback metadata from an existing edition without reimporting it', async ({
  page,
}) => {
  await page.goto('/library');
  const picker = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Import books' }).click();
  await (
    await picker
  ).setFiles({
    name: 'fallback-title.pdf',
    mimeType: 'application/pdf',
    buffer: createPdfFixture(),
  });
  const card = page.getByTestId('library-book');
  await expect(
    card.getByRole('heading', { name: 'Omnia PDF Fixture' }),
  ).toBeVisible();
  const identity = String(await card.getAttribute('data-logical-book-id'));
  expect(identity).toMatch(/^logical:sha256:/);
  await page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('omnia-reader');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      await new Promise<void>((resolve, reject) => {
        const transaction = database.transaction(
          ['books', 'logicalBooks'],
          'readwrite',
        );
        for (const name of ['books', 'logicalBooks']) {
          const cursor = transaction.objectStore(name).openCursor();
          cursor.onsuccess = () => {
            cursor.result?.update({
              ...cursor.result.value,
              title: 'Fallback title',
              authors: [],
              coverState: 'unavailable',
            });
          };
        }
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error);
      });
    } finally {
      database.close();
    }
  });
  await page.reload();
  await expect(
    card.getByRole('heading', { name: 'Fallback title' }),
  ).toBeVisible();
  const refresh = await libraryFormatAction(
    page,
    'Fallback title',
    'PDF',
    'Refresh metadata for PDF of Fallback title',
  );
  await refresh.press('Enter');
  await expect(
    card.getByRole('heading', { name: 'Omnia PDF Fixture' }),
  ).toBeVisible();
  await expect(card).toHaveAttribute('data-logical-book-id', identity);
  await expect(page.getByTestId('library-status')).toContainText(
    'Metadata refreshed',
  );
  await expect(
    card.getByRole('button', { name: 'Actions for PDF of Omnia PDF Fixture' }),
  ).toBeFocused();
});
