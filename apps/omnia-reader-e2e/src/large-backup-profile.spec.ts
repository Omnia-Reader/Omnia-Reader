import { createHash, randomBytes } from 'node:crypto';
import { stat } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { expect, test, type Page } from '@playwright/test';
import JSZip from 'jszip';
import { publicationBinaryEvidence } from './canonical-recovery-inventory';
import { createEpubFixture } from './publication-fixtures';

const padding = 32 * 1024 * 1024;

// eslint-disable-next-line playwright/no-skipped-test
test.skip(
  ({ browserName }) =>
    process.env['LARGE_BACKUP_PROFILE'] !== '1' || browserName !== 'chromium',
  'Opt in to the desktop Chromium archive profile',
);

test('profiles large backup export and clean restore', async ({
  browser,
  page,
}, testInfo) => {
  test.setTimeout(600_000);
  await page.goto('/');
  const expected = [];
  for (let index = 1; index <= 4; index++) {
    const title = 'Archive fixture ' + index;
    const epub = await JSZip.loadAsync(await createEpubFixture({ title }));
    epub.file('padding.bin', randomBytes(padding), { compression: 'STORE' });
    const buffer = await epub.generateAsync({ type: 'nodebuffer' });
    const sha256 = createHash('sha256').update(buffer).digest('hex');
    expected.push({ bookId: 'sha256:' + sha256, sha256, size: buffer.length });
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'Import books' }).click();
    await (
      await chooser
    ).setFiles({
      name: title + '.epub',
      mimeType: 'application/epub+zip',
      buffer,
    });
    await expect(page.getByText(title, { exact: true })).toBeVisible({
      timeout: 90_000,
    });
  }
  expected.sort((a, b) => a.bookId.localeCompare(b.bookId));
  expect(await publicationBinaryEvidence(page)).toEqual(expected);
  await page.getByRole('link', { name: 'Settings', exact: true }).click();
  await page.evaluate(() => {
    Object.defineProperty(window, 'showSaveFilePicker', {
      configurable: true,
      value: undefined,
    });
  });
  const exported = await measure(page, async () => {
    const download = page.waitForEvent('download', { timeout: 120_000 });
    await page.getByRole('button', { name: 'Export backup' }).click();
    return (await download).path();
  });
  const archive = exported.result;
  const { size } = await stat(archive);
  expect(size).toBeGreaterThan(4 * padding);
  const replacement = await browser.newContext();
  try {
    const restored = await replacement.newPage();
    await restored.goto('/');
    await expect(
      restored.getByText('Your library is empty', { exact: true }),
    ).toBeVisible();
    await restored.getByRole('link', { name: 'Settings', exact: true }).click();
    const imported = await measure(restored, async () => {
      await restored.locator('#backup-archive-input').setInputFiles(archive);
      await restored
        .getByRole('button', { name: 'Confirm restore', exact: true })
        .press('Enter', { timeout: 120_000 });
      await expect(restored.getByRole('status')).toContainText(
        'Backup restored: 4 added, 0 updated,',
        { timeout: 120_000 },
      );
    });
    expect(await publicationBinaryEvidence(restored)).toEqual(expected);
    await testInfo.attach('large-backup-profile', {
      contentType: 'application/json',
      body: JSON.stringify({
        chromium: browser.version(),
        archiveBytes: size,
        publications: expected,
        export: exported.metrics,
        restore: imported.metrics,
      }),
    });
  } finally {
    await replacement.close();
  }
});

async function measure<T>(page: Page, operation: () => Promise<T>) {
  const session = await page.context().newCDPSession(page);
  await session.send('Performance.enable');
  const samples: number[] = [];
  async function sample() {
    const { metrics } = await session.send('Performance.getMetrics');
    const used = metrics.find((m) => m.name === 'JSHeapUsedSize');
    if (!used) throw new Error('JavaScript heap measurement unavailable');
    samples.push(used.value);
  }
  try {
    await sample();
    const start = performance.now();
    let running = true;
    const [measurement] = await Promise.all([
      operation()
        .then((result) => ({
          result,
          elapsedMs: Math.round(performance.now() - start),
        }))
        .finally(() => {
          running = false;
        }),
      (async () => {
        do {
          await delay(250);
          if (running) await sample();
        } while (running);
      })(),
    ]);
    await sample();
    return {
      result: measurement.result,
      metrics: {
        elapsedMs: measurement.elapsedMs,
        samples: samples.length,
        initialHeapBytes: samples[0],
        maxObservedHeapBytes: Math.max(...samples),
        finalHeapBytes: samples.at(-1),
      },
    };
  } finally {
    await session.detach();
  }
}
