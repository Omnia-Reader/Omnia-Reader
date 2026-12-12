# File-picker cancellation verification

Sprint issue [#38](https://github.com/Omnia-Reader/Omnia-Reader/issues/38).
The Chromium baseline used the application build from `5db74bd` (unchanged
in `ce58edf`). With focus displaced and the file input's cancellation event
delivered, the import and restore buttons remained unfocused. Replacement
already returned focus to the unavailable PDF badge.

On the production build from the commit containing this record, all three
cancellation cases and the existing full backup export/restore case passed
in Chromium, Firefox, and WebKit with zero retries. A canceled import
preserved the previous result, a canceled replacement left the affected PDF
unavailable, and canceled restore left the existing publication readable.
The tests intercepted the chooser and sent the browser's cancellation event.
Manual dismissal in a packaged OS dialog remains unverified.

Linux x86_64, Node 26.15.0, locked Playwright 1.66 browser set.
The preview's `browser/ngsw.json` SHA-256 was
`c6f4f273a93e745df55b75e9f9d525c752695d8111e86ed70d141dff4a31a91e`.

```bash
NX_DAEMON=false NX_ISOLATE_PLUGINS=false NX_TUI=false npx nx run-many -t test,lint -p omnia-reader,omnia-reader-e2e --parallel=2 --outputStyle=static
npx nx build omnia-reader --configuration production --outputPath=dist/apps/omnia-picker-cancel --skip-nx-cache --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-picker-cancel/browser 4420
```

With the preview running:

```bash
for browser in chromium firefox webkit; do
  BASE_URL=http://localhost:4420 FIREFOX_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$browser" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line library-picker-cancellation.spec.ts example.spec.ts -g 'cancels the (import|replacement|restore) picker|exports and restores a complete portable library backup'
done
```

All 222 application unit tests and both lint targets passed. The existing
settings lint warning and the 631.10 kB initial bundle warning remained.
