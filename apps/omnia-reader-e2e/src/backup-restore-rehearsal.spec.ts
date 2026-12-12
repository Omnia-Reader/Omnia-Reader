import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';
import { createEpubFixture, createPdfFixture } from './publication-fixtures';
import { createPdfHighlight } from './reader-state-helpers';
import { importSyncPublication } from './sync-test-helpers';
import {
  canonicalRecoveryInventory,
  publicationBinaryEvidence,
} from './canonical-recovery-inventory';

const title = 'Omnia EPUB Fixture';
const note = 'Clean-profile exported backup note.';

test('restores a real exported archive into an empty profile with exact editions and reader state', async ({
  browser,
}, testInfo) => {
  test.setTimeout(120_000);
  const source = await browser.newContext({ serviceWorkers: 'block' });
  const replacement = await browser.newContext({ serviceWorkers: 'block' });
  try {
    const page = await source.newPage();
    const epub = await createEpubFixture();
    const pdf = createPdfFixture();
    await page.goto('/');
    await importSyncPublication(
      page,
      'rehearsal.epub',
      'application/epub+zip',
      epub,
      title,
    );
    const card = page.getByTestId('library-book');
    const chooser = page.waitForEvent('filechooser');
    await card.getByRole('button', { name: `Add PDF for ${title}` }).click();
    await (
      await chooser
    ).setFiles({
      name: 'rehearsal.pdf',
      mimeType: 'application/pdf',
      buffer: pdf,
    });
    await expect(card).toHaveCount(1);
    await card
      .getByRole('button', { name: /^(?:(?:Read|Resume) )?PDF\b/ })
      .click();
    await expect(
      page.locator('.pdfViewer .page[data-page-number="1"] canvas'),
    ).toBeVisible();
    const settings = await openSettings(page);
    await settings.getByRole('button', { name: 'Custom', exact: true }).click();
    await settings.getByRole('slider', { name: 'Custom zoom' }).fill('125');
    await settings
      .getByRole('button', { name: 'Close reader settings' })
      .click();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByText('Page 2 of 2', { exact: true })).toBeVisible();
    await createPdfHighlight(page, 2, 'Page Two', note);
    await page.getByRole('link', { name: 'Settings', exact: true }).click();
    const original = await rehearsalInventory(page);
    expect(original['membership']).toHaveLength(1);
    expect(original['preferredFormat']).toHaveLength(1);
    expect(original['exactHashesAndSizes']).toHaveLength(2);
    expect(original['annotations']).toHaveLength(1);
    expect(original['progress']).toHaveLength(1);
    expect(original['progressDocuments']).toEqual([]);
    // Export includes the current device progress in its per-device documents.
    const expectedRestored = {
      ...original,
      progressDocuments: original['progress'],
    };
    const expectedBytes = [epub, pdf]
      .map((bytes) => {
        const sha256 = createHash('sha256').update(bytes).digest('hex');
        return { bookId: `sha256:${sha256}`, sha256, size: bytes.length };
      })
      .sort((a, b) => a.bookId.localeCompare(b.bookId));
    expect(await publicationBinaryEvidence(page)).toEqual(expectedBytes);
    await page.evaluate(() => {
      Object.defineProperty(window, 'showSaveFilePicker', {
        configurable: true,
        value: undefined,
      });
    });
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export backup' }).click();
    const download = await downloadPromise;
    const stream = await download.createReadStream();
    const chunks: Buffer[] = [];
    for await (const chunk of stream) chunks.push(Buffer.from(chunk));
    const archive = Buffer.concat(chunks);
    await expect(
      page.getByText('Backup saved with 2 publications.', { exact: true }),
    ).toBeVisible();
    await mkdir(testInfo.outputDir, { recursive: true });
    await writeFile(testInfo.outputPath('exported.omnia-backup'), archive);
    await writeFile(
      testInfo.outputPath('backup-identity.json'),
      JSON.stringify(
        {
          sha256: createHash('sha256').update(archive).digest('hex'),
          size: archive.length,
          inventory: expectedRestored,
          publications: expectedBytes,
        },
        null,
        2,
      ),
    );
    await testInfo.attach('exported.omnia-backup', {
      body: archive,
      contentType: 'application/vnd.omnia-reader.backup+zip',
    });
    await testInfo.attach('backup-identity.json', {
      body: JSON.stringify(
        {
          sha256: createHash('sha256').update(archive).digest('hex'),
          size: archive.length,
          inventory: expectedRestored,
          publications: expectedBytes,
        },
        null,
        2,
      ),
      contentType: 'application/json',
    });
    await source.close();

    const restored = await replacement.newPage();
    await restored.goto('/');
    await expect(
      restored.getByText('Your library is empty', { exact: true }),
    ).toBeVisible();
    const empty = await rehearsalInventory(restored);
    for (const records of Object.values(empty)) expect(records).toEqual([]);
    await restored.getByRole('link', { name: 'Settings', exact: true }).click();
    await restored.locator('#backup-archive-input').setInputFiles({
      name: download.suggestedFilename(),
      mimeType: 'application/vnd.omnia-reader.backup+zip',
      buffer: archive,
    });
    await restored
      .getByRole('button', { name: 'Confirm restore', exact: true })
      .press('Enter');
    await expect(restored.getByRole('status')).toContainText(
      'Backup restored: 2 added, 0 updated,',
    );
    expect(await rehearsalInventory(restored)).toEqual(expectedRestored);
    expect(await publicationBinaryEvidence(restored)).toEqual(expectedBytes);
    await restored.getByRole('link', { name: 'Library', exact: true }).click();
    const restoredCard = restored.getByTestId('library-book');
    await expect(restoredCard).toHaveCount(1);
    await expect(
      restoredCard.getByRole('button', {
        name: /^(?:(?:Read|Resume) )?EPUB\b/,
      }),
    ).toBeVisible();
    await restoredCard
      .getByRole('button', { name: /^(?:(?:Read|Resume) )?PDF\b/ })
      .click();
    await expect(restored.getByTestId('reader-page-status')).toHaveText(
      'Page 2 of 2',
    );
    await restored
      .getByRole('button', { name: 'Toggle highlights and notes' })
      .click();
    await expect(
      restored
        .getByRole('complementary', { name: 'Highlights and notes' })
        .getByText(note),
    ).toBeVisible();
    const restoredSettings = await openSettings(restored);
    await expect(
      restoredSettings.getByRole('button', { name: 'Custom', exact: true }),
    ).toHaveAttribute('aria-pressed', 'true');
    await expect(
      restoredSettings.getByRole('slider', { name: 'Custom zoom' }),
    ).toHaveValue('125');
  } finally {
    await source.close();
    await replacement.close();
  }
});

async function openSettings(page: Page) {
  await page.getByRole('button', { name: 'Open reader settings' }).click();
  const settings = page.getByRole('complementary', { name: 'Reader settings' });
  await expect(settings).toBeVisible();
  return settings;
}

async function rehearsalInventory(
  page: Page,
): Promise<Record<string, unknown>> {
  const inventory = await canonicalRecoveryInventory(page);
  // JSON archive serialization omits optional undefined fields.
  return JSON.parse(
    JSON.stringify(
      Object.fromEntries(
        [
          'membership',
          'exactHashesAndSizes',
          'preferredFormat',
          'progress',
          'progressDocuments',
          'annotations',
          'bookmarks',
        ].map((key) => [key, inventory[key]]),
      ),
    ),
  );
}
