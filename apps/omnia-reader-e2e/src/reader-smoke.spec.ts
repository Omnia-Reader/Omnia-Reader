import { expect, test, type Page } from '@playwright/test';
import { createEpubFixture, createPdfFixture } from './publication-fixtures';
import { openLibraryPublication } from './reader-state-helpers';

test('imports, bookmarks and resumes a local PDF', async ({ page }) => {
  const title = 'Omnia PDF Fixture';
  await importAndOpen(
    page,
    title,
    'smoke.pdf',
    'application/pdf',
    createPdfFixture(),
  );
  const pageStatus = page.getByTestId('reader-page-status');
  await expect(pageStatus).toHaveText('Page 1 of 2');
  await page.getByRole('slider', { name: 'Book progress' }).fill('100');
  await expect(pageStatus).toHaveText('Page 2 of 2');
  await bookmarkAndReopen(page, title);
  await expect(pageStatus).toHaveText('Page 2 of 2');
  await expectBookmarkOnReopen(page);
});

test('imports, bookmarks and resumes a local EPUB', async ({ page }) => {
  const title = 'Omnia EPUB Fixture';
  await importAndOpen(
    page,
    title,
    'smoke.epub',
    'application/epub+zip',
    await createEpubFixture(),
  );
  const chapterTwo = page
    .getByTestId('publication-viewport')
    .frameLocator('iframe')
    .getByRole('heading', { name: 'Chapter Two', exact: true })
    .first();
  await page.getByRole('button', { name: 'Toggle table of contents' }).click();
  await page
    .getByRole('button', { name: '2 Chapter Two', exact: true })
    .click();
  await expect(chapterTwo).toBeVisible();
  await bookmarkAndReopen(page, title);
  await expect(chapterTwo).toBeVisible();
  await expectBookmarkOnReopen(page);
});

test('shows PDF location and the available page action on open', async ({
  page,
}) => {
  await importAndOpen(
    page,
    'Omnia PDF Fixture',
    'navigation.pdf',
    'application/pdf',
    createPdfFixture(),
  );

  const footer = page.getByTestId('reader-footer');
  const current = footer.getByTestId('reader-page-status');
  const next = footer.getByRole('button', { name: 'Next page' });
  const previous = footer.getByRole('button', { name: 'Previous page' });
  await expect(current).toHaveText('Page 1 of 2');
  await expect(previous).toBeDisabled();
  await expect(next).toBeEnabled();
  await expect(next).toHaveAccessibleDescription('Page 1 of 2');

  await next.press('Enter');
  await expect(current).toHaveText('Page 2 of 2');
  await expect(next).toBeFocused();
  await expect(next).toBeDisabled();
  await expect(previous).toBeEnabled();
  await page.keyboard.press('Shift+Tab');
  await expect(previous).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(current).toHaveText('Page 1 of 2');
});

test('exposes page navigation next to the EPUB section position', async ({
  page,
}) => {
  await importAndOpen(
    page,
    'Omnia EPUB Fixture',
    'navigation.epub',
    'application/epub+zip',
    await createEpubFixture(),
  );

  const footer = page.getByTestId('reader-footer');
  const current = footer.getByTestId('reader-page-status');
  const next = footer.getByRole('button', { name: 'Next page' });
  await expect(current).toHaveText(/Page 1 of \d+\s+in this section/);
  await expect(next).toBeEnabled();
  await expect(next).toHaveAccessibleDescription(
    /Page 1 of \d+\s+in this section/,
  );
  await next.press('Enter');
  await expect(current).toHaveText(/Page [2-9]\d* of \d+\s+in this section/);
  await expect(next).toBeFocused();
});

test('dismisses reader panels with Escape and returns to their opener', async ({
  page,
}, testInfo) => {
  await importAndOpen(
    page,
    'Omnia EPUB Fixture',
    'dismiss-panels.epub',
    'application/epub+zip',
    await createEpubFixture(),
  );

  const panels = [
    { id: 'toc', toolbar: 'Toggle table of contents' },
    { id: 'bookmarks', toolbar: 'Toggle bookmarks', action: 'Bookmarks' },
    {
      id: 'search',
      toolbar: 'Open publication search',
      action: 'Search publication',
    },
    {
      id: 'settings',
      toolbar: 'Open reader settings',
      action: 'Reader settings',
    },
    {
      id: 'annotations',
      toolbar: 'Toggle highlights and notes',
      action: 'Highlights and notes',
    },
  ];

  for (const { id, toolbar, action } of panels) {
    const opener = await openPanel(page, {
      toolbar,
      action,
      mobile: testInfo.project.use.isMobile,
    });
    const panel = page.locator(`#reader-${id}-panel`);
    await expect(panel).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(panel).toHaveCount(0);
    await expect(opener).toBeFocused();
  }
  await expect(page.getByTestId('reader-root')).toBeVisible();
});

test('retains the same-book search query and draft when search is reopened', async ({
  page,
}, testInfo) => {
  await importAndOpen(
    page,
    'Omnia PDF Fixture',
    'search-query.pdf',
    'application/pdf',
    createPdfFixture(),
  );
  await expect(page.getByTestId('reader-page-status')).toHaveText(
    'Page 1 of 2',
  );
  const field = page.getByRole('searchbox', { name: 'Search publication' });
  const options = {
    toolbar: 'Open publication search',
    action: 'Search publication',
    mobile: testInfo.project.use.isMobile,
  };
  const opener = await openPanel(page, options);
  await field.fill('Page Two');
  await field.press('Enter');
  const panel = page.getByRole('complementary', { name: 'Publication search' });
  const result = panel.getByRole('button', { name: /Page 2.*Page Two/ });
  await expect(result).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(opener).toBeFocused();
  await openPanel(page, options);
  await expect(field).toBeFocused();
  await expect(field).toHaveValue('Page Two');
  await expect(result).toBeVisible();

  await field.fill('Reader name');
  await page.keyboard.press('Escape');
  await openPanel(page, options);
  await expect(field).toBeFocused();
  await expect(field).toHaveValue('Reader name');
  await expect(result).toBeVisible();
  await field.press('Enter');
  await expect(
    panel.getByRole('button', { name: /Page 1.*Reader name/ }),
  ).toBeVisible();
});

async function openPanel(
  page: Page,
  {
    toolbar,
    action,
    mobile,
  }: { toolbar: string; action?: string; mobile?: boolean },
) {
  if (mobile && action) {
    const opener = page.getByRole('button', { name: 'Toggle reader actions' });
    await opener.press('Enter');
    await page
      .getByRole('navigation', { name: 'Mobile reader tools' })
      .getByRole('button', { name: action, exact: true })
      .press('Enter');
    return opener;
  }
  const opener = page.getByRole('button', { name: toolbar, exact: true });
  await expect(opener).toBeEnabled();
  await opener.press('Enter');
  return opener;
}

async function importAndOpen(
  page: Page,
  title: string,
  name: string,
  mimeType: string,
  buffer: Buffer,
): Promise<void> {
  await page.goto('/library');
  const pendingPicker = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Import books' }).click();
  await (await pendingPicker).setFiles({ name, mimeType, buffer });
  await openLibraryPublication(page, title, { navigateToLibrary: false });
}

async function bookmarkAndReopen(page: Page, title: string): Promise<void> {
  await openBookmarks(page);
  await page
    .getByRole('button', { name: 'Add bookmark at current location' })
    .click();
  await expect(
    page.getByRole('button', { name: /^Delete bookmark/ }),
  ).toHaveCount(1);
  await openLibraryPublication(page, title);
}

async function expectBookmarkOnReopen(page: Page): Promise<void> {
  await openBookmarks(page);
  await expect(
    page.getByRole('button', { name: /^Delete bookmark/ }),
  ).toHaveCount(1);
}

async function openBookmarks(page: Page): Promise<void> {
  const actions = page.getByRole('button', { name: 'Toggle reader actions' });
  if (await actions.isVisible()) {
    await actions.click();
    await page.getByRole('button', { name: 'Bookmarks', exact: true }).click();
  } else {
    await page.getByRole('button', { name: 'Toggle bookmarks' }).click();
  }
}
