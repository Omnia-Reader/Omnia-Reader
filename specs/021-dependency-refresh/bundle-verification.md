# Initial bundle reduction verification

Issue [#19](https://github.com/Omnia-Reader/Omnia-Reader/issues/19). Baseline
`3be29af`. The implementation is `ab4f085ce733a00ae00e63dea828f229448a3c84`.
The integrated candidate is `5a573d59b73836bca58efc3be8da576526a9ff3c`.

With Node 26.15.0 and the locked dependencies, run the following at each
revision. The attribution is in `dist/apps/omnia-reader/browser-stats.json`.
Compare the initial entries reported by the build and the backup service's
`bytesInOutput` in the esbuild stats.

```sh
NX_DAEMON=false NX_ISOLATE_PLUGINS=false NX_TUI=false npx nx build omnia-reader --configuration production --statsJson=true --skip-nx-cache --outputStyle=static
```

| Measure                          |      Baseline | Bundle change |
| -------------------------------- | ------------: | ------------: |
| Initial raw payload              |     650.65 kB |     629.20 kB |
| Main chunk                       | 593,766 bytes | 572,313 bytes |
| Estimated initial transfer       |     154.27 kB |     150.15 kB |
| Backup service in initial output |  26,105 bytes |       0 bytes |

Main shrank by 21,453 bytes. The backup service contributes 25,108 bytes to
the lazy Settings chunk. The integrated build still reports 629.20 kB raw
and 150.06 kB estimated transfer. The 500 kB warning remains and the 1 MB
error budget passes. The export path changes where the backup service is
bundled. Its implementation, provider, archive format and restore code are
unchanged.

On the integrated candidate, `npx nx run-many -t test lint -p omnia-reader library-data-access omnia-reader-e2e --parallel=2 --skip-nx-cache --outputStyle=static`
passed with 209 app tests, 81 data-access tests and the configured lint targets.

Serve the production browser output with `node tools/serve-built-app.mjs dist/apps/omnia-reader/browser 4397`.
With `BASE_URL=http://localhost:4397 FIREFOX_E2E=1`, run the following with each
of `chromium`, `firefox` and `webkit` as the project.

```sh
npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project=chromium --workers=1 --retries=0 --trace=retain-on-failure --reporter=line reader-smoke.spec.ts backup-restore-rehearsal.spec.ts
```

Chromium and WebKit each passed three cases covering PDF and EPUB startup,
resume and clean-profile backup restore. On the first integrated Firefox run,
both reader journeys passed and the backup rehearsal failed before export
with an IndexedDB `UnknownError` when reading source binary evidence. An earlier
run on the isolated bundle change had a Firefox PDF startup timeout. Neither
failure has an established cause. A fresh zero-retry Firefox invocation on
the unchanged integrated candidate passed all three cases in 43.0 seconds.

With `PWA_E2E=1` and the same production preview, the Chromium Playwright command
above with `offline.spec.ts` in place of both files passed all seven tests with
zero retries. It covers offline cold starts and committed library mutations.

The [integrated Verify run](https://github.com/Omnia-Reader/Omnia-Reader/actions/runs/48899026468)
records separate hosted results. Packaged, physical device and live provider
acceptance belong to their own release gates.
