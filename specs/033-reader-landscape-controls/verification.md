# Narrow landscape reader controls verification

Sprint issue [#59](https://github.com/Omnia-Reader/Omnia-Reader/issues/59).
On the `9c99eec` production build, Chromium reported the bottom of the
page control at 352 px in a 320 px-tall viewport. Increasing the root font
to 24 px grew the toolbar above the reader by 32 px, while the reader
still subtracted a fixed 64 px.

With the shared toolbar height, all five configured browser profiles
passed both reader and library navigation files (13 cases per profile,
65 total, zero retries). The new case verifies the settings entry,
focus restoration, and both page actions at a 568 by 320 viewport,
24 px root text, and 200 percent PDF zoom. It uses Enter on the desktop
profiles and Playwright's browser touch events on the mobile profiles.
This covers PDF reading zoom and enlarged interface text in the browser.
Browser chrome zoom and physical touch hardware were outside this run.

Linux x86_64, Node 26.15.0, locked Playwright 1.66 browsers. All 224 app
unit tests and app/E2E lint passed, with one existing app lint warning.
The production preview's `ngsw.json` SHA-256 was
`bda26ba6fa0f1661c5bde09b38ec70d9db6be1bf7f646770f7cc031395026f6d`.

```bash
npx nx run-many -t test,lint -p omnia-reader,omnia-reader-e2e --parallel=2 --outputStyle=static
npx nx build omnia-reader --configuration production --outputPath=dist/apps/omnia-landscape-controls --skip-nx-cache --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-landscape-controls/browser 4454
```

With the preview running:

```bash
export BASE_URL=http://localhost:4454 FIREFOX_E2E=1 MOBILE_E2E=1
for browser in chromium firefox webkit mobile-chromium mobile-webkit; do
  npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$browser" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line reader-smoke.spec.ts library-navigation.spec.ts
done
```
