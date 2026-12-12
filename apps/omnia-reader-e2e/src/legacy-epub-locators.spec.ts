import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { openLibraryPublication } from './reader-state-helpers';

interface LegacyCapture {
  readonly sha256: string;
  readonly progress: readonly Record<string, unknown>[];
  readonly bookmarks: readonly { label: string }[];
  readonly annotations: readonly {
    note: string;
    locator: { text: { highlight: string } };
  }[];
}

test('reopens blob-era EPUB progress, a bookmark, and an annotation in sandboxed inline frames', async ({
  page,
}) => {
  const fixtures = join(__dirname, 'fixtures', 'legacy-epub');
  const [book, capturedJson] = await Promise.all([
    readFile(join(fixtures, 'legacy-cfi.epub')),
    readFile(join(fixtures, 'legacy-cfi.json'), 'utf8'),
  ]);
  const captured = JSON.parse(capturedJson) as LegacyCapture;
  expect(createHash('sha256').update(book).digest('hex')).toBe(captured.sha256);

  await page.goto('/library');
  const picker = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Import books' }).click();
  await (
    await picker
  ).setFiles({
    name: 'legacy-cfi.epub',
    mimeType: 'application/epub+zip',
    buffer: book,
  });
  await expect(page.getByRole('button', { name: 'Read EPUB' })).toBeVisible();
  await restoreLegacyRecords(page, captured);
  await page.reload();
  await openLibraryPublication(page, 'Omnia EPUB Fixture', {
    navigateToLibrary: false,
  });

  const viewport = page.getByTestId('publication-viewport');
  const chapterFrame = viewport.locator('iframe').first();
  const chapter = viewport.frameLocator('iframe');
  const chapterTwo = chapter
    .getByRole('heading', { name: 'Chapter Two', exact: true })
    .first();
  await expect(chapterTwo).toBeVisible();
  await expect(chapterFrame).toHaveAttribute('srcdoc', /Chapter Two/);
  await expect(chapterFrame).toHaveAttribute('sandbox', /allow-same-origin/);
  await expect(chapterFrame).not.toHaveAttribute('sandbox', /allow-scripts/);

  const [annotation] = captured.annotations;
  const marker = chapter.getByRole('button', {
    name: `Open note: ${annotation.note}`,
  });
  await expect(marker).toBeVisible();
  await expect
    .poll(() =>
      chapter
        .locator('body')
        .evaluate(() =>
          Array.from(CSS.highlights.values()).flatMap((highlight) =>
            Array.from(highlight.values(), (range) => range.toString()),
          ),
        ),
    )
    .toContain(annotation.locator.text.highlight);
  await expect
    .poll(() =>
      chapter
        .locator('style[data-omnia-annotation-highlights]')
        .evaluate((style) => style.textContent),
    )
    .toContain('text-decoration-line: underline');

  await page
    .getByRole('button', { name: 'Toggle highlights and notes' })
    .press('Enter');
  const annotations = page.getByRole('complementary', {
    name: 'Highlights and notes',
  });
  await annotations
    .getByRole('button', { name: 'Edit annotation' })
    .press('Enter');
  const editor = page.getByTestId('annotation-dashboard');
  await expect(editor.getByRole('textbox', { name: 'Note' })).toHaveValue(
    annotation.note,
  );
  await editor
    .getByRole('button', { name: 'Close', exact: true })
    .press('Enter');

  await page
    .getByRole('button', { name: 'Toggle table of contents' })
    .press('Enter');
  await page
    .getByRole('button', { name: '1 Chapter One', exact: true })
    .press('Enter');
  await expect(
    chapter.getByRole('heading', { name: 'Chapter One', exact: true }).first(),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Toggle bookmarks' }).press('Enter');
  const bookmarks = page.getByRole('complementary', { name: 'Bookmarks' });
  await bookmarks
    .getByRole('button', { name: captured.bookmarks[0].label, exact: true })
    .press('Enter');
  await expect(chapterTwo).toBeVisible();
  await expect(marker).toBeVisible();
});

async function restoreLegacyRecords(page: Page, captured: LegacyCapture) {
  const { progress, bookmarks, annotations } = captured;
  await page.evaluate(
    async (stores) => {
      const database = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open('omnia-reader');
        request.addEventListener('success', () => resolve(request.result));
        request.addEventListener('error', () => reject(request.error));
      });
      try {
        await new Promise<void>((resolve, reject) => {
          const transaction = database.transaction(
            Object.keys(stores),
            'readwrite',
          );
          transaction.addEventListener('complete', () => resolve());
          transaction.addEventListener('error', () =>
            reject(transaction.error),
          );
          transaction.addEventListener('abort', () =>
            reject(transaction.error),
          );
          for (const [store, records] of Object.entries(stores)) {
            for (const record of records)
              transaction.objectStore(store).put(record);
          }
        });
      } finally {
        database.close();
      }
    },
    { progress, bookmarks, annotations },
  );
}
