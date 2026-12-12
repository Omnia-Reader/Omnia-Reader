import {
  EvidenceValidationError,
  assertTimingArray,
  assertFiniteNumber,
} from './performance-contract.mjs';

export function distributionStatistics(samplesInput, targetMs) {
  const samples = [...assertTimingArray(samplesInput, 'samplesMs')].sort(
    (left, right) => left - right,
  );
  if (samples.length === 0) {
    throw new EvidenceValidationError(
      'must contain at least one sample',
      'samplesMs',
    );
  }
  assertFiniteNumber(targetMs, 0, 86_400_000, 'targetMs');
  const middle = Math.floor(samples.length / 2);
  const p50Ms =
    samples.length % 2 === 0
      ? (samples[middle - 1] + samples[middle]) / 2
      : samples[middle];
  const p95Ms = samples[Math.ceil(samples.length * 0.95) - 1];
  const withinTarget = samples.filter((sample) => sample <= targetMs).length;
  return {
    count: samples.length,
    p50Ms,
    p95Ms,
    maxMs: samples[samples.length - 1],
    withinTargetRatio: withinTarget / samples.length,
  };
}
