# Reader search feedback verification

Sprint issue [#48](https://github.com/Omnia-Reader/Omnia-Reader/issues/48).
The Chromium case on `ae832ae` found a no-matches message as soon as the
query was typed, before submission. The application behavior of that
candidate was built from `4856a5c`.

On the production build from the commit containing this record, no-matches
feedback appeared only after submission, named the query, and went away
when the next search found a match. Focus stayed in the input. All four
focused search cases passed in Chromium, Firefox, and WebKit, and the
query-retention case passed in both mobile profiles. All checks used zero
retries. The app unit test held an active scan, released it to an empty
result, injected a failure, and verified a successful retry. All 224
application unit tests and both lint targets passed.

Linux x86_64, Node 26.15.0, locked Playwright 1.66 browsers. Native hardware
and manual assistive technology were unverified. The production preview's
`browser/ngsw.json` SHA-256 was
`4cf6a0b8a3edcd017b01854d54d75f1161b42138bed0117d68467275713c6d37`.
The build passed with a 631.51 kB initial bundle warning.

```bash
NX_DAEMON=false NX_ISOLATE_PLUGINS=false NX_TUI=false npx nx run-many -t test,lint -p omnia-reader,omnia-reader-e2e --parallel=2 --outputStyle=static
npx nx build omnia-reader --configuration production --outputPath=dist/apps/omnia-reader-search-feedback --skip-nx-cache --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-reader-search-feedback/browser 4436
```

With the preview running:

```bash
for browser in chromium firefox webkit; do
  BASE_URL=http://localhost:4436 FIREFOX_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$browser" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line reader-search-feedback.spec.ts reader-search-position.spec.ts reader-smoke.spec.ts -g 'search result|same-book search|no-matches feedback'
done
for browser in mobile-chromium mobile-webkit; do
  BASE_URL=http://localhost:4436 MOBILE_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$browser" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line reader-smoke.spec.ts -g 'same-book search'
done
```
