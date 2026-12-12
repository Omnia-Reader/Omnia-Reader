import { expect, test } from '@playwright/test';
import { clearStoredPublicationBinaries } from './canonical-recovery-inventory';
import { libraryFormatAction } from './library-format-menu';
import { createPdfFixture } from './publication-fixtures';

test('previews and saves the same limited diagnostics from a failed format', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'showSaveFilePicker', {
      configurable: true,
      value: undefined,
    });
  });
  await page.goto('/library');
  const picker = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Import books' }).click();
  await (
    await picker
  ).setFiles({
    name: 'private-file-name.pdf',
    mimeType: 'application/pdf',
    buffer: createPdfFixture(),
  });
  await expect(page.getByTestId('library-book')).toHaveCount(1);
  await clearStoredPublicationBinaries(page);
  await page.reload();
  const action = await libraryFormatAction(
    page,
    'Omnia PDF Fixture',
    'PDF',
    'Recovery diagnostics for PDF of Omnia PDF Fixture',
  );
  await action.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Recovery diagnostics' });
  const preview = await dialog
    .getByTestId('recovery-diagnostics-preview')
    .innerText();
  expect(JSON.parse(preview)).toEqual({
    schemaVersion: 1,
    application: 'omnia-reader',
    format: 'pdf',
    status: 'unavailable',
    cause: 'missing',
    synchronizedCopyAvailable: false,
  });
  const downloading = page.waitForEvent('download');
  await dialog.getByRole('button', { name: 'Save diagnostics' }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe('omnia-recovery-diagnostics.json');
  const chunks: Buffer[] = [];
  for await (const chunk of await download.createReadStream()) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  expect(Buffer.concat(chunks).toString('utf8')).toBe(preview);
  await dialog.getByRole('button', { name: 'Close' }).press('Enter');
  await expect(dialog).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Actions for PDF of Omnia PDF Fixture' }),
  ).toBeFocused();
});
