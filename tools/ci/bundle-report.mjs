import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, realpath, writeFile } from 'node:fs/promises';
import { dirname, join, posix, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
const codeFile = (file) => /\.(?:m?js|css)$/.test(file);
const sorted = (values) => [...values].sort();
const staticImports = new Set([
  'import-statement',
  'require-call',
  'import-rule',
]);

function safeFile(file) {
  if (
    typeof file !== 'string' ||
    !/^[\w./-]+$/.test(file) ||
    file.startsWith('/') ||
    file.split('/').includes('..') ||
    posix.normalize(file) !== file
  )
    throw new Error(`Unsafe output path: ${file}`);
  return file;
}

function initialEntries(html) {
  const entries = new Set();
  for (const [tag] of html.matchAll(/<(?:script|link)\b[^>]*>/gi)) {
    const attribute = (name) =>
      new RegExp(`\\b${name}\\s*=\\s*["']([^"']+)["']`, 'i').exec(tag)?.[1];
    const file = /^<script\b/i.test(tag)
      ? attribute('src')
      : /^(?:stylesheet|modulepreload)$/i.test(attribute('rel') ?? '')
        ? attribute('href')
        : undefined;
    if (file) entries.add(safeFile(file.replace(/^\//, '')));
  }
  if (!entries.size) throw new Error('Missing initial entry in generated HTML');
  return entries;
}

export async function createBundleReport({
  rootDir,
  statsPath,
  commit,
  lockfilePath,
  sourceDirty = true,
}) {
  if (!/^[a-f0-9]{40}$/.test(commit)) throw new Error('Exact commit required');
  if (typeof sourceDirty !== 'boolean')
    throw new Error('Invalid source cleanliness');
  const root = await realpath(rootDir);
  const readOutput = async (file) => {
    safeFile(file);
    const path = await realpath(join(root, file));
    if (!path.startsWith(root + sep))
      throw new Error(`Unsafe output outside build: ${file}`);
    return readFile(path);
  };
  const statsBytes = await readFile(statsPath);
  const stats = JSON.parse(statsBytes.toString('utf8'));
  if (!stats.outputs || typeof stats.outputs !== 'object')
    throw new Error('Missing builder outputs');
  const rows = new Map();
  const embeddedComponentStyles = [];
  for (const [file, output] of Object.entries(stats.outputs)) {
    safeFile(file);
    if (output['ng-component'] === true) {
      if (
        !file.endsWith('.css') ||
        !Number.isSafeInteger(output.bytes) ||
        output.bytes < 0
      )
        throw new Error('Invalid embedded component style metadata');
      embeddedComponentStyles.push({
        file,
        bytes: output.bytes,
        inputs: sorted(Object.keys(output.inputs ?? {})),
      });
      continue;
    }
    const bytes = await readOutput(file);
    if (!Number.isSafeInteger(output.bytes) || bytes.length !== output.bytes)
      throw new Error(`Artifact size mismatch: ${file}`);
    rows.set(file, {
      file,
      bytes: bytes.length,
      sha256: digest(bytes),
      entryPoint: output.entryPoint ?? null,
      roles: new Set(),
    });
  }
  const indexBytes = await readOutput('index.html');
  const initialRoots = initialEntries(indexBytes.toString('utf8'));
  let initial = new Set();
  const closure = (roots, allowDynamic) => {
    const visited = new Set();
    const visit = (file) => {
      if (visited.has(file)) return;
      const output = stats.outputs[file];
      if (!output)
        throw new Error(`Missing output in dependency graph: ${file}`);
      if (output['ng-component'] === true || !codeFile(file)) return;
      visited.add(file);
      for (const dependency of output.imports ?? []) {
        const follow =
          staticImports.has(dependency.kind) ||
          (allowDynamic &&
            !initial.has(file) &&
            dependency.kind === 'dynamic-import');
        if (follow && dependency.external)
          throw new Error(
            `External dependency has no artifact size: ${dependency.path}`,
          );
        if (follow) visit(dependency.path);
      }
      if (output.cssBundle) visit(output.cssBundle);
    };
    for (const rootFile of roots) visit(rootFile);
    return visited;
  };
  const sum = (files) =>
    [...files].reduce((total, file) => total + rows.get(file).bytes, 0);
  const mark = (files, role) => {
    for (const file of files) rows.get(file).roles.add(role);
  };
  initial = closure(initialRoots, false);
  if (![...initial].some((file) => /\.m?js$/.test(file)))
    throw new Error('Missing initial entry JavaScript');
  mark(initial, 'initial');
  const engines = {};
  for (const engine of ['epub', 'pdf']) {
    const entries = [...rows.values()].filter(
      ({ entryPoint }) => entryPoint === `libs/reader/${engine}/src/index.ts`,
    );
    if (entries.length !== 1)
      throw new Error(`Missing or ambiguous ${engine.toUpperCase()} entry`);
    const entry = entries[0].file;
    const files = closure([entry], true);
    const additional = new Set([...files].filter((file) => !initial.has(file)));
    mark(files, engine);
    engines[engine] = {
      entry,
      bytesIncludingInitialDependencies: sum(files),
      additionalBytes: sum(additional),
      additionalFiles: sorted(additional),
      initialDependencies: sorted(
        [...files].filter((file) => initial.has(file)),
      ),
    };
  }
  const workers = [];
  for (const row of rows.values()) {
    if (!/\.worker\.[cm]?[jt]s$/.test(row.entryPoint ?? '')) continue;
    const files = closure([row.file], false);
    mark(files, 'worker');
    workers.push({
      file: row.file,
      bytes: row.bytes,
      sha256: row.sha256,
      kind: 'bundled',
      entryPoint: row.entryPoint,
      staticFiles: sorted(files),
    });
  }
  if (
    !workers.some(({ entryPoint }) =>
      entryPoint.endsWith('/publication-hash.worker.ts'),
    )
  )
    throw new Error('Missing publication hash worker');
  for (const file of [
    'assets/pdfjs/pdf.worker.min.mjs',
    'ngsw-worker.js',
    'safety-worker.js',
    'worker-basic.min.js',
  ]) {
    let bytes;
    try {
      bytes = await readOutput(file);
    } catch (error) {
      if (
        error.code === 'ENOENT' &&
        ['safety-worker.js', 'worker-basic.min.js'].includes(file)
      )
        continue;
      throw error;
    }
    const row = rows.get(file) ?? {
      file,
      bytes: bytes.length,
      sha256: digest(bytes),
      entryPoint: null,
      roles: new Set(),
    };
    row.roles.add('worker');
    rows.set(file, row);
    workers.push({
      file,
      bytes: row.bytes,
      sha256: row.sha256,
      kind: 'copied',
      staticFiles: [file],
    });
  }
  return {
    schemaVersion: 1,
    purpose: 'production-build-size-comparison',
    unit: 'uncompressed-bytes',
    commit,
    sourceDirty,
    lockfileSha256: digest(await readFile(lockfilePath)),
    statsSha256: digest(statsBytes),
    indexSha256: digest(indexBytes),
    embeddedComponentStyles: embeddedComponentStyles.sort((a, b) =>
      a.file.localeCompare(b.file),
    ),
    initial: { bytes: sum(initial), files: sorted(initial) },
    engines,
    workers: workers.sort((a, b) => a.file.localeCompare(b.file)),
    outputs: [...rows.values()]
      .sort((a, b) => a.file.localeCompare(b.file))
      .map((row) => ({ ...row, roles: sorted(row.roles) })),
  };
}

export function bundleMarkdown(report) {
  return [
    '# Production bundle sizes',
    '',
    `Commit: \`${report.commit}\`. Source tree: ${report.sourceDirty ? 'dirty (base commit only)' : 'clean'}. Raw uncompressed bytes; build-size observations, not runtime performance acceptance.`,
    '',
    '| Category | Bytes |',
    '| --- | ---: |',
    `| Initial JS/CSS | ${report.initial.bytes} |`,
    ...Object.entries(report.engines).map(
      ([engine, value]) =>
        `| ${engine.toUpperCase()} additional JS/CSS | ${value.additionalBytes} |`,
    ),
    '',
    'Engine totals exclude already-initial dependencies. Categories can share chunks; do not sum them as disjoint payloads.',
    '',
    '| Worker | Bytes |',
    '| --- | ---: |',
    ...report.workers.map(({ file, bytes }) => `| ${file} | ${bytes} |`),
    '',
    '| Output | Bytes | Roles |',
    '| --- | ---: | --- |',
    ...report.outputs.map(
      ({ file, bytes, roles }) =>
        `| ${file} | ${bytes} | ${roles.join(', ')} |`,
    ),
    '',
    'JSON retains complete SHA-256, entry-point, lockfile and build-metadata identities. Initial excludes font/media URL assets; worker assets are reported separately. Embedded component CSS metadata is separate because its bytes are already in JavaScript. Existing Angular budgets remain authoritative.',
    '',
  ].join('\n');
}

async function main() {
  const [rootDir, statsPath, commit, lockfilePath, outputDir, ...flags] =
    process.argv.slice(2);
  if (flags.some((flag) => flag !== '--require-clean'))
    throw new Error('Unknown option');
  const gitOptions = {
    cwd: dirname(resolve(lockfilePath)),
    encoding: 'utf8',
    timeout: 5000,
  };
  const head = execFileSync('git', ['rev-parse', 'HEAD'], gitOptions).trim();
  if (head !== commit)
    throw new Error('Requested commit does not match the checked-out HEAD');
  const sourceDirty =
    execFileSync(
      'git',
      ['status', '--porcelain=v1', '--untracked-files=normal'],
      gitOptions,
    ).trim().length > 0;
  if (sourceDirty && flags.includes('--require-clean'))
    throw new Error('A clean source checkout is required');
  const report = await createBundleReport({
    rootDir,
    statsPath,
    commit,
    lockfilePath,
    sourceDirty,
  });
  await mkdir(outputDir, { recursive: true });
  await writeFile(
    join(outputDir, 'bundle-sizes.json'),
    JSON.stringify(report, null, 2) + '\n',
  );
  const markdown = bundleMarkdown(report);
  await writeFile(join(outputDir, 'bundle-sizes.md'), markdown);
  console.log(markdown);
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
)
  await main();
