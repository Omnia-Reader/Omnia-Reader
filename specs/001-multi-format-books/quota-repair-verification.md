# Exact-file repair after a constrained browser restart

Sprint issue [#40](https://github.com/Omnia-Reader/Omnia-Reader/issues/40).
The baseline application from `0d83ab0` (unchanged in `26fbdb6`) repaired
the file and classified the second copy as a duplicate. The stored bytes,
membership, and progress matched the baseline. The UI kept its cached
“Unavailable: missing” badge and could not open the repaired PDF.

On the production build from the commit containing this record, the same
profile cold-started offline. Chromium reported 7,121,736 bytes of origin
usage and an active quota of 8,170,312 bytes, leaving 1 MiB of headroom under
the [Chromium origin quota override](https://chromedevtools.github.io/devtools-protocol/tot/Storage/#method-overrideQuotaForOrigin).
The test saw one repaired copy and one duplicate, the same library membership
and progress, and matching byte length and SHA-256. The repaired card showed
Resume PDF and opened page 2. This exercise used a reduced quota with room
for the repair. Quota exhaustion, other browser engines, and a physically
constrained device were not exercised.

The full Chromium offline suite passed all eight cases with zero retries on
Linux x86_64 using Node 26.15.0 and the locked Playwright 1.66 Chromium.
The preview `browser/ngsw.json` SHA-256 was
`13b7487fbfbf91fadeee27db2d9219e3fe8a0fa43a3a9edec96ddb7bd1f8db78`.
All 223 application unit tests and both lint targets passed. The existing
settings lint warning and 631.10 kB initial bundle warning remained.

```bash
NX_DAEMON=false NX_ISOLATE_PLUGINS=false NX_TUI=false npx nx run-many -t test,lint -p omnia-reader,omnia-reader-e2e --parallel=2 --outputStyle=static
npx nx build omnia-reader --configuration production --outputPath=dist/apps/omnia-quota-repair --skip-nx-cache --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-quota-repair/browser 4422
```

With the preview running:

```bash
BASE_URL=http://localhost:4422 PWA_E2E=1 PLAYWRIGHT_JSON_OUTPUT_FILE=dist/quota-repair-green-results.json npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project=chromium --workers=1 --retries=0 --trace=retain-on-failure --reporter=line,json offline.spec.ts
```
