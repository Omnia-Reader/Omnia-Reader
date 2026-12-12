# Annotation export verification

Sprint issue [#58](https://github.com/Omnia-Reader/Omnia-Reader/issues/58).
The new browser test imports the fixture and stores two offline annotations
with different notes. It filters by a Japanese word, downloads one Markdown
file through the browser, then clears the filter and downloads both
annotations. It checks the browser's suggested filename, strict UTF-8
decoding, the heading and count, multilingual text, the original quote,
and whether the excluded quote and note are absent from the first file.
The exported selection remains visible in the panel. The existing PDF
and EPUB annotation journeys also exercise format-specific filenames,
quotes and formatting.

The focused export case passed in Chromium, Firefox, and WebKit without
retries. An earlier Firefox attempt stalled at import with the picker
override installed before the application loaded. The final test scopes
that override to the open reader. The checks exercise browser downloads.
A native file picker was outside the run.

Linux x86_64, Node 26.15.0, locked Playwright 1.66 browsers. Product code is
unchanged from `9c99eec`, using its production preview with `ngsw.json`
SHA-256 `4a907aa93ae46f6b5f784bae4b89abb70b28325c34a7dd8916243ad4b7b57272`.

```bash
npx nx lint omnia-reader-e2e --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-annotation-feedback/browser 4450
```

With the preview running:

```bash
for browser in chromium firefox webkit; do
  BASE_URL=http://localhost:4450 FIREFOX_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$browser" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line legacy-epub-locators.spec.ts -g 'shown annotations as UTF-8'
done
```
