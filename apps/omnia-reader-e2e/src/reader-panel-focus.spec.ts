import { expect, test } from '@playwright/test';
import { createEpubFixture } from './publication-fixtures';
import { openLibraryPublication } from './reader-state-helpers';

test('keeps focus in the newer panel after a chapter transition', async ({
  page,
}) => {
  await page.goto('/library');
  const picker = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Import books' }).click();
  await (
    await picker
  ).setFiles({
    name: 'panel-focus.epub',
    mimeType: 'application/epub+zip',
    buffer: await createEpubFixture(),
  });
  await openLibraryPublication(page, 'Omnia EPUB Fixture', {
    navigateToLibrary: false,
  });

  const toc = page.getByRole('button', { name: 'Toggle table of contents' });
  await expect(toc).toBeEnabled();
  await toc.press('Enter');
  const chapter = page.getByRole('button', {
    name: '2 Chapter Two',
    exact: true,
  });
  const bookmarks = page.getByRole('button', { name: 'Toggle bookmarks' });
  await expect(chapter).toBeVisible();
  await expect(bookmarks).toBeVisible();
  await chapter.evaluate(
    (button, trigger) => {
      (button as HTMLButtonElement).click();
      (trigger as HTMLButtonElement).click();
    },
    await bookmarks.elementHandle(),
  );

  const panel = page.getByRole('complementary', { name: 'Bookmarks' });
  await expect(
    page
      .getByTestId('publication-viewport')
      .frameLocator('iframe')
      .getByRole('heading', { name: 'Chapter Two', exact: true })
      .first(),
  ).toBeVisible();
  await expect(panel).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
  await expect(bookmarks).toBeFocused();

  await toc.press('Enter');
  await page
    .getByRole('button', { name: '1 Chapter One', exact: true })
    .press('Enter');
  await expect(page.getByTestId('reader-root')).toBeFocused();
});
