import { expect, test, type Page } from '@playwright/test';
import {
  createEpubFixture,
  createLargePdfFixture,
} from './publication-fixtures';
import { openLibraryPublication } from './reader-state-helpers';

test('announces only the settled PDF location after rapid progress changes', async ({
  page,
}) => {
  await importAndOpen(page, 'Omnia Large PDF Fixture', {
    name: 'rapid-location.pdf',
    mimeType: 'application/pdf',
    buffer: createLargePdfFixture(5),
  });
  const settled = page.getByTestId('reader-location-announcement');
  await expect(settled).toHaveAttribute('role', 'status');
  await expect(settled).toHaveText('Page 1 of 5');
  await settled.evaluate((region) => {
    const changes: string[] = [];
    new MutationObserver(() => {
      const current = region.textContent?.trim();
      if (current && changes.at(-1) !== current) changes.push(current);
      region.setAttribute('data-observed-locations', JSON.stringify(changes));
    }).observe(region, { subtree: true, childList: true, characterData: true });
  });

  const slider = page.getByRole('slider', { name: 'Book progress' });
  await slider.focus();
  await slider.evaluate((element) => {
    const input = element as HTMLInputElement;
    for (const value of ['25', '50', '75', '100']) {
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });

  await expect(page.getByTestId('reader-page-status')).toHaveText(
    'Page 5 of 5',
  );
  await expect(settled).toHaveText('Page 5 of 5');
  await expect(settled).toHaveAttribute(
    'data-observed-locations',
    '["Page 5 of 5"]',
  );
  await expect(slider).toBeFocused();
  await expect(page.getByTestId('reader-page-status')).not.toHaveAttribute(
    'aria-live',
  );
});

test('announces EPUB section position and overall progress together', async ({
  page,
}) => {
  await importAndOpen(page, 'Omnia EPUB Fixture', {
    name: 'epub-location.epub',
    mimeType: 'application/epub+zip',
    buffer: await createEpubFixture(),
  });
  await expect(page.getByTestId('reader-location-announcement')).toHaveText(
    /Page 1 of \d+ in this section\. \d+% of book/,
  );
  const next = page.getByRole('button', { name: 'Next page' });
  await next.press('Enter');
  await expect(page.getByTestId('reader-location-announcement')).toHaveText(
    /Page [2-9]\d* of \d+ in this section\. \d+% of book/,
  );
  await expect(next).toBeFocused();
});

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
}
