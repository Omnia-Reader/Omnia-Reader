import { createHash } from 'node:crypto';
import { expect, test as base, webkit, type Page } from '@playwright/test';
import { publicationBinaryEvidence } from './canonical-recovery-inventory';
import { createPdfFixture } from './publication-fixtures';
import { openLibraryPublication } from './reader-state-helpers';

// Ephemeral WebKit sessions can reject OPFS writes. A blank user data
// directory asks Playwright to create and dispose a fresh persistent profile.
const test = base.extend({
  page: async ({ page, baseURL }, use, testInfo) => {
    if (testInfo.project.name !== 'webkit') {
      await use(page);
      return;
    }
    const context = await webkit.launchPersistentContext('', { baseURL });
    try {
      await use(await context.newPage());
    } finally {
      await context.close();
    }
  },
});

test('retries lazy binary migration after an interrupted OPFS close', async ({
  page,
}) => {
  await page.goto('/library');
  const opfsFailure = await page.evaluate(async () => {
    try {
      const root = await navigator.storage.getDirectory();
      const handle = await root.getFileHandle('migration-capability-probe', {
        create: true,
      });
      const writable = await handle.createWritable();
      await writable.write(new Uint8Array([0]));
      await writable.close();
      await root.removeEntry('migration-capability-probe');
      return null;
    } catch (error) {
      return String(error);
    }
  });
  // eslint-disable-next-line playwright/no-skipped-test
  test.skip(opfsFailure !== null, `Writable OPFS unavailable: ${opfsFailure}`);
  await page.addInitScript(() => {
    if (localStorage.getItem('migration-opfs-enabled') !== 'true') {
      Object.defineProperty(navigator.storage, 'getDirectory', {
        configurable: true,
        value: undefined,
      });
    } else if (localStorage.getItem('migration-interrupt-close') === 'true') {
      const createWritable = FileSystemFileHandle.prototype.createWritable;
      FileSystemFileHandle.prototype.createWritable = async function (...args) {
        const writable = await createWritable.apply(this, args);
        const close = writable.close.bind(writable);
        writable.close = async () => {
          await close();
          localStorage.setItem('migration-close-interrupted', 'true');
          throw new DOMException(
            'Simulated migration interruption',
            'AbortError',
          );
        };
        return writable;
      };
    }
  });
  const pdf = createPdfFixture();
  const sha256 = createHash('sha256').update(pdf).digest('hex');
  const expected = [{ bookId: `sha256:${sha256}`, sha256, size: pdf.length }];
  await page.goto('/library');
  const choosing = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Import books' }).click();
  await (
    await choosing
  ).setFiles({
    name: 'legacy-fallback.pdf',
    mimeType: 'application/pdf',
    buffer: pdf,
  });
  await expect(page.getByRole('button', { name: 'Read PDF' })).toBeVisible();
  expect(await binaryStorage(page)).toBe('indexeddb');
  expect(await publicationBinaryEvidence(page)).toEqual(expected);
  await page.evaluate(() => {
    localStorage.setItem('migration-opfs-enabled', 'true');
    localStorage.setItem('migration-interrupt-close', 'true');
  });
  await page.reload();
  await openLibraryPublication(page, 'Omnia PDF Fixture', {
    navigateToLibrary: false,
  });
  await expect(page.getByTestId('reader-page-status')).toHaveText(
    'Page 1 of 2',
  );
  expect(await binaryStorage(page)).toBe('indexeddb');
  expect(await publicationBinaryEvidence(page)).toEqual(expected);
  expect(
    await page.evaluate(() =>
      localStorage.getItem('migration-close-interrupted'),
    ),
  ).toBe('true');
  expect(
    await page.evaluate(async (sha256) => {
      const root = await navigator.storage.getDirectory();
      const directory = await root.getDirectoryHandle('publications-v1');
      return directory.getFileHandle(`${sha256}.pdf`).then(
        () => true,
        () => false,
      );
    }, sha256),
  ).toBe(false);
  await page.evaluate(() =>
    localStorage.removeItem('migration-interrupt-close'),
  );
  await page.reload();
  await expect(page.getByTestId('reader-page-status')).toHaveText(
    'Page 1 of 2',
  );
  await expect.poll(() => binaryStorage(page)).toBe('opfs');
  expect(await publicationBinaryEvidence(page)).toEqual(expected);
});

async function binaryStorage(page: Page): Promise<string> {
  return page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('omnia-reader');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise<string>((resolve, reject) => {
        const request = database
          .transaction('binaries')
          .objectStore('binaries')
          .getAll();
        request.onsuccess = () => resolve(request.result[0]?.storage);
        request.onerror = () => reject(request.error);
      });
    } finally {
      database.close();
    }
  });
}
