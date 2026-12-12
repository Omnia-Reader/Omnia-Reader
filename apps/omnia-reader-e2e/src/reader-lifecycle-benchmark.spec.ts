import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { arch, cpus, platform, release, totalmem } from 'node:os';
import { join, resolve } from 'node:path';
import { workspaceRoot } from '@nx/devkit';
import {
  chromium,
  expect,
  test,
  type BrowserContext,
  type Locator,
  type Page,
  type TestInfo,
} from '@playwright/test';
import {
  createLargeEpubFixture,
  createLargePdfFixture,
} from './publication-fixtures';
import { importSyncPublication } from './sync-test-helpers';
import { publicationBinaryEvidence } from './canonical-recovery-inventory';
import {
  READER_TIMING_DISTRIBUTIONS,
  READER_REFERENCE_CORPUS,
  buildReaderTimingReport,
  normalizeReferenceEpub,
  readerTimingPlan,
} from '../performance/reader-lifecycle-benchmark.mjs';

type Format = 'epub' | 'pdf';
const title = 'Omnia Large EPUB Fixture';
const sha256 = (bytes: Buffer) =>
  createHash('sha256').update(bytes).digest('hex');

// eslint-disable-next-line playwright/no-skipped-test
test.skip(
  process.env['READER_LIFECYCLE_BENCHMARK'] !== '1',
  'Run the opt-in reference reader benchmark',
);

function previewOrigin(baseURL: string | undefined) {
  if (!baseURL) throw new Error('An isolated production preview is required');
  const url = new URL(baseURL);
  if (
    !['http:', 'https:'].includes(url.protocol) ||
    !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.pathname !== '/'
  )
    throw new Error('The benchmark requires a credential-free loopback origin');
  return url.origin;
}

async function readerReady(page: Page, format: Format) {
  if (format === 'pdf') {
    await expect(page.getByTestId('reader-page-status')).toHaveText(
      'Page 1 of 180',
    );
    const firstPage = page.locator('.pdfViewer .page[data-page-number="1"]');
    await expect(firstPage.locator('canvas')).toBeVisible();
    await expect(
      firstPage
        .locator('.textLayer')
        .getByText('Omnia Large PDF Fixture - Page 1', { exact: true }),
    ).toBeVisible();
  } else {
    await expect(
      page
        .getByTestId('publication-viewport')
        .frameLocator('iframe')
        .getByRole('heading', { name: 'Chapter 1', exact: true }),
    ).toBeVisible();
  }
  await expect(
    page
      .getByRole('group', { name: 'Reading format' })
      .getByRole('button', { name: new RegExp(`^${format.toUpperCase()}\\b`) }),
  ).toHaveAttribute('aria-pressed', 'true');
}

async function visibleClock(page: Page) {
  return page.evaluate(
    () =>
      new Promise<number>((resolveClock) => {
        requestAnimationFrame(() =>
          requestAnimationFrame(() => resolveClock(performance.now())),
        );
      }),
  );
}

async function measureOpen(page: Page, button: Locator, format: Format) {
  await expect(button).toBeVisible();
  await expect(button).toBeEnabled();
  // Capture the same page clock immediately before dispatching the format action.
  const started = await button.evaluate((element) => {
    const start = performance.now();
    (element as HTMLButtonElement).click();
    return start;
  });
  await readerReady(page, format);
  const elapsed = (await visibleClock(page)) - started;
  if (!Number.isFinite(elapsed) || elapsed < 0)
    throw new Error('Invalid reader clock interval');
  return elapsed;
}

function libraryButton(page: Page, format: Format) {
  return page
    .getByTestId('library-book')
    .filter({ hasText: title })
    .getByRole('button', {
      name: new RegExp(`^(?:Read|Resume) ${format.toUpperCase()}\\b`),
    });
}

function switchButton(page: Page, format: Format) {
  return page
    .getByRole('group', { name: 'Reading format' })
    .getByRole('button', { name: new RegExp(`^${format.toUpperCase()}\\b`) });
}

async function leaveReader(page: Page) {
  await page.getByRole('link', { name: 'Library', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Library', exact: true }),
  ).toBeVisible();
  await expect(page.getByTestId('publication-viewport')).toHaveCount(0);
  await expect(page.locator('.pdfViewer canvas')).toHaveCount(0);
}

async function prepareReferenceLibrary(page: Page, epub: Buffer, pdf: Buffer) {
  await page.goto('/library');
  await importSyncPublication(
    page,
    'reference.epub',
    'application/epub+zip',
    epub,
    title,
  );
  await importSyncPublication(
    page,
    'reference.pdf',
    'application/pdf',
    pdf,
    'Omnia Large PDF Fixture',
  );
  await expect(page.getByTestId('library-book')).toHaveCount(2);
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: `Add PDF for ${title}` }).click();
  await (
    await chooser
  ).setFiles({
    name: 'reference.pdf',
    mimeType: 'application/pdf',
    buffer: pdf,
  });
  const dialog = page.getByRole('dialog', {
    name: 'Associate an existing book',
  });
  await dialog.getByRole('radio', { name: /Omnia Large PDF Fixture/ }).check();
  await dialog.getByRole('button', { name: 'Associate books' }).click();
  await expect(page.getByTestId('library-book')).toHaveCount(1);
  await expect(libraryButton(page, 'epub')).toBeVisible();
  await expect(libraryButton(page, 'pdf')).toBeVisible();
}

async function runReaderLifecycleBenchmark(
  browserName: string,
  baseURL: string | undefined,
  testInfo: TestInfo,
) {
  // eslint-disable-next-line playwright/no-skipped-test
  test.skip(
    browserName !== 'chromium',
    'Process identity and cache control use Chromium CDP',
  );
  test.setTimeout(20 * 60_000);
  const mode =
    process.env['READER_BENCHMARK_SMOKE'] === '1' ? 'smoke' : 'measurement';
  const plan = readerTimingPlan(mode);
  const samples: Record<string, number[]> = Object.fromEntries(
    READER_TIMING_DISTRIBUTIONS.map((id) => [id, []]),
  );
  const discardedWarmups: Record<string, number> = Object.fromEntries(
    READER_TIMING_DISTRIBUTIONS.map((id) => [id, 0]),
  );
  const errors: string[] = [];
  const diagnostics = { console: 0, pageerror: 0, benchmark: 0, cleanup: 0 };
  const captureError = (
    role: string,
    kind: keyof typeof diagnostics,
    message: string,
  ) => {
    diagnostics[kind]++;
    if (errors.length < 100)
      errors.push(`${role}: ${kind}: ${message.slice(0, 1000)}`);
  };
  const processes: { role: string; pid: number }[] = [];
  const origin = previewOrigin(baseURL);
  const profile = testInfo.outputPath('reader-benchmark-profile');
  const artifactRoot = resolve(
    workspaceRoot,
    process.env['READER_BENCHMARK_ARTIFACT_ROOT'] ??
      'dist/apps/omnia-reader/browser',
  );
  const gitOptions = {
    cwd: workspaceRoot,
    encoding: 'utf8' as const,
    timeout: 5000,
  };
  const source = {
    commit: execFileSync('git', ['rev-parse', 'HEAD'], gitOptions).trim(),
    dirty:
      execFileSync(
        'git',
        ['status', '--porcelain=v1', '--untracked-files=normal'],
        gitOptions,
      ).trim().length > 0,
    nodeVersion: process.version,
    commitAtEnd: '',
    dirtyAtEnd: true,
  };
  const identity = {
    recordedAt: new Date().toISOString(),
    source,
    host: {
      platform: platform(),
      arch: arch(),
      release: release(),
      cpuModel: cpus()[0]?.model,
      logicalCpus: cpus().length,
      totalMemoryBytes: totalmem(),
      constraints: 'uncontrolled',
      powerMode: 'uncontrolled',
      viewport: '1366x768',
      deviceScaleFactor: 1,
    },
    runtime: {
      browserName: 'chromium',
      browserVersion: '',
      playwrightVersion: JSON.parse(
        await readFile(
          join(workspaceRoot, 'node_modules/@playwright/test/package.json'),
          'utf8',
        ),
      ).version,
      headless: true,
    },
    artifact: { manifestSha256: '' },
    corpus: [] as { format: Format; size: number; sha256: string }[],
    processes,
    diagnostics,
    clock:
      'page performance.now at programmatic format-button click to expected visible content plus two animation frames',
    coldPolicy:
      'new browser process, HTTP cache cleared and disabled; import/library startup excluded; OS and disk caches uncontrolled',
    warmPolicy: 'same process and normal cache policy after warmups',
    serviceWorkers: 'blocked',
  };
  let context: BrowserContext | undefined;
  let failure: unknown;
  let report: ReturnType<typeof buildReaderTimingReport> | undefined;
  const launch = async (role: string, cold = false) => {
    const executablePath = process.env['PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'];
    context = await chromium.launchPersistentContext(profile, {
      baseURL: origin,
      headless: true,
      serviceWorkers: 'block',
      viewport: { width: 1366, height: 768 },
      deviceScaleFactor: 1,
      ...(executablePath ? { executablePath } : {}),
    });
    const browser = context.browser();
    if (!browser) throw new Error('Missing benchmark browser identity');
    identity.runtime.browserVersion = browser.version();
    const processSession = await browser.newBrowserCDPSession();
    try {
      const { processInfo } = await processSession.send(
        'SystemInfo.getProcessInfo',
      );
      const own = processInfo.filter(({ type }) => type === 'browser');
      expect(own).toHaveLength(1);
      const pid = own[0].id;
      expect(Number.isSafeInteger(pid) && pid > 1).toBe(true);
      expect(pid).not.toBe(processes.at(-1)?.pid);
      processes.push({ role, pid });
    } finally {
      await processSession.detach();
    }
    const page = context.pages()[0] ?? (await context.newPage());
    await page.bringToFront();
    page.on('console', (message) => {
      if (message.type() === 'error')
        captureError(role, 'console', message.text());
    });
    page.on('pageerror', (error) =>
      captureError(role, 'pageerror', error.message),
    );
    if (cold) {
      const network = await context.newCDPSession(page);
      await network.send('Network.enable');
      await network.send('Network.clearBrowserCache');
      await network.send('Network.setCacheDisabled', { cacheDisabled: true });
    }
    await page.goto('/library');
    await expect(
      page.getByRole('heading', { name: 'Library', exact: true }),
    ).toBeVisible();
    return page;
  };
  const close = async () => {
    const owned = context;
    const browser = owned?.browser();
    await owned?.close();
    context = undefined;
    expect(browser?.isConnected()).toBe(false);
  };
  const record = (id: string, index: number, elapsed: number) => {
    if (index < plan.warmupsPerDistribution) discardedWarmups[id]++;
    else samples[id].push(elapsed);
  };
  const checkpoint = async (phase: string) => {
    await writeFile(
      testInfo.outputPath('reader-benchmark-progress.json'),
      JSON.stringify(
        {
          phase,
          recordedSamples: Object.fromEntries(
            READER_TIMING_DISTRIBUTIONS.map((id) => [id, samples[id].length]),
          ),
          discardedWarmups,
          processCount: processes.length,
          diagnostics,
        },
        null,
        2,
      ),
    );
  };
  try {
    const manifest = await readFile(join(artifactRoot, 'ngsw.json'));
    identity.artifact.manifestSha256 = sha256(manifest);
    const response = await fetch(`${origin}/ngsw.json`);
    expect(response.ok).toBe(true);
    expect(sha256(Buffer.from(await response.arrayBuffer()))).toBe(
      identity.artifact.manifestSha256,
    );
    const epub = await normalizeReferenceEpub(await createLargeEpubFixture());
    const pdf = createLargePdfFixture();
    expect(epub.length).toBe(READER_REFERENCE_CORPUS.epub.size);
    expect(sha256(epub)).toBe(READER_REFERENCE_CORPUS.epub.sha256);
    expect(pdf.length).toBe(READER_REFERENCE_CORPUS.pdf.size);
    expect(sha256(pdf)).toBe(READER_REFERENCE_CORPUS.pdf.sha256);
    identity.corpus = [
      { format: 'epub', size: epub.length, sha256: sha256(epub) },
      { format: 'pdf', size: pdf.length, sha256: sha256(pdf) },
    ];
    await writeFile(testInfo.outputPath('reference.epub'), epub);
    await writeFile(testInfo.outputPath('reference.pdf'), pdf);
    const expectedBytes = identity.corpus
      .map(({ size, sha256: hash }) => ({
        bookId: `sha256:${hash}`,
        size,
        sha256: hash,
      }))
      .sort((a, b) => a.bookId.localeCompare(b.bookId));
    const prepared = await launch('prepare');
    await test.step('prepare the exact associated reference editions', () =>
      prepareReferenceLibrary(prepared, epub, pdf));
    expect(await publicationBinaryEvidence(prepared)).toEqual(expectedBytes);
    await close();
    const iterations =
      plan.warmupsPerDistribution + plan.samplesPerDistribution;
    for (const format of ['epub', 'pdf'] as const) {
      for (let index = 0; index < iterations; index++) {
        const page = await launch(`cold-${format}-${index}`, true);
        const elapsed = await test.step(`cold ${format} ${index + 1}`, () =>
          measureOpen(page, libraryButton(page, format), format));
        record(`cold-open-${format}`, index, elapsed);
        await leaveReader(page);
        await close();
        await checkpoint(`cold-${format}`);
      }
      const page = await launch(`warm-${format}`);
      for (let index = 0; index < iterations; index++) {
        const elapsed = await test.step(`warm ${format} ${index + 1}`, () =>
          measureOpen(page, libraryButton(page, format), format));
        record(`warm-reopen-${format}`, index, elapsed);
        await leaveReader(page);
        await checkpoint(`warm-${format}`);
      }
      await close();
    }
    const switching = await launch('switching');
    await measureOpen(switching, libraryButton(switching, 'epub'), 'epub');
    for (let index = 0; index < iterations; index++) {
      record(
        'switch-epub-to-pdf',
        index,
        await test.step(`switch to PDF ${index + 1}`, () =>
          measureOpen(switching, switchButton(switching, 'pdf'), 'pdf')),
      );
      record(
        'switch-pdf-to-epub',
        index,
        await test.step(`switch to EPUB ${index + 1}`, () =>
          measureOpen(switching, switchButton(switching, 'epub'), 'epub')),
      );
      await checkpoint('switching');
    }
    await leaveReader(switching);
    expect(await publicationBinaryEvidence(switching)).toEqual(expectedBytes);
    await close();
  } catch (error) {
    failure = error;
    captureError(
      'run',
      'benchmark',
      error instanceof Error ? error.message : String(error),
    );
  } finally {
    try {
      if (context) await close();
    } catch (error) {
      failure ??= error;
      captureError(
        'run',
        'cleanup',
        error instanceof Error ? error.message : String(error),
      );
    }
    try {
      source.commitAtEnd = execFileSync(
        'git',
        ['rev-parse', 'HEAD'],
        gitOptions,
      ).trim();
      source.dirtyAtEnd =
        execFileSync(
          'git',
          ['status', '--porcelain=v1', '--untracked-files=normal'],
          gitOptions,
        ).trim().length > 0;
      report = buildReaderTimingReport({
        mode,
        identity,
        samples,
        discardedWarmups,
        errors,
      });
      const reportPath = testInfo.outputPath(
        'reader-lifecycle-observations.json',
      );
      await writeFile(reportPath, JSON.stringify(report, null, 2));
      await testInfo.attach('reader-lifecycle-observations', {
        path: reportPath,
        contentType: 'application/json',
      });
    } catch (error) {
      failure ??= error;
    }
  }
  if (failure) throw failure;
  if (!report) throw new Error('The benchmark did not retain a report');
  return report;
}

test('records fresh-process opens, warm reopens and both reference format switches', async ({
  browserName,
  baseURL,
}, testInfo) => {
  const report = await runReaderLifecycleBenchmark(
    browserName,
    baseURL,
    testInfo,
  );
  expect(
    report.collectionComplete,
    JSON.stringify(report.errors.slice(0, 5)),
  ).toBe(true);
  expect(report.benchmarkComplete).toBe(report.mode === 'measurement');
});
