import { expect, test } from '@playwright/test';
import { createPdfFixture } from './publication-fixtures';
import { openLibraryPublication } from './reader-state-helpers';

test('shows no-matches feedback only after a search completes', async ({
  page,
}) => {
  await page.goto('/library');
  const picker = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Import books' }).click();
  await (
    await picker
  ).setFiles({
    name: 'search-feedback.pdf',
    mimeType: 'application/pdf',
    buffer: createPdfFixture(),
  });
  await openLibraryPublication(page, 'Omnia PDF Fixture', {
    navigateToLibrary: false,
  });
  await expect(page.getByTestId('reader-page-status')).toHaveText(
    'Page 1 of 2',
  );
  await page
    .getByRole('button', { name: 'Open publication search' })
    .press('Enter');
  const panel = page.getByRole('complementary', { name: 'Publication search' });
  const field = panel.getByRole('searchbox', { name: 'Search publication' });
  await field.fill('unmatched orchard');
  await expect(panel.getByText(/No matches/)).toHaveCount(0);
  await field.press('Enter');
  await expect(panel.getByRole('status')).toHaveText(
    'No matches for “unmatched orchard”.',
  );
  await expect(field).toBeFocused();
  await field.fill('Page Two');
  await field.press('Enter');
  await expect(
    panel.getByRole('button', { name: /Page 2.*Page Two/ }),
  ).toBeVisible();
  await expect(panel.getByText(/No matches/)).toHaveCount(0);
});
