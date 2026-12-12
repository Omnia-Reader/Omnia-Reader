import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { arch, platform, release } from 'node:os';
import { resolve } from 'node:path';
import { workspaceRoot } from '@nx/devkit';
import {
  expect,
  test,
  type Page,
  type Browser,
  type TestInfo,
} from '@playwright/test';
import {
  createLargeEpubFixture,
  createLargePdfFixture,
} from './publication-fixtures';
import { importSyncPublication } from './sync-test-helpers';
import { publicationBinaryEvidence } from './canonical-recovery-inventory';
import {
  normalizeReferenceEpub,
  READER_REFERENCE_CORPUS,
} from '../performance/reader-lifecycle-benchmark.mjs';

const digest = (bytes: Buffer) =>
  createHash('sha256').update(bytes).digest('hex');
const git = (...args: string[]) =>
  execFileSync('git', args, {
    cwd: workspaceRoot,
    encoding: 'utf8',
    timeout: 5000,
  }).trim();
const source = () => ({
  commit: git('rev-parse', 'HEAD'),
  dirty: git('status', '--porcelain=v1').length > 0,
});

// eslint-disable-next-line playwright/no-skipped-test
test.skip(
  process.env['READER_RESOURCE_PROFILE'] !== '1',
  'Run the opt-in resource profiler',
);
test.use({ serviceWorkers: 'block', viewport: { width: 1366, height: 768 } });

async function twoFrames(page: Page) {
  await page.evaluate(
    () =>
      new Promise<void>((done) =>
        requestAnimationFrame(() => requestAnimationFrame(() => done())),
      ),
  );
}

async function profileResources(
  format: 'epub' | 'pdf',
  {
    page,
    browser,
    browserName,
    baseURL,
  }: {
    page: Page;
    browser: Browser;
    browserName: string;
    baseURL: string | undefined;
  },
  testInfo: TestInfo,
) {
  // eslint-disable-next-line playwright/no-skipped-test
  test.skip(
    browserName !== 'chromium',
    'DOM counters and forced GC require Chromium CDP',
  );
  test.setTimeout(5 * 60_000);
  const origin = new URL(baseURL ?? 'http://invalid');
  expect(['localhost', '127.0.0.1', '[::1]']).toContain(origin.hostname);
  expect(origin.username + origin.password).toBe('');
  const bytes =
    format === 'epub'
      ? await normalizeReferenceEpub(await createLargeEpubFixture())
      : createLargePdfFixture();
  expect({ size: bytes.length, sha256: digest(bytes) }).toEqual(
    READER_REFERENCE_CORPUS[format],
  );
  const title =
    format === 'epub' ? 'Omnia Large EPUB Fixture' : 'Omnia Large PDF Fixture';
  const manifest = await readFile(
    resolve(
      workspaceRoot,
      process.env['READER_RESOURCE_ARTIFACT_ROOT'] ??
        'dist/apps/omnia-reader/browser',
      'ngsw.json',
    ),
  );
  const errors: string[] = [];
  let errorCount = 0;
  const record = (message: string) => {
    errorCount++;
    if (errors.length < 100) errors.push(message.slice(0, 2048));
  };
  page.on('pageerror', (error) => record(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') record(`console: ${message.text()}`);
  });
  // Keep only strings and counters, never Blob, iframe, canvas or worker objects.
  await page.addInitScript(() => {
    if (window !== window.top) return;
    const active = new Map<string, { type: string; size: number | null }>();
    let created = 0;
    let revoked = 0;
    const create = URL.createObjectURL.bind(URL);
    const revoke = URL.revokeObjectURL.bind(URL);
    URL.createObjectURL = (object) => {
      const url = create(object);
      created++;
      active.set(url, {
        type: object instanceof Blob ? object.type : 'MediaSource',
        size: object instanceof Blob ? object.size : null,
      });
      return url;
    };
    URL.revokeObjectURL = (url) => {
      if (active.delete(url)) revoked++;
      revoke(url);
    };
    Object.defineProperty(window, '__omniaResourceUrls', {
      value: () => ({ created, revoked, active: [...active.values()] }),
    });
  });
  const session = await page.context().newCDPSession(page);
  await session.send('Performance.enable');
  const snapshots: Record<string, unknown>[] = [];
  let warmedBaseline: Record<string, number> | undefined;
  const report = {
    schemaVersion: 1,
    kind: 'supplemental-reader-resource-profile',
    format,
    primaryPerformanceAcceptance: false,
    completed: false,
    source: source(),
    sourceAtEnd: {} as ReturnType<typeof source>,
    runtime: {
      node: process.version,
      playwright: JSON.parse(
        await readFile(
          resolve(workspaceRoot, 'node_modules/@playwright/test/package.json'),
          'utf8',
        ),
      ).version,
      browser: browser.version(),
      platform: platform(),
      arch: arch(),
      release: release(),
    },
    artifact: { manifestSha256: digest(manifest) },
    corpus: READER_REFERENCE_CORPUS[format],
    warmups: 2,
    measuredCycles: 10,
    postCloseObservationDelayMs: 2000,
    scope:
      'One isolated page/context per format, SW blocked. Object URLs cover only the top document, dedicated workers exclude service workers. CDP counters cover renderer DOM including detached documents; heap excludes native/GPU allocations. GC and instrumentation affect this diagnostic. No universal leak-free conclusion.',
    baseline: 'Second warmup close; deltas recorded on subsequent closes only',
    snapshots,
    errors,
    errorCount: 0,
  };
  const capture = async (phase: string, cycle: number) => {
    await twoFrames(page);
    await session.send('HeapProfiler.collectGarbage');
    const dom = await session.send('Memory.getDOMCounters');
    const { metrics } = await session.send('Performance.getMetrics');
    const heapBytes = metrics.find(
      (metric) => metric.name === 'JSHeapUsedSize',
    )?.value;
    expect(heapBytes).toBeGreaterThan(0);
    const attached = await page.evaluate(() => ({
      frames: document.querySelectorAll('iframe').length,
      canvases: document.querySelectorAll('canvas').length,
      urls: (
        window as Window & {
          __omniaResourceUrls: () => {
            created: number;
            revoked: number;
            active: { type: string; size: number | null }[];
          };
        }
      ).__omniaResourceUrls(),
    }));
    const snapshot = {
      phase,
      cycle,
      heapBytes,
      dom,
      attached,
      frameCount: page.frames().length,
      dedicatedWorkers: page
        .workers()
        .map((worker) => worker.url())
        .sort(),
    };
    const counters = {
      heapBytes: heapBytes as number,
      documents: dom.documents,
      nodes: dom.nodes,
      listeners: dom.jsEventListeners,
      frames: snapshot.frameCount,
      canvases: attached.canvases,
      workers: snapshot.dedicatedWorkers.length,
      objectUrls: attached.urls.active.length,
    };
    if (phase === 'warmup-close' && cycle === 1) warmedBaseline = counters;
    snapshots.push({
      ...snapshot,
      deltaFromWarmBaseline:
        phase === 'measured-close' && warmedBaseline
          ? Object.fromEntries(
              Object.entries(counters).map(([key, value]) => [
                key,
                value - (warmedBaseline?.[key] ?? 0),
              ]),
            )
          : null,
    });
    await writeFile(
      testInfo.outputPath('resource-profile.json'),
      JSON.stringify(report, null, 2),
    );
    return snapshot;
  };
  let cleanupFailure: unknown;
  try {
    await page.goto('/library');
    const served = await page.request.get('/ngsw.json');
    expect(served.ok()).toBe(true);
    expect(digest(await served.body())).toBe(digest(manifest));
    await importSyncPublication(
      page,
      `resource-reference.${format}`,
      format === 'epub' ? 'application/epub+zip' : 'application/pdf',
      bytes,
      title,
    );
    const before = await publicationBinaryEvidence(page);
    await capture('imported', -1);
    for (let cycle = 0; cycle < 12; cycle++) {
      await page
        .getByTestId('library-book')
        .getByRole('button', {
          name: new RegExp(`^(?:Read|Resume) ${format.toUpperCase()}\\b`),
        })
        .click();
      if (format === 'epub') {
        await expect(
          page
            .getByTestId('publication-viewport')
            .frameLocator('iframe')
            .getByRole('heading', { name: 'Chapter 1', exact: true }),
        ).toBeVisible();
      } else {
        await expect(page.getByTestId('reader-page-status')).toHaveText(
          'Page 1 of 180',
        );
        await expect(
          page.locator('.pdfViewer .page[data-page-number="1"] canvas'),
        ).toBeVisible();
        await expect(
          page
            .locator('.pdfViewer .page[data-page-number="1"] .textLayer')
            .getByText('Omnia Large PDF Fixture - Page 1', { exact: true }),
        ).toBeVisible();
      }
      await capture(cycle < 2 ? 'warmup-open' : 'measured-open', cycle);
      await page.getByRole('link', { name: 'Library', exact: true }).click();
      await expect(
        page.getByRole('heading', { name: 'Library', exact: true }),
      ).toBeVisible();
      await expect(page.getByTestId('publication-viewport')).toHaveCount(0);
      await expect(page.locator('iframe, canvas')).toHaveCount(0);
      await capture(
        cycle < 2 ? 'warmup-close-immediate' : 'measured-close-immediate',
        cycle,
      );
      // A fixed observation interval separates transient asynchronous teardown
      // from retained resources. It is not a proof of universal quiescence.
      await page.evaluate(
        () => new Promise<void>((done) => setTimeout(done, 2000)),
      );
      await capture(cycle < 2 ? 'warmup-close' : 'measured-close', cycle);
    }
    expect(await publicationBinaryEvidence(page)).toEqual(before);
    expect(errorCount, errors.join('\n')).toBe(0);
    report.sourceAtEnd = source();
    expect(report.sourceAtEnd).toEqual(report.source);
    report.completed = true;
  } catch (error) {
    record(`profile: ${String(error)}`);
    throw error;
  } finally {
    report.sourceAtEnd = source();
    report.errorCount = errorCount;
    try {
      await session.detach();
    } catch (error) {
      cleanupFailure = error;
      record(`cleanup: ${String(error)}`);
      report.errorCount = errorCount;
      report.completed = false;
    }
    await writeFile(
      testInfo.outputPath('resource-profile.json'),
      JSON.stringify(report, null, 2),
    );
    await testInfo.attach('reader-resource-profile', {
      path: testInfo.outputPath('resource-profile.json'),
      contentType: 'application/json',
    });
  }
  if (cleanupFailure) throw cleanupFailure;
  return report;
}

for (const format of ['epub', 'pdf'] as const) {
  test(`profiles retained resources after repeated ${format.toUpperCase()} closes`, async ({
    page,
    browser,
    browserName,
    baseURL,
  }, testInfo) => {
    const result = await profileResources(
      format,
      { page, browser, browserName, baseURL },
      testInfo,
    );
    expect(result.completed).toBe(true);
  });
}
