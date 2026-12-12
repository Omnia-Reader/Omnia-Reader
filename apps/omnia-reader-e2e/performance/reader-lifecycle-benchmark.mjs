import JSZip from 'jszip';
import { distributionStatistics } from './performance-statistics.mjs';

export const READER_TIMING_DISTRIBUTIONS = Object.freeze([
  'cold-open-epub',
  'cold-open-pdf',
  'warm-reopen-epub',
  'warm-reopen-pdf',
  'switch-epub-to-pdf',
  'switch-pdf-to-epub',
]);

export const READER_REFERENCE_CORPUS = Object.freeze({
  epub: Object.freeze({
    size: 966021,
    sha256: '08b72ee371e827ae68d7e1fe281ee8a492c377536fbd43087f9f8a4216e14285',
  }),
  pdf: Object.freeze({
    size: 53593,
    sha256: '6d0cf3050b95a75bff722c6315a266704e5720d94869e724b632e2318aed7341',
  }),
});

/** Only for generated benchmark fixtures; never a publication import parser. */
export async function normalizeReferenceEpub(bytes) {
  const zip = await JSZip.loadAsync(bytes);
  for (const name of Object.keys(zip.files)) {
    const entry = zip.files[name];
    const data = entry.dir ? '' : await entry.async('nodebuffer');
    zip.file(name, data, {
      date: new Date('2026-07-25T00:00:00Z'),
      dir: entry.dir,
      createFolders: false,
      compression: 'STORE',
    });
  }
  return zip.generateAsync({
    type: 'nodebuffer',
    compression: 'STORE',
    platform: 'DOS',
  });
}

export function readerTimingPlan(mode) {
  if (!['measurement', 'smoke'].includes(mode))
    throw new Error('Invalid reader benchmark mode');
  return {
    warmupsPerDistribution: mode === 'smoke' ? 1 : 3,
    samplesPerDistribution: mode === 'smoke' ? 3 : 30,
  };
}

function identityComplete(identity) {
  if (!identity || typeof identity !== 'object') return false;
  const text = (value) => typeof value === 'string' && value.length > 0;
  return (
    /^[a-f0-9]{40}$/.test(identity.source?.commit ?? '') &&
    typeof identity.source?.dirty === 'boolean' &&
    /^[a-f0-9]{40}$/.test(identity.source?.commitAtEnd ?? '') &&
    typeof identity.source?.dirtyAtEnd === 'boolean' &&
    text(identity.source?.nodeVersion) &&
    identity.runtime?.browserName === 'chromium' &&
    text(identity.runtime?.browserVersion) &&
    text(identity.runtime?.playwrightVersion) &&
    /^[a-f0-9]{64}$/.test(identity.artifact?.manifestSha256 ?? '') &&
    text(identity.host?.platform) &&
    text(identity.host?.arch) &&
    text(identity.host?.viewport) &&
    Array.isArray(identity.corpus) &&
    identity.corpus.length === 2 &&
    ['epub', 'pdf'].every((format) => {
      const entries = identity.corpus.filter(
        (entry) => entry.format === format,
      );
      return (
        entries.length === 1 &&
        entries[0].sha256 === READER_REFERENCE_CORPUS[format].sha256 &&
        entries[0].size === READER_REFERENCE_CORPUS[format].size
      );
    })
  );
}

export function buildReaderTimingReport({
  mode,
  identity,
  samples,
  discardedWarmups,
  errors,
}) {
  const plan = readerTimingPlan(mode);
  if (
    !Array.isArray(errors) ||
    errors.length > 100 ||
    errors.some((error) => typeof error !== 'string' || error.length > 2048)
  )
    throw new Error('Invalid benchmark diagnostics');
  if (
    Object.keys(samples).sort().join('|') !==
    [...READER_TIMING_DISTRIBUTIONS].sort().join('|')
  )
    throw new Error('The six independent reader distributions are required');
  const distributions = Object.fromEntries(
    READER_TIMING_DISTRIBUTIONS.map((id) => {
      const values = [...samples[id]];
      let statistics = null;
      if (values.length) {
        // Reuse the frozen statistics math; discard its threshold ratio entirely.
        const { count, p50Ms, p95Ms, maxMs } = distributionStatistics(
          values,
          0,
        );
        statistics = { count, p50Ms, p95Ms, maxMs };
      }
      const warmups = discardedWarmups[id];
      if (!Number.isSafeInteger(warmups) || warmups < 0)
        throw new Error('Invalid discarded warmup count');
      return [id, { samplesMs: values, statistics, discardedWarmups: warmups }];
    }),
  );
  const metadataComplete = identityComplete(identity);
  const collectionComplete =
    metadataComplete &&
    errors.length === 0 &&
    READER_TIMING_DISTRIBUTIONS.every(
      (id) =>
        distributions[id].samplesMs.length === plan.samplesPerDistribution &&
        distributions[id].discardedWarmups === plan.warmupsPerDistribution,
    );
  return {
    schemaVersion: 1,
    reportType: 'supplemental-reader-lifecycle-observations-v1',
    primaryPerformanceAcceptance: false,
    mode,
    plan,
    identity,
    metadataComplete,
    collectionComplete,
    benchmarkComplete:
      mode === 'measurement' &&
      collectionComplete &&
      !identity.source.dirty &&
      !identity.source.dirtyAtEnd &&
      identity.source.commit === identity.source.commitAtEnd,
    distributions,
    errors,
  };
}
