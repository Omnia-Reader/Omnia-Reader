import { expect, test, type Page } from '@playwright/test';
import { createEpubFixture, createPdfFixture } from './publication-fixtures';
import { openLibraryPublication } from './reader-state-helpers';

test('announces the selected PDF search result and shows its page', async ({
  page,
}) => {
  await importAndOpen(page, 'Omnia PDF Fixture', {
    name: 'search-position.pdf',
    mimeType: 'application/pdf',
    buffer: createPdfFixture(),
  });
  const panel = await search(page, 'Omnia PDF Fixture');
  await panel.getByRole('button', { name: /Page 2.*Page Two/ }).press('Enter');
  await expect(page.getByTestId('reader-page-status')).toHaveText(
    'Page 2 of 2',
  );
  await expect(
    page
      .locator('.pdfViewer .page[data-page-number="2"]')
      .getByText(/Fixture - Page Two/),
  ).toBeInViewport();
  await expect(page.getByTestId('reader-root')).toBeFocused();
  await expect(
    page.getByRole('status').filter({ hasText: 'Search result 2 of 2' }),
  ).toBeVisible();
});

test('keeps the active EPUB search result visible when search reopens', async ({
  page,
}) => {
  await importAndOpen(page, 'Omnia EPUB Fixture', {
    name: 'search-position.epub',
    mimeType: 'application/epub+zip',
    buffer: await createEpubFixture(),
  });
  const panel = await search(page, 'Reading page fixture paragraph');
  const results = panel.getByRole('button', {
    name: /Reading page fixture paragraph/,
  });
  await expect(results).toHaveCount(64);
  await results.nth(39).press('Enter');
  const excerpt = page
    .getByTestId('publication-viewport')
    .frameLocator('iframe')
    .getByText(/Reading page fixture paragraph 40\./)
    .first();
  await expect(excerpt).toBeInViewport();
  await expect(
    page.getByRole('status').filter({ hasText: 'Search result 40 of 64' }),
  ).toBeVisible();

  await page
    .getByRole('button', { name: 'Open publication search' })
    .press('Enter');
  const active = panel.locator('[aria-current="true"]');
  await expect(active).toHaveText(await results.nth(39).innerText());
  await expect(active).toBeInViewport();
  const field = panel.getByRole('searchbox', { name: 'Search publication' });
  await expect(field).toBeFocused();
  await field.fill('Chapter Two');
  await field.press('Enter');
  await expect(active).toHaveCount(0);
  await expect(
    page.getByRole('status').filter({ hasText: 'Search result 40 of 64' }),
  ).toHaveCount(0);
});

async function search(page: Page, query: string) {
  const trigger = page.getByRole('button', { name: 'Open publication search' });
  await expect(trigger).toBeEnabled();
  await trigger.press('Enter');
  const panel = page.getByRole('complementary', { name: 'Publication search' });
  const field = panel.getByRole('searchbox', { name: 'Search publication' });
  await field.fill(query);
  await field.press('Enter');
  return panel;
}

async function importAndOpen(
  page: Page,
  title: string,
  file: { name: string; mimeType: string; buffer: Buffer },
) {
  await page.goto('/library');
  const picker = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Import books' }).click();
  await (await picker).setFiles(file);
  await openLibraryPublication(page, title, { navigateToLibrary: false });
  await expect(page.getByTestId('reader-page-status')).toBeVisible();
}
