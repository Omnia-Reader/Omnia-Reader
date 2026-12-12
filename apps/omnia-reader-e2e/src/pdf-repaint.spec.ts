import { expect, test, type Locator } from '@playwright/test';
import { createPdfRepaintFixture } from './publication-fixtures';
import { openLibraryPublication } from './reader-state-helpers';

test('repaints the same PDF page after zoom rotation resize and reopen', async ({
  page,
}) => {
  const title = 'PDF Repaint Fixture';
  await page.setViewportSize({ width: 1300, height: 900 });
  await page.goto('/library');
  const picker = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Import books' }).click();
  await (
    await picker
  ).setFiles({
    name: 'pdf-repaint.pdf',
    mimeType: 'application/pdf',
    buffer: createPdfRepaintFixture(),
  });
  await openLibraryPublication(page, title, { navigateToLibrary: false });

  const display = page.getByTestId('reader-page-status');
  const firstCanvas = page
    .locator('.pdfViewer [data-page-number="1"] canvas')
    .first();
  const secondCanvas = page
    .locator('.pdfViewer [data-page-number="2"] canvas')
    .first();
  const next = page.getByRole('button', { name: 'Next page' });
  await expect(display).toHaveText('Page 1 of 2');
  await expectPagePixels(firstCanvas, 'red');
  await next.press('Enter');
  await expect(display).toHaveText('Page 2 of 2');
  await expectPagePixels(secondCanvas, 'blue');
  const original = await readCanvas(secondCanvas);

  const settings = page.getByRole('button', { name: 'Open reader settings' });
  await settings.press('Enter');
  await page.getByRole('button', { name: 'Custom', exact: true }).click();
  await page.getByRole('slider', { name: 'Custom zoom' }).fill('140');
  await expect
    .poll(async () => (await readCanvas(secondCanvas)).width)
    .toBeGreaterThan(original.width);
  await expectPagePixels(secondCanvas, 'blue');

  await page.getByRole('button', { name: 'Rotate right' }).click();
  await expect(page.getByText('Current rotation: 90°')).toBeVisible();
  await expect
    .poll(async () => {
      const { width, height } = await readCanvas(secondCanvas);
      return width > height;
    })
    .toBe(true);
  await expectPagePixels(secondCanvas, 'blue');

  await page.getByRole('button', { name: 'Fit width' }).click();
  await page
    .getByRole('button', { name: 'Close reader settings' })
    .press('Enter');
  await expectPagePixels(secondCanvas, 'blue');
  const viewport = page.getByTestId('publication-viewport');
  const wide = await viewport.evaluate((element) => element.clientWidth);
  await page.setViewportSize({ width: 840, height: 720 });
  await expect
    .poll(() => viewport.evaluate((element) => element.clientWidth))
    .toBeLessThan(wide);
  await expect(display).toHaveText('Page 2 of 2');
  await expectPagePixels(secondCanvas, 'blue');

  await page.goBack();
  await openLibraryPublication(page, title, { navigateToLibrary: false });
  await expect(display).toHaveText('Page 2 of 2');
  await expectPagePixels(secondCanvas, 'blue');
  await expect
    .poll(async () => {
      const { width, height } = await readCanvas(secondCanvas);
      return width > height;
    })
    .toBe(true);
});

async function expectPagePixels(canvas: Locator, color: 'red' | 'blue') {
  await expect(canvas).toBeVisible();
  const other = color === 'red' ? 'blue' : 'red';
  await expect
    .poll(async () => {
      const pixels = await readCanvas(canvas);
      return pixels[color] > 100 && pixels[other] === 0;
    })
    .toBe(true);
}

async function readCanvas(locator: Locator) {
  return locator.evaluate((element) => {
    const canvas = element as HTMLCanvasElement;
    const { width, height } = canvas;
    const context = canvas.getContext('2d');
    let red = 0;
    let blue = 0;
    if (context && width > 0 && height > 0) {
      const { data } = context.getImageData(0, 0, width, height);
      for (let y = 0; y < height; y += 8) {
        for (let x = 0; x < width; x += 8) {
          const offset = (y * width + x) * 4;
          const [r, g, b] = [data[offset], data[offset + 1], data[offset + 2]];
          if (r > 200 && g < 25 && b < 25) red++;
          if (b > 200 && r < 25 && g < 25) blue++;
        }
      }
    }
    return { width, height, red, blue };
  });
}
