# Full-library search and reading-status benchmark

Issue [#26](https://github.com/Omnia-Reader/Omnia-Reader/issues/26). Measured the
production web build of `bdc74f1dd480f26fca23e20d6227080c77088027` on Linux x86_64
(kernel `7.0.0-48-generic`), Node 26.15.0, Playwright 1.66.0 and headless Chromium
160.0.8195.19 at 1280 × 720. The frozen workload contained 1,000 logical books,
2,000 exact editions, and 500 logical history entries. Its digest was
`sha256:3b96ae12de176f7a74f055564362589ba05bfe4ebcfe4d42b58dded772577ee3`.

| Action                                 | Cards before → after | Samples |     Median |        p95 |    Maximum |
| -------------------------------------- | -------------------: | ------: | ---------: | ---------: | ---------: |
| Search for Omnia Performance Book 0000 |            1,000 → 1 |      30 |    81.7 ms |   161.0 ms |   173.0 ms |
| Clear search                           |            1 → 1,000 |      30 | 1,222.1 ms | 2,378.3 ms | 2,471.3 ms |
| Select Finished                        |            1,000 → 0 |      30 |    79.6 ms |   146.8 ms |   166.8 ms |
| Clear reading-status filter            |            0 → 1,000 |      30 | 1,347.8 ms | 2,045.2 ms | 2,144.1 ms |

The fixture has no finished books. The timing starts at the input or change
event and ends when the live result count matches the target. Each sample
also checks the rendered card count. Dataset setup and ten warm-up cycles are
excluded. Median and nearest-rank p95 use the repository's existing statistics
helper. Rebuilding the full list takes appreciably longer than narrowing it.
This run used a shared local host and provides a diagnostic baseline. The
controlled primary profile and other browser/device timings remain unmeasured.

```sh
npx nx build omnia-reader --configuration production --outputPath=dist/apps/omnia-library-zero-results --skip-nx-cache --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-library-zero-results/browser 4405
```

```sh
BASE_URL=http://localhost:4405 PERFORMANCE_LIBRARY_SEARCH_FILTER=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project=chromium --workers=1 --retries=0 --trace=off --output=dist/full-library-search-filter-026-measured performance-management.spec.ts -g 'benchmarks search and reading-status filtering'
```

The final run finished in 2.6 minutes. Playwright retained
`library-search-filter-samples.json` in the output directory and attached it to
the test. Its SHA-256 is
`6118a81ed58bab2f9c7c102fc0037b2728102c211b708fec49dd115d33e22a3e`.
The SHA-256 of the sorted browser output file digest listing is
`04de2a3d709f2b47d4e3d68a9c985ba7e1498d92a23bca172667356d6e6d5ed3`.
The first attempt timed out at five minutes with snapshot tracing on. It
retained a failure trace and produced no final sample artifact. Tracing was
turned off and the test deadline was extended for the completed measurement.
