import { expect, test } from '@playwright/test';
import { createPdfFixture } from './publication-fixtures';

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
    const read = card.getByRole('button', { name: 'PDF (open)' });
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
