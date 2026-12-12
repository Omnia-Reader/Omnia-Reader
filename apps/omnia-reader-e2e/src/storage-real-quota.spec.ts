import { createHash, randomBytes } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { chromium, expect, test, type Page } from '@playwright/test';
import JSZip from 'jszip';
import {
  canonicalRecoveryInventory,
  clearStoredPublicationBinaries,
  publicationBinaryEvidence,
} from './canonical-recovery-inventory';
import { createEpubFixture, createPdfFixture } from './publication-fixtures';
import { libraryFormatAction } from './library-format-menu';

const mib = 1024 * 1024;
type Input = { name: string; mimeType: string; buffer: Buffer };
const digest = (buffer: Buffer) =>
  createHash('sha256').update(buffer).digest('hex');
const operations = ['import', 'replacement', 'restore'] as const;
type Operation = (typeof operations)[number];

// eslint-disable-next-line playwright/no-skipped-test
test.skip(
  ({ browserName }) =>
    process.env['REAL_QUOTA_E2E'] !== '1' || browserName !== 'chromium',
  'Requires opt-in disposable Chromium profile',
);
test.describe.configure({ timeout: 240000 });

for (const operation of operations) {
  test(`recovers from Chromium origin quota exhaustion during ${operation}`, async ({
    baseURL,
  }) => {
    const profile = await mkdtemp(join(tmpdir(), 'omnia-real-quota-'));
    try {
      const pageErrors = await checkQuotaRecovery(operation, profile, baseURL);
      expect(pageErrors).toEqual([]);
    } finally {
      await rm(profile, { recursive: true, force: true });
    }
  });
}

async function checkQuotaRecovery(
  operation: Operation,
  profile: string,
  baseURL: string | undefined,
) {
  if (
    !baseURL ||
    !['127.0.0.1', 'localhost'].includes(new URL(baseURL).hostname)
  )
    throw new Error('Loopback preview required');
  const origin = new URL(baseURL).origin;
  const launch = () =>
    chromium.launchPersistentContext(profile, {
      baseURL,
      serviceWorkers: 'block',
    });
  const healthy = {
    name: 'healthy.pdf',
    mimeType: 'application/pdf',
    buffer: createPdfFixture(),
  };
  const archive = await JSZip.loadAsync(await createEpubFixture());
  // Repeated bytes compress too well to reliably exceed an IndexedDB quota.
  archive.file('OEBPS/padding.bin', randomBytes(3 * mib));
  const epub = {
    name: 'quota.epub',
    mimeType: 'application/epub+zip',
    buffer: await archive.generateAsync({
      type: 'nodebuffer',
      compression: 'STORE',
    }),
  };
  expect(epub.buffer.length).toBeLessThan(5 * mib);
  const id = 'sha256:' + digest(epub.buffer);
  let input = epub;
  const errors: string[] = [];
  const setup = await launch();
  try {
    const page = await setup.newPage();
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/library');
    await importBook(page, healthy);
    await expect(page.getByTestId('library-book')).toHaveCount(1, {
      timeout: 45000,
    });
    if (operation !== 'import') {
      await importBook(page, epub);
      await expect(page.getByTestId('library-book')).toHaveCount(2, {
        timeout: 45000,
      });
      if (operation === 'restore') input = await backup(page);
      // Model an unavailable edition, removing its bytes from both layers.
      await clearStoredPublicationBinaries(page, id);
      await page.evaluate(
        async (file) => {
          const root = await navigator.storage.getDirectory();
          await (
            await root.getDirectoryHandle('publications-v1')
          ).removeEntry(file);
        },
        id.slice(7) + '.epub',
      );
    }
  } finally {
    await setup.close();
  }

  // Chromium can keep accepting IndexedDB writes after a live quota change.
  // Apply the limit before the first navigation after restarting Chromium.
  const context = await launch();
  try {
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push(error.message));
    const client = await context.newCDPSession(page);
    await client.send('Storage.overrideQuotaForOrigin', {
      origin,
      quotaSize: mib,
    });
    const route = operation === 'restore' ? '/settings' : '/library';
    await page.goto(route);
    const before = await canonicalRecoveryInventory(page);
    const files = await publications(page);
    expect(
      await client.send('Storage.getUsageAndQuota', { origin }),
    ).toMatchObject({ overrideActive: true, quota: mib });
    await observeAborts(page);
    await submit(page, operation, input);
    await expect
      .poll(() => page.evaluate(() => Reflect.get(window, 'publicationAborts')))
      .toContain('QuotaExceededError');
    await expect(
      operation === 'import'
        ? page.getByRole('region', { name: 'Import results' })
        : page.getByRole('alert'),
    ).toContainText('Storage quota exceeded. Free up space and try again.');
    expect(await canonicalRecoveryInventory(page)).toEqual(before);
    expect(await publications(page)).toEqual(files);
    expect(await publicationBinaryEvidence(page)).toEqual([
      {
        bookId: 'sha256:' + digest(healthy.buffer),
        size: healthy.buffer.length,
        sha256: digest(healthy.buffer),
      },
    ]);
    await page.goto('/library');
    await page.getByRole('button', { name: 'Read PDF' }).press('Enter');
    await expect(page.getByTestId('reader-page-status')).toHaveText(
      'Page 1 of 2',
    );
    await client.send('Storage.overrideQuotaForOrigin', { origin });
    await page.goto(route);
    await submit(page, operation, input);
    if (operation === 'restore')
      await expect(page.getByText(/Backup restored:/)).toBeVisible();
    await expect
      .poll(() => publicationBinaryEvidence(page))
      .toContainEqual({
        bookId: id,
        size: epub.buffer.length,
        sha256: digest(epub.buffer),
      });
    return errors;
  } finally {
    await context.close();
  }
}

async function submit(page: Page, operation: Operation, input: Input) {
  if (operation === 'import') return importBook(page, input);
  if (operation === 'replacement') {
    const replace = await libraryFormatAction(
      page,
      'Omnia EPUB Fixture',
      'EPUB',
      'Replace EPUB for Omnia EPUB Fixture from this device',
    );
    const chooser = page.waitForEvent('filechooser');
    await replace.press('Enter');
    return (await chooser).setFiles(input);
  }
  await page.locator('input[type="file"]').setInputFiles(input);
  await page
    .getByRole('button', { name: 'Confirm restore', exact: true })
    .press('Enter');
}

// Observe the native transaction result without changing any storage operation.
async function observeAborts(page: Page) {
  await page.evaluate(() => {
    const errors: string[] = [];
    Reflect.set(window, 'publicationAborts', errors);
    const transaction = IDBDatabase.prototype.transaction;
    IDBDatabase.prototype.transaction = function (...args) {
      const tx = transaction.apply(this, args);
      if (
        this.name === 'omnia-reader' &&
        tx.mode === 'readwrite' &&
        tx.objectStoreNames.contains('binaries')
      )
        tx.addEventListener('abort', () => errors.push(tx.error?.name ?? ''));
      return tx;
    };
  });
}

async function publications(page: Page) {
  return page.evaluate(async () => {
    const root = await navigator.storage.getDirectory();
    const dir = await root.getDirectoryHandle('publications-v1');
    const files: string[] = [];
    for await (const name of dir.keys()) files.push(name);
    return files.sort();
  });
}

async function importBook(page: Page, input: Input) {
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Import books' }).click();
  await (await chooser).setFiles(input);
}

async function backup(page: Page) {
  await page.goto('/settings');
  await page.evaluate(() => {
    Object.defineProperty(window, 'showSaveFilePicker', {
      configurable: true,
      value: undefined,
    });
  });
  const pending = page.waitForEvent('download');
  await page
    .getByRole('button', { name: 'Export backup', exact: true })
    .press('Enter');
  const download = await pending;
  return {
    name: download.suggestedFilename(),
    mimeType: 'application/vnd.omnia-reader.backup+zip',
    buffer: await readFile(await download.path()),
  };
}
