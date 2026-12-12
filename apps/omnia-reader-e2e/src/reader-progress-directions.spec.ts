import { expect, test, type Locator } from '@playwright/test';
import {
  createEpubFixture,
  createFixedLayoutRtlEpubFixture,
} from './publication-fixtures';
import { openLibraryPublication } from './reader-state-helpers';

const publications = [
  { direction: 'ltr', title: 'Omnia EPUB Fixture', create: createEpubFixture },
  {
    direction: 'rtl',
    title: 'Omnia Fixed RTL Fixture',
    create: createFixedLayoutRtlEpubFixture,
  },
];

for (const { direction, title, create } of publications) {
  test(`drags, adjusts, and cancels progress navigation in a ${direction.toUpperCase()} EPUB`, async ({
    page,
  }) => {
    await page.goto('/library');
    const picker = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'Import books' }).click();
    await (
      await picker
    ).setFiles({
      name: `progress-${direction}.epub`,
      mimeType: 'application/epub+zip',
      buffer: await create(),
    });
    await openLibraryPublication(page, title, { navigateToLibrary: false });
    await expect(page.getByTestId('publication-viewport')).toHaveAttribute(
      'dir',
      direction,
    );
    const slider = page.getByRole('slider', { name: 'Book progress' });
    await expect(slider).toBeEnabled();
    const rail = await slider.evaluate((element) => {
      const { x, y, width, height } = element.getBoundingClientRect();
      return { x, y: y + height / 2, width };
    });
    const readProgress = async () => Number(await slider.inputValue());

    await page.mouse.move(rail.x + rail.width * 0.27, rail.y);
    await page.mouse.down();
    await page.mouse.move(rail.x + rail.width * 0.7, rail.y, { steps: 4 });
    await page.mouse.up();
    await expect.poll(readProgress).toBeGreaterThan(60);
    await slider.press('Home');
    await expect(slider).toHaveValue('0');
    await slider.press('End');
    await expect(slider).toHaveValue('100');
    await expect(slider).toBeFocused();
    await slider.press('Home');
    await expect(slider).toHaveValue('0');

    const beginning = page.getByRole('button', {
      name: 'Go to Beginning (0% of book)',
    });
    await beginning.evaluate((element) => {
      element.setPointerCapture = () => undefined;
      element.releasePointerCapture = () => undefined;
    });
    await sendPointer(beginning, 'pointerdown', rail.x);
    await sendPointer(beginning, 'pointermove', rail.x + rail.width * 0.42);
    await expect.poll(readProgress).toBeGreaterThan(35);
    await sendPointer(beginning, 'pointercancel', rail.x + rail.width * 0.42);
    const nextPage = page.getByRole('button', { name: 'Next page' });
    await expect(nextPage).toBeEnabled();
    const lastProgress = await readProgress();
    const oppositeEnd = rail.x + rail.width * oppositeProgressEnd(lastProgress);
    await sendPointer(beginning, 'pointermove', oppositeEnd);
    await sendPointer(beginning, 'pointerup', oppositeEnd);
    await expect(nextPage).toBeEnabled();
    await expect.poll(readProgress).toBeCloseTo(lastProgress, 1);

    await slider.press('Home');
    await expect(slider).toHaveValue('0');
    await expect(slider).toBeFocused();
  });
}

function oppositeProgressEnd(progress: number): number {
  return progress >= 50 ? 0 : 1;
}

async function sendPointer(target: Locator, type: string, clientX: number) {
  await target.dispatchEvent(type, {
    bubbles: true,
    cancelable: true,
    pointerId: 7,
    pointerType: 'touch',
    isPrimary: true,
    button: 0,
    clientX,
  });
}
