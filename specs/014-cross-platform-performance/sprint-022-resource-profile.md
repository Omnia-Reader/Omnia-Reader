# Repeated reader resource profile — sprint T089

Refs #89. Implementation and method:
[Reader resource profiles](../../docs/reader-resource-profiles.md).

## Regression discovered during profiling

The initial dirty-worktree probe used production artifact manifest
`d819e39c5422e7ac7033149e0c7a26aee5af7482e879e07cd86f6bd075fdca66`
(built from `9ddd9f752bb5cfa7461c2ba1844763f1e7cc7ba2`). Both formats
completed all twelve cycles; PDF passed, while EPUB failed the zero-error check
with five `Cannot read properties of undefined (reading 'content')` console
errors. The installed `@likecoin/epub-ts` 0.6.9 runtime's Section.load resumes
an asynchronous request and accesses content hooks after Book.destroy clears
them. Location generation was still running when the visible reader closed.

The engine now drains its started generation before destroying the book, and
checks for an aborted/stale mount before starting generation. Teardown also
continues if generation's final location refresh rejects; mounting retains its
original error. Deferred-generator regressions cover successful and rejecting
refreshes. Removing the drain produced **1 failed / 25 passed**; restoring it
passed, and the expanded rejection case passed **27 tests**.

A first fixed-build dirty-worktree probe passed both formats, **24 total cycles,
zero console/page errors**, in 16.3 seconds. Its immediate snapshots showed
transient EPUB teardown work, so the final profiler also captures a separately
labelled fixed two-second observation interval. This is diagnostic sampling,
not a claim that arbitrary asynchronous work has quiesced.

Local logs: `/tmp/omnia-resource-probe.log`,
`/tmp/omnia-resource-epub-red.log`, `/tmp/omnia-resource-final-checks.log`,
`/tmp/omnia-resource-fixed.log`. Initial partial and fixed reports remain under
`dist/reader-resource-probe/` and `dist/reader-resource-fixed/` respectively.
These exploratory results are not clean-candidate acceptance.

## Final evidence

The production build and both real Chromium profiles passed at clean commit
`d11b397da33614369e9b0663e22f272374c53704`; the source commit and clean state
matched at both start and end. The browser reported Chrome 160.0.8195.19,
Playwright 1.66.0 and Node 26.15.0 on Linux x64 7.0.0-48-generic. Production
manifest SHA-256:
`e0f44f763bf97c7e4cc41146ee347895bc53da8cc8b2edd0253a79fde09de1c5`.
The build passed in 12.6 seconds with the existing soft initial-size warning.
The profiles passed **2 cases in 1.1 minutes, zero retries**, with **24 cycles,
74 total snapshots, zero console/page/test errors** and unchanged exact stored
publication bytes. The deterministic corpus identities are in each report.

| Delayed closed observation               |           EPUB |                           PDF |
| ---------------------------------------- | -------------: | ----------------------------: |
| Documents                                |              1 |                             1 |
| DOM nodes                                |            322 |                           471 |
| JS event listeners                       |             59 |                            60 |
| Attached reader frames/canvases          |          0 / 0 |                         0 / 0 |
| Dedicated workers                        |              0 |                             0 |
| Top-document active object URLs          |              0 | 2 image/webp, 2088 bytes each |
| Final JS heap delta from warmed baseline | +1428564 bytes |                +1692404 bytes |

All ten measured delayed closes per format had **zero** document/node/listener,
frame/canvas, worker and URL-count deltas from the second warmed close. The two
PDF image URLs stayed constant while create/revoke counts advanced together.
Heap grew during this bounded run; no root cause or long-duration plateau is
established. Immediate snapshots retain transient teardown activity separately.
These observations do not prove absence of leaks, native/GPU resource release,
or cross-browser/native/device performance acceptance. Host resources and other
concurrent activity were uncontrolled; primaryPerformanceAcceptance stays false.

Raw reports, copied byte-for-byte without normalization:

- [EPUB](sprint-022-resource-profile-epub.json), SHA-256
  `081396a9ae98e94118448ab253359ea4a8031731eda0b83f6ea9891bb6542e9f`.
- [PDF](sprint-022-resource-profile-pdf.json), SHA-256
  `0b3c1d5959675043b8d43945239ef96b29f915603d1a1a923552bc984c8e3499`.

Exact build and profile recipe (an owned preview on port 4484 was closed by
an EXIT trap):

```sh
npx nx build omnia-reader --configuration production --outputPath=dist/apps/omnia-reader-resource-candidate --skip-nx-cache --outputStyle=static
BASE_URL=http://localhost:4484 READER_RESOURCE_PROFILE=1 PLAYWRIGHT_HTML_OPEN=never \
  READER_RESOURCE_ARTIFACT_ROOT=dist/apps/omnia-reader-resource-candidate/browser \
  PLAYWRIGHT_JSON_OUTPUT_NAME="$PWD/dist/reader-resource-candidate.json" \
  npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts \
  --project=chromium --workers=1 --retries=0 --reporter=line,json \
  --output="$PWD/dist/reader-resource-candidate" reader-resource-profile.spec.ts
```

Logs: `/tmp/omnia-resource-candidate-build.log`,
`/tmp/omnia-resource-candidate.log`. This command collected JSON, not traces
(the default trace is on-first-retry and retries were zero). The documented Nx
target additionally retains traces on failure. Final checks passed **27 EPUB
unit tests**, **224 application unit tests**, EPUB/E2E lint, application lint
with its existing single non-null assertion warning, and production build.
Review found no remaining actionable probe/teardown defect; evidence limits are
listed above. [Verify 49012194153](https://github.com/Omnia-Reader/Omnia-Reader/actions/runs/49012194153) passed and main advanced to d11b397. The separate Chromium legacy locator journey passed on retry. The local profile itself ran with retries disabled.
