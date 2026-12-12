// Supplemental Node-only archive-library observation, never a browser memory gate.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { arch, platform, release } from 'node:os';
import { resolve, dirname } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const modulePath = resolve(
  process.argv[2] ?? 'node_modules/@zip.js/zip.js/index.js',
);
const zip = await import(pathToFileURL(modulePath).href);
const packageMetadata = JSON.parse(
  await readFile(resolve(dirname(modulePath), 'package.json'), 'utf8'),
);
if (typeof globalThis.gc !== 'function')
  throw new Error('Run with node --expose-gc');
const inputBytes = 64 * 1024 * 1024;
const block = new Uint8Array(1024 * 1024);
for (let index = 0; index < block.length; index++) block[index] = index % 251;
const input = new Blob(Array.from({ length: 64 }, () => block));
const inputHash = createHash('sha256');
for (let index = 0; index < 64; index++) inputHash.update(block);
globalThis.gc();
const baseline = process.memoryUsage();
const peak = { ...baseline };
let writeCount = 0;
let totalOutputBytes = 0;
let maxChunkBytes = 0;
let closed = false;
const observe = () => {
  const memory = process.memoryUsage();
  for (const key of Object.keys(peak))
    peak[key] = Math.max(peak[key], memory[key]);
};
const output = new WritableStream({
  write(chunk) {
    writeCount++;
    totalOutputBytes += chunk.byteLength;
    maxChunkBytes = Math.max(maxChunkBytes, chunk.byteLength);
    observe();
  },
  close() {
    closed = true;
  },
});
const writer = new zip.ZipWriter(output, {
  keepOrder: true,
  preventClose: true,
  useWebWorkers: true,
});
try {
  await writer.add(
    'manifest.json',
    new zip.TextReader('{"application":"omnia-reader","diagnostic":true}'),
    { level: 6 },
  );
  await writer.add('books/reference.bin', new zip.BlobReader(input), {
    level: 0,
  });
  await writer.close(undefined, { preventClose: true });
  const destination = output.getWriter();
  try {
    await destination.close();
  } finally {
    destination.releaseLock();
  }
} finally {
  await writer.close(undefined, { preventClose: true }).catch(() => undefined);
  await zip.terminateWorkers();
}
assert.equal(closed, true);
assert.ok(writeCount > 2);
assert.ok(totalOutputBytes > inputBytes);
assert.ok(
  maxChunkBytes <= 1024 * 1024,
  'Publication chunks must stay at most 1 MiB',
);
globalThis.gc();
const afterGc = process.memoryUsage();
console.log(
  JSON.stringify(
    {
      schemaVersion: 1,
      recordedAt: new Date().toISOString(),
      scriptSha256: createHash('sha256')
        .update(await readFile(fileURLToPath(import.meta.url)))
        .digest('hex'),
      kind: 'supplemental-node-archive-stream-profile',
      primaryPerformanceAcceptance: false,
      version: packageMetadata.version,
      moduleSha256: createHash('sha256')
        .update(await readFile(modulePath))
        .digest('hex'),
      runtime: {
        node: process.version,
        platform: platform(),
        arch: arch(),
        release: release(),
        workerApiAvailable: typeof globalThis.Worker === 'function',
      },
      input: {
        bytes: inputBytes,
        sha256: inputHash.digest('hex'),
        preallocatedBeforeBaseline: true,
      },
      options: {
        publicationLevel: 0,
        manifestLevel: 6,
        useWebWorkers: true,
        preventClose: true,
      },
      output: {
        writeCount,
        totalOutputBytes,
        maxChunkBytes,
        closed,
        retainedOutputChunks: 0,
      },
      memory: {
        baseline,
        peakObservedAtWrites: peak,
        afterGc,
        peakDelta: Object.fromEntries(
          Object.keys(peak).map((key) => [key, peak[key] - baseline[key]]),
        ),
        afterGcDelta: Object.fromEntries(
          Object.keys(peak).map((key) => [key, afterGc[key] - baseline[key]]),
        ),
      },
      scope:
        'One process/run. Node main-thread fallback, no browser/worker/CSP/OPFS/native memory claim. Output chunks discarded, source Blob allocated before baseline. Memory sampled only at writes; transient peaks between writes can be missed. Source Blob remains live at final GC. No comparative speed or universal bounded-memory claim.',
    },
    null,
    2,
  ),
);
