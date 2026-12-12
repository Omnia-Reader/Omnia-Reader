# Reference reader lifecycle timings

The opt-in benchmark records six independent distributions on the generated
80-chapter EPUB and 180-page PDF used by the existing reader performance tests.
It is supplemental diagnostic evidence. The frozen v1 management performance
profiles and the incomplete v2 qualification contract retain their own gates;
collecting this report cannot qualify a primary performance profile.

```bash
npx playwright install --with-deps chromium
npx nx run omnia-reader-e2e:reader-lifecycle-benchmark-smoke
npx nx run omnia-reader-e2e:reader-lifecycle-benchmark
```

The targets build production output first, use Chromium and one worker, retain
failure traces, and disable retries. The normal preview uses port 4200. If that
port is occupied, build into an isolated directory and serve it on a free
loopback port before running the focused test:

```bash
npx nx build omnia-reader --configuration production \
  --outputPath=dist/apps/reader-benchmark-candidate
node tools/serve-built-app.mjs dist/apps/reader-benchmark-candidate/browser 4481
```

In another terminal at the same clean commit:

```bash
BASE_URL=http://localhost:4481 READER_LIFECYCLE_BENCHMARK=1 \
  READER_BENCHMARK_ARTIFACT_ROOT=dist/apps/reader-benchmark-candidate/browser \
  PLAYWRIGHT_HTML_OPEN=never \
  npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts \
  --project=chromium --workers=1 --retries=0 --trace=retain-on-failure \
  --output=dist/reader-benchmark reader-lifecycle-benchmark.spec.ts
```

Stop the owned preview when finished. Do not rebuild its output while sampling.
The benchmark rejects a served manifest that differs from the selected build,
creates only test-owned persistent browser data beneath the test output,
blocks service workers, and closes each browser normally. It never uses an
existing personal browser profile or provider credentials.

## Measurement boundaries

Each distribution discards three warmups and retains thirty raw samples:

- **Cold EPUB/PDF open:** a new Chromium process, first reader open after the
  library is ready, with the HTTP cache cleared and disabled. Browser launch,
  import, association and library startup are outside the measured interval.
  OS and disk caches are uncontrolled.
- **Warm EPUB/PDF reopen:** the same process reopens the edition after returning
  through Library navigation; loaded code and normal cache policy remain.
- **EPUB-to-PDF / PDF-to-EPUB:** the existing reader format control switches the
  associated logical book in both directions after warmups.

The page clock starts immediately before a programmatic click on the visible,
enabled format button. It ends after the expected first-page text/canvas or
EPUB chapter heading is visible, the correct format is active, and two animation
frames have elapsed. Timings include the readiness-observation overhead and
are not isolated renderer CPU measurements. Percentiles use the existing
performance evidence math; distributions remain separate and no latency
acceptance threshold is introduced.

Smoke mode uses one warmup and three measured samples per distribution. Its
`benchmarkComplete` flag is always false, even if its functional collection
passes. Full completion additionally requires the pinned corpus, complete raw
counts, no console/page/test/cleanup errors, and the same clean Git HEAD at the
start and end. Source edits during a run invalidate benchmark delivery.

## Inputs and retained evidence

| Format | Reference input                              |  Bytes | SHA-256                                                            |
| ------ | -------------------------------------------- | -----: | ------------------------------------------------------------------ |
| EPUB   | 80 chapters × 48 paragraphs; fixed ZIP dates | 966021 | `08b72ee371e827ae68d7e1fe281ee8a492c377536fbd43087f9f8a4216e14285` |
| PDF    | 180 text pages                               |  53593 | `6d0cf3050b95a75bff722c6315a266704e5720d94869e724b632e2318aed7341` |

Only the benchmark copy of the EPUB is normalized. Existing publication fixture
builders and primary-profile datasets remain unchanged. A corpus hash/size
change requires explicit review rather than silently mixing new inputs into
an older comparison.

The test output retains both reference publications,
`reader-lifecycle-observations.json`, a native JSON attachment, and an updating
`reader-benchmark-progress.json`. The report records source and cleanliness,
actual browser/Playwright/Node versions, manifest hash, corpus identities,
viewport, host/constraint details, browser process identities, raw samples,
discarded warmups, p50/p95/max, and errors. Partial runs cannot be labelled
complete. Use the same artifact, fixture hashes and host conditions for a
comparison, and retain every first failure. CPU, memory and power are
uncontrolled in ordinary local runs; these observations do not replace the
qualified cross-platform performance contract.
