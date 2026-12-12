/* eslint-disable playwright/expect-expect */
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import JSZip from 'jszip';
import { evaluateRawResult } from './performance-evidence.mjs';
import { assertProfileSet } from './performance-contract.mjs';
import {
  READER_TIMING_DISTRIBUTIONS,
  READER_REFERENCE_CORPUS,
  buildReaderTimingReport,
  normalizeReferenceEpub,
} from './reader-lifecycle-benchmark.mjs';

const identity = {
  source: {
    commit: 'a'.repeat(40),
    dirty: false,
    nodeVersion: 'v26.15.0',
    commitAtEnd: 'a'.repeat(40),
    dirtyAtEnd: false,
  },
  runtime: {
    browserName: 'chromium',
    browserVersion: '160.0',
    playwrightVersion: '1.66.0',
  },
  artifact: { manifestSha256: 'b'.repeat(64) },
  host: { platform: 'linux', arch: 'x64', viewport: '1366x768' },
  corpus: [
    { format: 'epub', ...READER_REFERENCE_CORPUS.epub },
    { format: 'pdf', ...READER_REFERENCE_CORPUS.pdf },
  ],
};
const samples = (count) =>
  Object.fromEntries(
    READER_TIMING_DISTRIBUTIONS.map((id) => [
      id,
      Array.from({ length: count }, (_, index) => index + 1),
    ]),
  );
const warmups = (count) =>
  Object.fromEntries(READER_TIMING_DISTRIBUTIONS.map((id) => [id, count]));

test('normalizes only trusted reference ZIP timestamps and preserves entry contents', async () => {
  const first = new JSZip().file('reference.txt', 'reference content', {
    date: new Date('2024-01-01T00:00:00Z'),
  });
  const second = new JSZip().file('reference.txt', 'reference content', {
    date: new Date('2027-01-01T00:00:00Z'),
  });
  const a = await normalizeReferenceEpub(
    await first.generateAsync({ type: 'nodebuffer' }),
  );
  const b = await normalizeReferenceEpub(
    await second.generateAsync({ type: 'nodebuffer' }),
  );
  assert.deepEqual(a, b);
  assert.equal(
    await (await JSZip.loadAsync(a)).file('reference.txt').async('string'),
    'reference content',
  );
});

test('retains all six raw distributions with existing p50/p95 math and no acceptance threshold', () => {
  const report = buildReaderTimingReport({
    mode: 'measurement',
    identity,
    samples: samples(30),
    discardedWarmups: warmups(3),
    errors: [],
  });
  assert.equal(report.collectionComplete, true);
  assert.equal(report.benchmarkComplete, true);
  assert.equal(report.primaryPerformanceAcceptance, false);
  assert.deepEqual(report.distributions['cold-open-epub'].statistics, {
    count: 30,
    p50Ms: 15.5,
    p95Ms: 29,
    maxMs: 30,
  });
  assert.deepEqual(
    report.distributions['cold-open-epub'].samplesMs,
    samples(30)['cold-open-epub'],
  );
});

test('a completed smoke cannot be mistaken for a full benchmark', () => {
  const report = buildReaderTimingReport({
    mode: 'smoke',
    identity,
    samples: samples(3),
    discardedWarmups: warmups(1),
    errors: [],
  });
  assert.equal(report.collectionComplete, true);
  assert.equal(report.benchmarkComplete, false);
});

test('supplemental observations are rejected by the frozen primary evidence evaluator', async () => {
  const profileSet = assertProfileSet(
    JSON.parse(
      await readFile(
        new URL(
          '../../../specs/001-multi-format-books/performance/profiles-v1.json',
          import.meta.url,
        ),
        'utf8',
      ),
    ),
  );
  const report = buildReaderTimingReport({
    mode: 'measurement',
    identity,
    samples: samples(30),
    discardedWarmups: warmups(3),
    errors: [],
  });
  assert.throws(() => evaluateRawResult(profileSet, report));
});

test('dirty or changed source and altered corpus cannot complete benchmark delivery', () => {
  const input = {
    mode: 'measurement',
    identity,
    samples: samples(30),
    discardedWarmups: warmups(3),
    errors: [],
  };
  const dirty = { ...identity, source: { ...identity.source, dirty: true } };
  assert.equal(
    buildReaderTimingReport({ ...input, identity: dirty }).benchmarkComplete,
    false,
  );
  const changed = {
    ...identity,
    source: { ...identity.source, commitAtEnd: 'e'.repeat(40) },
  };
  assert.equal(
    buildReaderTimingReport({ ...input, identity: changed }).benchmarkComplete,
    false,
  );
  const corpus = {
    ...identity,
    corpus: [{ ...identity.corpus[0], size: 1 }, identity.corpus[1]],
  };
  assert.equal(
    buildReaderTimingReport({ ...input, identity: corpus }).benchmarkComplete,
    false,
  );
});

test('partial counts, missing identity, or console errors prevent completion', () => {
  const input = {
    mode: 'measurement',
    identity,
    samples: samples(30),
    discardedWarmups: warmups(3),
    errors: [],
  };
  assert.equal(
    buildReaderTimingReport({ ...input, errors: ['Transport destroyed'] })
      .collectionComplete,
    false,
  );
  assert.equal(
    buildReaderTimingReport({ ...input, identity: {} }).collectionComplete,
    false,
  );
  const partial = samples(30);
  partial['switch-pdf-to-epub'] = [];
  const report = buildReaderTimingReport({ ...input, samples: partial });
  assert.equal(report.benchmarkComplete, false);
  assert.equal(report.distributions['switch-pdf-to-epub'].statistics, null);
  const invalid = samples(30);
  invalid['cold-open-pdf'][0] = NaN;
  assert.throws(() => buildReaderTimingReport({ ...input, samples: invalid }));
  assert.throws(() => buildReaderTimingReport({ ...input, mode: 'fast-pass' }));
  assert.throws(
    () => buildReaderTimingReport({ ...input, errors: '' }),
    /diagnostics/,
  );
});
