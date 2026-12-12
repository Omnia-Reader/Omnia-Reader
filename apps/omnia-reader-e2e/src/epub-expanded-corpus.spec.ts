import { expect, test, type Page } from '@playwright/test';
import {
  createFixedLayoutSpreadEpubFixture,
  createNamespacedSvgEpubFixture,
} from './publication-fixtures';
import { openLibraryPublication } from './reader-state-helpers';

test('renders aliased EPUB metadata, namespaced SVG, and an embedded font', async ({
  page,
}) => {
  const title = 'Namespaced SVG EPUB';
  await importEpub(
    page,
    'namespace-svg.epub',
    await createNamespacedSvgEpubFixture(),
  );
  const card = page.getByTestId('library-book');
  await expect(card.getByRole('heading', { name: title })).toBeVisible();
  await openLibraryPublication(page, title, { navigateToLibrary: false });
  await expect(page.getByTestId('reader-toolbar')).toContainText(
    'Namespace fixture author',
  );

  const content = page
    .getByTestId('publication-viewport')
    .frameLocator('iframe');
  const illustration = content.getByRole('img', {
    name: 'Inline namespace illustration',
  });
  await expect(illustration).toBeVisible();
  const referencedShape = await illustration
    .locator('use')
    .evaluate((element) => {
      const shape = element as SVGGraphicsElement;
      return {
        namespace: shape.namespaceURI,
        href: shape.getAttributeNS('http://www.w3.org/1999/xlink', 'href'),
        width: shape.getBBox().width,
      };
    });
  expect(referencedShape).toEqual({
    namespace: 'http://www.w3.org/2000/svg',
    href: '#fixture-tile',
    width: 70,
  });

  const text = content.getByText('Embedded type fixture.', { exact: true });
  await expect(text).toBeVisible();
  await expect
    .poll(() =>
      text.evaluate(async (element) => {
        const document = element.ownerDocument;
        const fontFamily =
          document.defaultView?.getComputedStyle(element).fontFamily;
        await document.fonts.ready;
        return {
          family: fontFamily,
          loaded: Array.from(document.fonts).some(
            (font) =>
              font.family.includes('Embedded fixture font') &&
              font.status === 'loaded',
          ),
        };
      }),
    )
    .toMatchObject({
      family: expect.stringContaining('Embedded fixture font'),
      loaded: true,
    });
});

test('renders both pages of an authored fixed-layout spread', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1500, height: 900 });
  await importEpub(
    page,
    'fixed-layout-spread.epub',
    await createFixedLayoutSpreadEpubFixture(),
  );
  await openLibraryPublication(page, 'Omnia Fixed Spread Fixture', {
    navigateToLibrary: false,
  });
  const reader = page.getByTestId('publication-viewport');
  await expect(reader).toHaveAttribute('dir', 'ltr');
  await expect(
    reader
      .frameLocator('iframe')
      .getByRole('heading', { name: 'Spread Cover' }),
  ).toBeVisible();
  const next = page.getByRole('button', { name: 'Next page' });
  await expect(next).toBeEnabled();
  await next.press('Enter');
  const frames = reader.locator('iframe');
  await expect(frames).toHaveCount(2);
  const headings = [
    frames.nth(0).contentFrame().getByRole('heading', { level: 1 }),
    frames.nth(1).contentFrame().getByRole('heading', { level: 1 }),
  ];
  for (const heading of headings) await expect(heading).toBeInViewport();
  const titles = await Promise.all(
    headings.map((heading) => heading.innerText()),
  );
  expect(titles).toEqual(['Fixed Spread Left Page', 'Fixed Spread Right Page']);
  const [left, right] = await Promise.all([
    frames.nth(0).boundingBox(),
    frames.nth(1).boundingBox(),
  ]);
  expect((left?.x ?? 0) + (left?.width ?? 0)).toBeLessThanOrEqual(
    (right?.x ?? 0) + 1,
  );
});

async function importEpub(page: Page, name: string, buffer: Buffer) {
  await page.goto('/library');
  const picker = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Import books' }).click();
  await (
    await picker
  ).setFiles({ name, mimeType: 'application/epub+zip', buffer });
}
