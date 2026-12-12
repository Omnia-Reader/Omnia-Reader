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

## Full committed-candidate benchmark

The full run passed at clean, unchanged commit
`9ddd9f752bb5cfa7461c2ba1844763f1e7cc7ba2` (`Refs #88`): 180 measured samples,
18 discarded warmups, 70 browser processes, zero console/page/test/cleanup
errors and zero retries. The one Playwright case completed in 3.2 minutes.
The report has both collection/benchmark completion flags true while keeping
`primaryPerformanceAcceptance: false`.

[Retained raw report](sprint-022-reader-lifecycle-results.json). Its numeric and
identity values are unchanged from the attached output; the tracked text adds
only a final newline. The original attachment SHA-256 is
`8af9822c163c022765ddfe2218e8f9c80cc04afdfe0eb2d52f7f625b80f8af83`.
Native JSON: `dist/reader-benchmark-full.json`; log:
`/tmp/omnia-reader-benchmark-full.log`; the output directory also retains both
exact reference files, per-phase progress and the original JSON attachment.

| Distribution     | Measured / warmups | p50 ms | p95 ms | Max ms |
| ---------------- | ------------------ | -----: | -----: | -----: |
| Cold EPUB open   | 30 / 3             | 1185.1 | 1252.5 | 1263.3 |
| Cold PDF open    | 30 / 3             |  440.4 |  852.4 |  869.8 |
| Warm EPUB reopen | 30 / 3             | 1063.1 | 1091.6 | 1096.9 |
| Warm PDF reopen  | 30 / 3             |  256.4 |  348.6 |  379.7 |
| EPUB to PDF      | 30 / 3             |  238.7 |  297.5 |  312.6 |
| PDF to EPUB      | 30 / 3             | 1069.5 | 1137.3 | 1154.0 |

Linux x86_64 `7.0.0-48-generic`, Intel i7-10610U, eight logical CPUs, host RAM
32,359,321,600 bytes; CPU/memory constraints and power mode uncontrolled.
Node 26.15.0, Playwright 1.66.0, headless Chromium 160.0.8195.19,
1366×768 viewport and device scale factor 1. These are supplemental observations
on these two generated fixtures, not a qualified performance-profile pass or
an improvement claim.

A fresh production build of the exact committed candidate was created at
`dist/apps/omnia-reader-benchmark-candidate/browser` before starting the owned
preview on port 4482. Manifest SHA-256:
`d819e39c5422e7ac7033149e0c7a26aee5af7482e879e07cd86f6bd075fdca66`.
The served manifest matched, source was clean at start and end, and the preview
closed after the run. Build log: `/tmp/omnia-reader-benchmark-candidate-build.log`.

```bash
npx nx build omnia-reader --configuration production \
  --outputPath=dist/apps/omnia-reader-benchmark-candidate --skip-nx-cache --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-reader-benchmark-candidate/browser 4482
```

With that immutable preview running, the exact sampling command was:

```bash
BASE_URL=http://localhost:4482 READER_LIFECYCLE_BENCHMARK=1 \
  READER_BENCHMARK_SMOKE=0 PLAYWRIGHT_HTML_OPEN=never \
  READER_BENCHMARK_ARTIFACT_ROOT=dist/apps/omnia-reader-benchmark-candidate/browser \
  PLAYWRIGHT_JSON_OUTPUT_NAME="$PWD/dist/reader-benchmark-full.json" \
  npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts \
  --project=chromium --workers=1 --retries=0 --reporter=line,json \
  --output=dist/reader-benchmark-full reader-lifecycle-benchmark.spec.ts
```

The local browser cache was `/tmp/omnia-playwright-166`, with Node from the
repository pin and daemon/plugin isolation/TUI disabled. No primary profiles,
thresholds, provider qualifications, device gates or promotion decisions changed.
Hosted validation and main publication of the final evidence commit remain
pending before #88 closes.
