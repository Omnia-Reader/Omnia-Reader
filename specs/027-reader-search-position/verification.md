# Reader search position verification

Sprint issue [#46](https://github.com/Omnia-Reader/Omnia-Reader/issues/46).
The baseline at `d8fa235` reached the matching PDF page and the selected
EPUB text, but neither result count and position was announced.

On the build from the commit containing this record, Chromium, Firefox,
and WebKit passed both focused cases. The PDF showed page 2 and announced
result 2 of 2. EPUB revealed paragraph 40 and announced result 40 of 64.
Reopening search revealed the current row while retaining keyboard focus
in the search field. A new search cleared the selection. The app unit test
covered a failed result open and the successful retry.

The overlapping panel case and existing EPUB journey passed in all three
engines. The broader WebKit PDF journey timed out once when opening the
annotations panel after returning to the book. Its zero-retry rerun on the
same production build passed. All 224 app unit tests and both lint targets
passed. Manual assistive technology was unverified.

Linux x86_64, Node 26.15.0, locked Playwright 1.66 browsers. The production
preview's `browser/ngsw.json` SHA-256 was
`41af0d5aeb2f9875537bdb4956b4cb8fd6d941ec891b21409f2af2179e24041d`.
The build passed with a 631.51 kB initial bundle warning.

```bash
NX_DAEMON=false NX_ISOLATE_PLUGINS=false NX_TUI=false npx nx run-many -t test,lint -p omnia-reader,omnia-reader-e2e --parallel=2 --outputStyle=static
npx nx build omnia-reader --configuration production --outputPath=dist/apps/omnia-reader-search-position --skip-nx-cache --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-reader-search-position/browser 4433
```

With the preview running:

```bash
for browser in chromium firefox webkit; do
  BASE_URL=http://localhost:4433 FIREFOX_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$browser" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line reader-search-position.spec.ts reader-panel-focus.spec.ts example.spec.ts -g 'search result|newer panel|imports, reads, and resumes a PDF|imports an EPUB, navigates chapters'
done
```
