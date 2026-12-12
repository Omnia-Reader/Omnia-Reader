# Multilingual library search verification

Sprint issue [#37](https://github.com/Omnia-Reader/Omnia-Reader/issues/37).
The new scenario imports two EPUB files whose generated metadata combines
Latin diacritics with Japanese, Cyrillic, and Greek. The title and author
queries select only the expected card. Clearing the search restores both
cards and keeps focus in the search field.

The scenario passed in Chromium, Firefox, and WebKit on Linux x86_64 using
Node 26.15.0 and the locked Playwright 1.66 browser set, with one run per
engine and zero retries. The application preview was built from `5db74bd`.
The commit containing this record changes only fixtures, tests, and Spec Kit
artifacts, so all three cases used that same application build.
The preview's `browser/ngsw.json` SHA-256 was
`dd40fdea1e8d5ada06936c6ba54245d25faf9901828f169ffca3cf6c4017556e`.

```bash
node tools/serve-built-app.mjs dist/apps/omnia-fallback-title/browser 4419
```

With the preview running:

```bash
for browser in chromium firefox webkit; do
  BASE_URL=http://localhost:4419 FIREFOX_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$browser" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line library-multilingual-search.spec.ts
done
NX_DAEMON=false NX_ISOLATE_PLUGINS=false NX_TUI=false npx nx lint omnia-reader-e2e
```
