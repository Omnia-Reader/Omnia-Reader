import { expect, test } from '@playwright/test';
import { libraryFormatAction } from './library-format-menu';
import { createPdfFixture } from './publication-fixtures';

test('removes only from the device in the local-only web build', async ({
  page,
}) => {
  // eslint-disable-next-line playwright/no-skipped-test
  test.skip(
    process.env['LOCAL_REMOVAL_E2E'] !== '1',
    'Run with the local-only web build',
  );
  await page.goto('/library');
  const picker = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Import books' }).click();
  await (
    await picker
  ).setFiles({
    name: 'local-only.pdf',
    mimeType: 'application/pdf',
    buffer: createPdfFixture(),
  });
  const remove = await libraryFormatAction(
    page,
    'Omnia PDF Fixture',
    'PDF',
    'Remove PDF for Omnia PDF Fixture',
  );
  await remove.click();
  const dialog = page.getByRole('dialog', {
    name: 'Remove the PDF version of “Omnia PDF Fixture”?',
  });
  await expect(dialog).toContainText('This removal only affects this device.');
  await expect(
    dialog.getByRole('heading', { name: 'At the next successful sync' }),
  ).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Remove book' }).click();
  await expect(page.getByTestId('library-status')).toContainText(
    'removed from this device.',
  );
  await expect(page.getByText('Your library is empty')).toBeVisible();
});
