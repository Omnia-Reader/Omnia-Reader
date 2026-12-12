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
    id: string;
    note: string;
    locator: {
      href: string;
      locations: { fragments: string[] };
      text: { highlight: string };
    };
  }[];
}

test('reopens blob-era EPUB progress, a bookmark, and an annotation in sandboxed inline frames', async ({
  page,
}) => {
  const captured = await importLegacyBook(page);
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
  await page
    .getByRole('button', { name: 'Toggle highlights and notes' })
    .press('Enter');
  await annotations
    .getByRole('button', { name: 'Go to', exact: true })
    .press('Enter');
  await expect(annotations).toBeHidden();
  await expect(page.getByTestId('reader-root')).toBeFocused();
});

test('keeps the saved quote and note inspectable when an EPUB section is missing', async ({
  page,
}) => {
  const captured = await importLegacyBook(page);
  const [annotation] = captured.annotations;
  const { highlight } = annotation.locator.text;
  await restoreLegacyRecords(page, {
    ...captured,
    annotations: [
      {
        ...annotation,
        locator: {
          ...annotation.locator,
          href: 'removed-chapter.xhtml',
          locations: { ...annotation.locator.locations, fragments: [] },
        },
      },
    ],
  });
  await page.reload();
  await openLibraryPublication(page, 'Omnia EPUB Fixture', {
    navigateToLibrary: false,
  });
  const chapter = page
    .getByTestId('publication-viewport')
    .frameLocator('iframe');
  const chapterTwo = chapter
    .getByRole('heading', { name: 'Chapter Two' })
    .first();
  await expect(chapterTwo).toBeVisible();
  await expect(
    chapter.getByRole('button', { name: `Open note: ${annotation.note}` }),
  ).toHaveCount(0);

  await page
    .getByRole('button', { name: 'Toggle highlights and notes' })
    .press('Enter');
  const panel = page.getByRole('complementary', {
    name: 'Highlights and notes',
  });
  const quote = panel.getByText(highlight, { exact: true });
  const note = panel.getByText(annotation.note, { exact: false });
  await expect(quote).toBeVisible();
  await expect(note).toBeVisible();
  const goTo = panel.getByRole('button', { name: 'Go to', exact: true });
  await goTo.press('Enter');
  await expect(panel.getByRole('alert')).toHaveText(
    'Could not open the saved annotation location. The saved quote and note remain available.',
  );
  await expect(goTo).toBeFocused();
  await expect(chapterTwo).toBeVisible();
  await expect(quote).toBeVisible();
  await expect(note).toBeVisible();
  await panel.getByRole('button', { name: 'Edit annotation' }).press('Enter');
  await expect(
    page
      .getByTestId('annotation-dashboard')
      .getByRole('textbox', { name: 'Note' }),
  ).toHaveValue(annotation.note);
});

test('retries an annotation save from the keyboard and reopens the saved note', async ({
  page,
}) => {
  const captured = await importLegacyBook(page);
  await restoreLegacyRecords(page, captured);
  await page.reload();
  await openLibraryPublication(page, 'Omnia EPUB Fixture', {
    navigateToLibrary: false,
  });

  await page
    .getByRole('button', { name: 'Toggle highlights and notes' })
    .press('Enter');
  await page.getByRole('button', { name: 'Edit annotation' }).press('Enter');
  const editor = page.getByTestId('annotation-dashboard');
  await expect(editor).toBeVisible();
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (value, key) {
      if (this.name === 'annotations') {
        IDBObjectStore.prototype.put = put;
        throw new DOMException(
          'Simulated annotation write failure',
          'QuotaExceededError',
        );
      }
      return put.call(this, value, key);
    };
  });
  const draft = 'A saved retry from the reader.';
  const note = editor.getByRole('textbox', { name: 'Note' });
  await note.fill(draft);
  await expect(editor.getByRole('alert')).toHaveText(
    'Could not save your annotation. Try again.',
  );
  await expect(note).toBeFocused();
  await expect(note).toHaveValue(draft);
  await editor.getByRole('button', { name: 'Retry save' }).press('Enter');
  await expect(editor.getByTestId('annotation-save-status')).toHaveText(
    'Annotation saved.',
  );
  await expect(note).toBeFocused();
  await page.reload();
  await page
    .getByRole('button', { name: 'Toggle highlights and notes' })
    .press('Enter');
  await page.getByRole('button', { name: 'Edit annotation' }).press('Enter');
  await expect(note).toHaveValue(draft);
});

test('exports the shown annotations as UTF-8 and includes all only when unfiltered', async ({
  page,
}) => {
  const captured = await importLegacyBook(page);
  const [original] = captured.annotations;
  const note = 'Caffè 東京 — café ☕';
  const otherNote = 'Outside the selected export';
  const otherQuote = 'Only in the unfiltered file';
  await restoreLegacyRecords(page, {
    ...captured,
    annotations: [
      { ...original, note },
      {
        ...original,
        id: '676ceccc-d87c-4da5-8e42-484a63f5d318',
        locator: {
          ...original.locator,
          text: { highlight: otherQuote },
        },
        note: otherNote,
      },
    ],
  });
  await page.reload();
  await openLibraryPublication(page, 'Omnia EPUB Fixture', {
    navigateToLibrary: false,
  });
  await page.evaluate(() => {
    Object.defineProperty(globalThis, 'showSaveFilePicker', {
      value: undefined,
      configurable: true,
    });
  });
  await page
    .getByRole('button', { name: 'Toggle highlights and notes' })
    .press('Enter');
  const panel = page.getByRole('complementary', {
    name: 'Highlights and notes',
  });
  const summary = panel.getByTestId('annotation-result-summary');
  const filter = panel.getByRole('searchbox', { name: 'Find in this book' });
  const utf8 = new TextDecoder('utf-8', { fatal: true });
  await expect(summary).toHaveText('2 annotations');
  await filter.fill('東京');
  await expect(summary).toHaveText('1 of 2 shown');
  const downloadSelected = page.waitForEvent('download');
  await panel
    .getByRole('button', { name: 'Export 1 shown annotation as Markdown' })
    .press('Enter');
  const selectedFile = await downloadSelected;
  // WebKit can use underscores in the browser's suggested download filename.
  expect(selectedFile.suggestedFilename()).toMatch(
    /^Omnia(?: EPUB Fixture|_EPUB_Fixture)-highlights-and-notes\.md$/,
  );
  const selected = utf8.decode(await readFile(await selectedFile.path()));
  expect(selected).toContain('# Highlights and notes — Omnia EPUB Fixture');
  expect(selected).toContain('**Annotations:** 1');
  expect(selected).toContain(`> ${original.locator.text.highlight}`);
  expect(selected).toContain(`> ${note}`);
  expect(selected).not.toContain(otherNote);
  expect(selected).not.toContain(otherQuote);
  await expect(filter).toHaveValue('東京');
  await expect(summary).toHaveText('1 of 2 shown');

  await panel
    .getByRole('button', { name: 'Clear annotation search' })
    .press('Enter');
  const downloadAll = page.waitForEvent('download');
  await panel
    .getByRole('button', { name: 'Export 2 shown annotations as Markdown' })
    .press('Enter');
  const allFile = await downloadAll;
  expect(allFile.suggestedFilename()).toBe(selectedFile.suggestedFilename());
  const all = utf8.decode(await readFile(await allFile.path()));
  expect(all).toContain('**Annotations:** 2');
  expect(all).toContain(`> ${note}`);
  expect(all).toContain(`> ${otherNote}`);
  expect(all).toContain(`> ${otherQuote}`);
});

async function importLegacyBook(page: Page): Promise<LegacyCapture> {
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
  return captured;
}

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
