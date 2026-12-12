import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { createBundleReport } from './bundle-report.mjs';

async function fixture(t) {
  const dir = await mkdtemp(join(tmpdir(), 'omnia-bundle-report-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const rootDir = join(dir, 'browser');
  await mkdir(join(rootDir, 'assets/pdfjs'), { recursive: true });
  const outputs = {};
  const add = async (file, bytes, entryPoint, imports = []) => {
    await writeFile(join(rootDir, file), 'x'.repeat(bytes));
    outputs[file] = {
      bytes,
      ...(entryPoint ? { entryPoint } : {}),
      inputs: {},
      imports,
    };
  };
  const staticImport = (path) => ({ path, kind: 'import-statement' });
  const lazyImport = (path) => ({ path, kind: 'dynamic-import' });
  await add('main.js', 10, 'apps/omnia-reader/src/main.ts', [
    staticImport('shared.js'),
    lazyImport('epub.js'),
    lazyImport('pdf.js'),
  ]);
  await add('shared.js', 5);
  await add('styles.css', 6, 'angular:styles/global:styles');
  await add('font.woff2', 100);
  outputs['styles.css'].imports.push({ path: 'font.woff2', kind: 'url-token' });
  await add('epub.js', 11, 'libs/reader/epub/src/index.ts', [
    staticImport('main.js'),
    lazyImport('epub-vendor.js'),
  ]);
  await add(
    'epub-vendor.js',
    19,
    'node_modules/@likecoin/epub-ts/dist/epub.js',
    [staticImport('main.js')],
  );
  await add('pdf.js', 13, 'libs/reader/pdf/src/index.ts', [
    staticImport('main.js'),
    lazyImport('pdf-vendor.js'),
  ]);
  await add('pdf-vendor.js', 17, 'node_modules/pdfjs-dist/build/pdf.mjs', [
    staticImport('main.js'),
  ]);
  await add(
    'worker-hash.js',
    7,
    'libs/library/data-access/src/lib/publication-hash.worker.ts',
  );
  await writeFile(
    join(rootDir, 'assets/pdfjs/pdf.worker.min.mjs'),
    'pdf-worker',
  );
  await writeFile(join(rootDir, 'ngsw-worker.js'), 'service-worker');
  await writeFile(
    join(rootDir, 'index.html'),
    '<link rel="stylesheet" href="styles.css"><link rel="stylesheet" href="styles.css"><script type="module" src="main.js"></script>',
  );
  const statsPath = join(dir, 'browser-stats.json');
  const lockfilePath = join(dir, 'package-lock.json');
  await writeFile(lockfilePath, '{}');
  const save = () =>
    writeFile(statsPath, JSON.stringify({ inputs: {}, outputs }));
  await save();
  return {
    rootDir,
    statsPath,
    lockfilePath,
    commit: 'a'.repeat(40),
    outputs,
    save,
  };
}

test('records initial static closure and complete lazy engine loads without following router imports', async (t) => {
  const input = await fixture(t);
  const report = await createBundleReport(input);
  assert.equal(report.initial.bytes, 21);
  assert.deepEqual(report.initial.files, [
    'main.js',
    'shared.js',
    'styles.css',
  ]);
  assert.equal(report.engines.epub.additionalBytes, 30);
  assert.deepEqual(report.engines.epub.additionalFiles, [
    'epub-vendor.js',
    'epub.js',
  ]);
  assert.equal(report.engines.pdf.additionalBytes, 30);
  assert.deepEqual(report.engines.pdf.additionalFiles, [
    'pdf-vendor.js',
    'pdf.js',
  ]);
  assert.deepEqual(report.engines.pdf.initialDependencies, [
    'main.js',
    'shared.js',
  ]);
  assert.ok(
    report.outputs.every(({ sha256 }) => /^[a-f0-9]{64}$/.test(sha256)),
  );
  assert.deepEqual(report, await createBundleReport(input));
});

test('records bundled hash and copied PDF/service workers independently', async (t) => {
  const report = await createBundleReport(await fixture(t));
  assert.deepEqual(
    report.workers.map(({ file, bytes }) => ({ file, bytes })),
    [
      { file: 'assets/pdfjs/pdf.worker.min.mjs', bytes: 10 },
      { file: 'ngsw-worker.js', bytes: 14 },
      { file: 'worker-hash.js', bytes: 7 },
    ],
  );
});

test('does not count Angular embedded component CSS as a separate emitted artifact', async (t) => {
  const input = await fixture(t);
  input.outputs['component.css'] = {
    bytes: 99,
    'ng-component': true,
    imports: [],
    inputs: { 'apps/omnia-reader/src/component.css': { bytesInOutput: 98 } },
  };
  await input.save();
  const report = await createBundleReport(input);
  assert.equal(report.initial.bytes, 21);
  assert.ok(!report.outputs.some(({ file }) => file === 'component.css'));
  assert.deepEqual(report.embeddedComponentStyles, [
    {
      file: 'component.css',
      bytes: 99,
      inputs: ['apps/omnia-reader/src/component.css'],
    },
  ]);
});

test('rejects missing engines, workers, graph outputs, mismatched sizes and unsafe paths', async (t) => {
  const input = await fixture(t);
  delete input.outputs['pdf.js'];
  await input.save();
  await assert.rejects(createBundleReport(input), /Missing output|PDF entry/);
  input.outputs['pdf.js'] = {
    bytes: 13,
    entryPoint: 'libs/reader/pdf/src/index.ts',
    imports: [],
  };
  input.outputs['main.js'].bytes++;
  await input.save();
  await assert.rejects(createBundleReport(input), /size mismatch/);
  input.outputs['main.js'].bytes--;
  input.outputs['../outside.js'] = { bytes: 1, imports: [] };
  await input.save();
  await assert.rejects(createBundleReport(input), /Unsafe output/);
  delete input.outputs['../outside.js'];
  await input.save();
  await rm(join(input.rootDir, 'assets/pdfjs/pdf.worker.min.mjs'));
  await assert.rejects(createBundleReport(input));
});

test('rejects incomplete source identity and missing initial entries', async (t) => {
  const input = await fixture(t);
  await assert.rejects(
    createBundleReport({ ...input, commit: 'HEAD' }),
    /Exact commit/,
  );
  await assert.rejects(
    createBundleReport({ ...input, sourceDirty: 'false' }),
    /source cleanliness/,
  );
  assert.equal((await createBundleReport(input)).sourceDirty, true);
  await writeFile(join(input.rootDir, 'index.html'), '<title>No entry</title>');
  await assert.rejects(createBundleReport(input), /initial entry/);
});

test('rejects external code dependencies and symlinked artifacts outside the build', async (t) => {
  const input = await fixture(t);
  input.outputs['main.js'].imports.push({
    path: 'https://external.test/code.js',
    kind: 'import-statement',
    external: true,
  });
  await input.save();
  await assert.rejects(createBundleReport(input), /External dependency/);
  input.outputs['main.js'].imports.pop();
  await input.save();
  const outside = join(dirname(input.rootDir), 'outside.js');
  await writeFile(outside, 'x'.repeat(10));
  await rm(join(input.rootDir, 'main.js'));
  await symlink(outside, join(input.rootDir, 'main.js'));
  await assert.rejects(
    createBundleReport(input),
    /Unsafe output outside build/,
  );
});
