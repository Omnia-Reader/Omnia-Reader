import { expect, test, type FileChooser } from '@playwright/test';
import { clearStoredPublicationBinaries } from './canonical-recovery-inventory';
import { libraryFormatAction } from './library-format-menu';
import { createPdfFixture } from './publication-fixtures';

test.beforeEach(async ({ page }) => {
  await page.goto('/library');
  const picker = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Import books' }).click();
  await (
    await picker
  ).setFiles({
    name: 'keep-this-edition.pdf',
    mimeType: 'application/pdf',
    buffer: createPdfFixture(),
  });
  await expect(
    page.getByRole('heading', { name: 'Omnia PDF Fixture' }),
  ).toBeVisible();
});

test('cancels the import picker and returns focus to Import books', async ({
  page,
}) => {
  const button = page.getByRole('button', { name: 'Import books' });
  const result = page.getByRole('region', { name: 'Import results' });
  await expect(result).toContainText('keep-this-edition.pdf');
  const picker = page.waitForEvent('filechooser');
  await button.press('Enter');
  await cancelPicker(await picker);

  await expect(button).toBeFocused();
  await expect(result).toContainText('keep-this-edition.pdf');
  await expect(page.getByTestId('library-book')).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Read PDF' })).toBeVisible();
});

test('cancels the replacement picker and returns focus to the unavailable format', async ({
  page,
}) => {
  await clearStoredPublicationBinaries(page);
  await page.reload();
  const badge = page.getByRole('button', {
    name: 'PDF (Unavailable: missing)',
  });
  await expect(badge).toBeVisible();
  const replace = await libraryFormatAction(
    page,
    'Omnia PDF Fixture',
    'PDF',
    'Replace PDF for Omnia PDF Fixture from this device',
  );
  const picker = page.waitForEvent('filechooser');
  await replace.press('Enter');
  await cancelPicker(await picker);

  await expect(badge).toBeFocused();
  await expect(
    page.getByRole('status').filter({ hasText: /replacement.*cancelled/i }),
  ).toBeVisible();
  await expect(page.getByTestId('library-book')).toHaveCount(1);
});

test('cancels the restore picker and returns focus to Restore backup', async ({
  page,
}) => {
  await page.getByRole('link', { name: 'Settings', exact: true }).click();
  const button = page.getByRole('button', { name: 'Restore backup' });
  const picker = page.waitForEvent('filechooser');
  await button.press('Enter');
  await cancelPicker(await picker);

  await expect(button).toBeFocused();
  await expect(page.getByTestId('backup-progress')).toHaveCount(0);
  await page.getByRole('link', { name: 'Library', exact: true }).click();
  await expect(page.getByTestId('library-book')).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Read PDF' })).toBeVisible();
});

async function cancelPicker(picker: FileChooser): Promise<void> {
  await picker.element().evaluate((input) => {
    const activeElement = document.activeElement;
    if (activeElement instanceof HTMLElement) activeElement.blur();
    input.dispatchEvent(new Event('cancel', { bubbles: true }));
  });
}
