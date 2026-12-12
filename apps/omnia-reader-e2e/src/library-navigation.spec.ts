import { expect, test, type Page } from '@playwright/test';
import { createEpubFixture, createPdfFixture } from './publication-fixtures';

test('keeps focus in the mobile navigation and returns it on dismissal', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/library');

  const toggle = page.getByRole('button', { name: 'Toggle app navigation' });
  const drawer = page.locator('#primary-navigation');
  await expect(drawer).toHaveAttribute('inert', '');
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(
    drawer.getByRole('button', { name: 'Close navigation' }),
  ).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(drawer.getByRole('link', { name: 'Settings' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(
    drawer.getByRole('button', { name: 'Close navigation' }),
  ).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(toggle).toBeFocused();
  await expect(drawer).toHaveAttribute('inert', '');

  await toggle.click();
  await page.setViewportSize({ width: 1000, height: 800 });
  await expect(drawer).not.toHaveAttribute('inert', '');
  await expect(drawer).not.toHaveAttribute('aria-modal');
  await toggle.click();
  await expect(drawer).toHaveAttribute('inert', '');
});

test('keeps format actions usable at narrow widths and returns focus after Escape', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/library');
  const picker = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Import books' }).click();
  await (
    await picker
  ).setFiles({
    name: 'readable-controls.pdf',
    mimeType: 'application/pdf',
    buffer: createPdfFixture(),
  });
  const card = page.getByTestId('library-book');
  for (const view of ['Grid view', 'List view']) {
    await page.getByRole('button', { name: view }).click();
    const read = card.getByRole('button', { name: 'Read PDF' });
    const menu = card.getByRole('button', {
      name: 'Actions for PDF of Omnia PDF Fixture',
    });
    await expect(read).toBeVisible();
    await expect(read).toHaveCSS('font-size', '14px');
    expect((await read.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    expect((await menu.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    expect(
      await page.locator('body').evaluate((body) => body.scrollWidth),
    ).toBeLessThanOrEqual(360);
    await menu.focus();
    await page.keyboard.press('Enter');
    await expect(
      page.getByRole('menuitem', { name: 'Export PDF for Omnia PDF Fixture' }),
    ).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(menu).toBeFocused();
  }

  await page.setViewportSize({ width: 720, height: 900 });
  await page.locator('body').evaluate((body) => {
    body.style.zoom = '2';
  });
  const menu = card.getByRole('button', {
    name: 'Actions for PDF of Omnia PDF Fixture',
  });
  await expect(menu).toBeVisible();
  const bounds = await menu.boundingBox();
  expect(bounds?.width).toBeGreaterThanOrEqual(88);
  expect(
    (bounds?.x ?? Infinity) + (bounds?.width ?? Infinity),
  ).toBeLessThanOrEqual(720);
});

test('fits a long title and both format controls at narrow width with enlarged text', async ({
  page,
}) => {
  const title =
    'The Field Guide to ExtraordinarilyLongUninterruptedTitles and Two Reading Formats';
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/library');
  const pdf = {
    name: 'long-title.pdf',
    mimeType: 'application/pdf',
    buffer: createPdfFixture(title),
  };
  const epub = {
    name: 'second-format.epub',
    mimeType: 'application/epub+zip',
    buffer: await createEpubFixture(),
  };
  const picker = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Import books' }).click();
  await (await picker).setFiles([pdf, epub]);
  const cards = page.getByTestId('library-book');
  await expect(cards).toHaveCount(2);
  const addition = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: `Add EPUB for ${title}` }).click();
  await (await addition).setFiles(epub);
  const dialog = page.getByRole('dialog', {
    name: 'Associate an existing book',
  });
  await dialog.getByRole('radio', { name: /Omnia EPUB Fixture/ }).check();
  await dialog.getByRole('button', { name: 'Associate books' }).click();
  await expect(cards).toHaveCount(1);
  await page.locator('html').evaluate((root) => {
    root.style.fontSize = '32px';
  });

  for (const mode of ['Grid', 'List']) {
    await page.getByRole('button', { name: `${mode} view` }).click();
    const card = cards.first();
    const boundary = await card.boundingBox();
    expect(boundary).not.toBeNull();
    for (const label of [title, 'Read EPUB', 'Read PDF']) {
      const text = card.getByText(label, { exact: true });
      await expect(text).toBeVisible();
      const bounds = await text.evaluate((element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        const { left, right } = range.getBoundingClientRect();
        return { left, right };
      });
      expect(bounds.left).toBeGreaterThanOrEqual(boundary?.x ?? 0);
      expect(bounds.right).toBeLessThanOrEqual(
        (boundary?.x ?? 0) + (boundary?.width ?? 0),
      );
    }
    const menu = card.getByRole('button', {
      name: `Actions for PDF of ${title}`,
    });
    const menuBounds = await menu.boundingBox();
    expect(menuBounds?.height).toBeGreaterThanOrEqual(44);
    expect(
      (menuBounds?.x ?? 360) + (menuBounds?.width ?? 0),
    ).toBeLessThanOrEqual(360);
    await menu.focus();
    await page.keyboard.press('Enter');
    await expect(
      page.getByRole('menuitem', { name: `Export PDF for ${title}` }),
    ).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(menu).toBeFocused();
  }
});

test('shows each mixed import outcome and lets a keyboard user replace one failed file', async ({
  page,
}) => {
  await page.goto('/library');
  const picker = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Import books' }).press('Enter');
  const pdf = { mimeType: 'application/pdf', buffer: createPdfFixture() };
  await (
    await picker
  ).setFiles([
    { ...pdf, name: 'new.pdf' },
    { ...pdf, name: 'duplicate.pdf' },
    { ...pdf, name: 'broken.pdf', buffer: Buffer.from('not a PDF') },
  ]);

  const results = page.getByRole('region', { name: 'Import results' });
  const heading = results.getByRole('heading', { name: 'Import results' });
  await expect(heading).toBeFocused();
  await expect(heading).toHaveAccessibleDescription(/added.*broken\.pdf/is);
  const rows = results.getByRole('listitem');
  await expect(rows).toHaveCount(3);
  await expect(rows.nth(0)).toContainText(/new\.pdf.*Added/s);
  await expect(rows.nth(1)).toContainText(
    /duplicate\.pdf.*Already in library/s,
  );
  await expect(rows.nth(2)).toContainText(/broken\.pdf.*Failed.+PDF/is);

  const retry = results.getByRole('button', {
    name: 'Choose replacement for broken.pdf',
  });
  await page.keyboard.press('Tab');
  await expect(retry).toBeFocused();
  const cancelled = page.waitForEvent('filechooser');
  await page.keyboard.press('Enter');
  await (await cancelled).setFiles([]);
  await expect(rows.nth(2)).toBeFocused();
  await expect(rows.nth(2)).toContainText('Failed');

  await retry.focus();
  const replacement = page.waitForEvent('filechooser');
  await page.keyboard.press('Enter');
  await (
    await replacement
  ).setFiles({
    name: 'replacement.epub',
    mimeType: 'application/epub+zip',
    buffer: await createEpubFixture(),
  });
  await expect(rows.nth(2)).toContainText(/replacement\.epub.*Added/s);
  await expect(rows.nth(2)).toBeFocused();
  await expect(rows.nth(0)).toContainText(/new\.pdf.*Added/s);
  await expect(rows.nth(1)).toContainText(
    /duplicate\.pdf.*Already in library/s,
  );
  await expect(page.getByTestId('library-book')).toHaveCount(2);
});

test('cancels waiting imports by keyboard while keeping the file already processing', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const post = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (
      message: unknown,
      ...options: unknown[]
    ) {
      const send = () => Reflect.apply(post, this, [message, ...options]);
      if (message instanceof File && message.name === 'keep.pdf') {
        window.addEventListener('omnia-test-release-import', send, {
          once: true,
        });
      } else {
        send();
      }
    };
  });
  await page.goto('/library');
  const picker = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Import books' }).click();
  await (
    await picker
  ).setFiles([
    {
      name: 'keep.pdf',
      mimeType: 'application/pdf',
      buffer: createPdfFixture(),
    },
    {
      name: 'skip.epub',
      mimeType: 'application/epub+zip',
      buffer: await createEpubFixture(),
    },
  ]);

  const cancel = page.getByRole('button', { name: 'Cancel remaining files' });
  await cancel.focus();
  await page.keyboard.press('Enter');
  await expect(
    page.getByRole('heading', { name: 'Library', exact: true }),
  ).toBeFocused();
  await expect(
    page.getByRole('status').filter({ hasText: 'Finishing keep.pdf' }),
  ).toBeVisible();
  await page.evaluate(() =>
    window.dispatchEvent(new Event('omnia-test-release-import')),
  );

  const rows = page
    .getByRole('region', { name: 'Import results' })
    .getByRole('listitem');
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(0)).toContainText(/keep\.pdf.*Added/s);
  await expect(rows.nth(1)).toContainText(/skip\.epub.*Skipped/s);
  await expect(page.getByTestId('library-status')).toContainText(
    '1 file skipped',
  );
  await expect(page.getByTestId('library-book')).toHaveCount(1);
  await expect(
    page.getByRole('heading', { name: 'Omnia PDF Fixture' }),
  ).toBeVisible();
});

test('restores the filtered library and its opening control on return from the reader', async ({
  page,
}, testInfo) => {
  await page.goto('/library');
  const picker = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Import books' }).click();
  await (
    await picker
  ).setFiles([
    {
      name: 'return.pdf',
      mimeType: 'application/pdf',
      buffer: createPdfFixture(),
    },
    {
      name: 'other.epub',
      mimeType: 'application/epub+zip',
      buffer: await createEpubFixture(),
    },
  ]);
  const cards = page.getByTestId('library-book');
  await expect(cards).toHaveCount(2);
  const open = page.getByRole('button', {
    name: 'Open Omnia PDF Fixture in its preferred format',
  });
  await open.click();
  const pageStatus = page.getByTestId('reader-page-status');
  await expect(pageStatus).toHaveText('Page 1 of 2');
  await page.getByRole('slider', { name: 'Book progress' }).fill('100');
  await expect(pageStatus).toHaveText('Page 2 of 2');
  await page.goBack();

  const search = page.getByLabel('Search library');
  const readingStatus = page.getByLabel('Reading status');
  await search.fill('Omnia PDF');
  await readingStatus.selectOption('finished');
  await expect(cards).toHaveCount(1);
  await open.focus();
  await page.keyboard.press('Enter');
  await expect(pageStatus).toHaveText('Page 2 of 2');
  await returnThroughLibraryLink(page, testInfo.project.use.isMobile);
  await expect(search).toHaveValue('Omnia PDF');
  await expect(readingStatus).toHaveValue('finished');
  await expect(cards).toHaveCount(1);
  await expect(open).toBeFocused();

  const resume = cards.getByRole('button', { name: /Resume PDF/ });
  await resume.click();
  await expect(pageStatus).toHaveText('Page 2 of 2');
  await page.goBack();
  await expect(search).toHaveValue('Omnia PDF');
  await expect(readingStatus).toHaveValue('finished');
  await expect(resume).toBeFocused();

  await resume.click();
  await expect(pageStatus).toHaveText('Page 2 of 2');
  await page.getByRole('slider', { name: 'Book progress' }).fill('0');
  await expect(pageStatus).toHaveText('Page 1 of 2');
  await returnThroughLibraryLink(page, testInfo.project.use.isMobile);
  await expect(search).toHaveValue('Omnia PDF');
  await expect(readingStatus).toHaveValue('finished');
  await expect(cards).toHaveCount(0);
  await expect(search).toBeFocused();
});

async function returnThroughLibraryLink(page: Page, mobile?: boolean) {
  if (mobile) {
    await page.getByRole('button', { name: 'Toggle app navigation' }).click();
  }
  await page.getByRole('link', { name: 'Library', exact: true }).click();
}
