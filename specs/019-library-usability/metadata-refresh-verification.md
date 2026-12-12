# Explicit refresh of publication metadata

Issue [#35](https://github.com/Omnia-Reader/Omnia-Reader/issues/35). The
Chromium regression on `d6303a2ee9c4a2c75251cb7099931ffdc58ae984` found no
metadata refresh action for a readable PDF with fallback metadata. The test
fixture gives the imported PDF and its single-format card a fallback title
and an unavailable cover, while keeping the original file.

Refresh uses the same edition after verifying its local source. It bypasses
cache and missing-cover shortcuts used by automatic enrichment. Successful
extraction updates metadata using the existing catalog rules. Failed extraction
keeps the existing record and reports the error. A new component action also
keeps the first menu item and returns focus to Actions after completion.

Node 26.15.0 and Playwright 1.66.0. All 222 app unit tests, app and E2E lint,
and the production build passed. Chromium, Firefox, and WebKit each passed the
three focused cases with zero retries. The new browser case verifies the
extracted title, unchanged card identity, success feedback, and keyboard
focus. Unit tests cover the failed refresh followed by a successful retry.
Packaged native and manual assistive-technology acceptance were outside this
run.

```sh
npx nx run-many -t test lint -p omnia-reader omnia-reader-e2e --parallel=2 --skip-nx-cache --outputStyle=static
npx nx build omnia-reader --configuration production --outputPath=dist/apps/omnia-library-metadata-refresh --skip-nx-cache --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-library-metadata-refresh/browser 4417
```

Run against the production preview with each of `chromium`, `firefox`, and
`webkit` as `BROWSER`.

```sh
BASE_URL=http://localhost:4417 FIREFOX_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$BROWSER" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line library-metadata-refresh.spec.ts recovery-diagnostics.spec.ts library-navigation.spec.ts -g 'refreshes fallback metadata|previews and saves the same limited diagnostics|keeps format actions usable'
```
