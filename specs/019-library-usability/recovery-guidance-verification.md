# Recovery guidance by failure cause

Issue [#33](https://github.com/Omnia-Reader/Omnia-Reader/issues/33). The focused
component regressions on `4e6623c030746f32fff253a0fd9483cba93e6ba4` found no
next-step guidance for missing, inaccessible, or integrity-quarantined copies.

The library now describes how to proceed next to the affected edition and
associates the text with its format button. Missing files call for a copy of
the exact edition. Inaccessible files prompt a storage-permission check.
Integrity quarantine calls for a trusted replacement. Direct reader-open
failures use the same guidance. The canonical causes and exact-edition
recovery rules stay the same.

With Node 26.15.0 and Playwright 1.66.0, all 221 app unit tests, app and E2E
lint, and the production build passed. Chromium, Firefox, and WebKit each
passed both existing exact-source recovery journeys with zero retries. The
unit tests verify each requested cause and the accessible description. A
manual screen reader and packaged native recovery were outside this run.

```sh
npx nx run-many -t test lint -p omnia-reader omnia-reader-e2e --parallel=2 --skip-nx-cache --outputStyle=static
npx nx build omnia-reader --configuration production --outputPath=dist/apps/omnia-recovery-guidance --skip-nx-cache --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-recovery-guidance/browser 4415
```

Run against the production preview with each of `chromium`, `firefox`, and
`webkit` as `BROWSER`.

```sh
BASE_URL=http://localhost:4415 FIREFOX_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$BROWSER" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line example.spec.ts -g 'replaces an unavailable exact source|preserves saved progress and notes'
```
