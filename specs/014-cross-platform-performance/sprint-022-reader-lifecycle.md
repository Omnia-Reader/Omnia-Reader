# Supplemental reference reader timings

Refs #88.

The opt-in driver measures the repository's existing 80-chapter EPUB and
180-page PDF through six independent distributions: fresh-browser opens, warm
reopens, and both reader format-switch directions. Three warmups and thirty
measured samples are required per distribution. The benchmark copy of the EPUB
has fixed ZIP dates; both exact reference hashes and sizes are pinned before
import. Normal import and association prepare one logical book outside timing.

The page clock starts at the programmatic format action and ends after correct
visible content/format and two animation frames. Fresh-browser samples restart
the owned persistent profile and clear/disable HTTP cache; warm samples retain
the process and normal cache policy. Browser launch, library startup, import,
OS/disk-cache qualification and primary-profile acceptance are separate.
Source must remain at the same clean commit for full completion. Every owned
context closes normally, exact bytes are checked before/after, and raw or
partial samples, progress and diagnostics remain attached.

[Contributor recipe and measurement definitions](../../docs/reader-lifecycle-benchmarks.md).
The v1/v2 profile identities, datasets, thresholds and qualification gates are
unchanged. A direct contract test proves the old primary evaluator rejects the
new supplemental report format.

## Driver validation before the full run

- The first helper run failed before implementation.
- Six new helper cases plus ten existing evidence-core cases pass (16 total).
  They cover normalized timestamps/content, separate raw statistics, smoke vs
  full counts, dirty/changed source, corpus drift, partial/error rejection and
  incompatibility with primary performance evidence.
- The original pure distribution function was moved unchanged to
  `performance-statistics.mjs` and re-exported from its old public module.
  Importing the CLI module through Playwright's CommonJS transform had failed
  at its `import.meta` guard; pure sharing avoids that integration failure and
  preserves the existing evaluator/CLI tests.
- A first runtime smoke collected all samples, then failed on the harness's
  final browser Back: format switches add history entries. The corrected
  harness uses the existing Library link. Both failures are retained in
  `/tmp/omnia-reader-benchmark-module-failure.log` and
  `/tmp/omnia-reader-benchmark-navigation-failure.log`, with corresponding
  `dist/reader-benchmark-*-failure.json` native reports.
- Corrected smokes passed all six three-sample distributions and twelve owned
  browser processes with zero console/page/test/cleanup errors and zero retries.
  Latest log: `/tmp/omnia-reader-benchmark-smoke-final.log`. A smoke report is
  explicitly not a completed full benchmark.
- E2E lint passed cleanly. The immutable production runtime is the committed
  `d6ba563` application build, whose manifest must match the served preview.

```bash
node --test apps/omnia-reader-e2e/performance/reader-lifecycle-benchmark.spec.mjs \
  apps/omnia-reader-e2e/performance/performance-evidence.spec.mjs
npx nx lint omnia-reader-e2e --skip-nx-cache --outputStyle=static
```

## Pending full benchmark

Commit the driver, build its production candidate without changing live output,
and run all six thirty-sample distributions at the same clean HEAD. Retain the
exact raw report and observed outcomes before completing #88. Results remain
supplemental Linux Chromium reference-fixture observations, not qualified
runtime performance or broader publication/device acceptance.
