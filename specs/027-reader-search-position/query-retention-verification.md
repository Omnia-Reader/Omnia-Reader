# Same-book search query verification

Sprint issue [#47](https://github.com/Omnia-Reader/Omnia-Reader/issues/47).
The browser regression submitted a PDF query, dismissed search, and reopened
it with the original result and field focus. It then edited the query without
submitting, dismissed and reopened search again, and verified that the draft
and the already submitted results persisted. Submitting the draft found the
new page. The first mobile attempt submitted while the PDF was still opening;
the test waits for the page count before starting the search.

The focused case passed in Chromium, Firefox, WebKit, mobile Chromium, and
mobile WebKit with zero retries. The product preview was built from
`4856a5c`. This commit only adds the regression and its specification.
Linux x86_64, Node 26.15.0, locked Playwright 1.66 browsers. Native hardware
was not exercised. The preview `browser/ngsw.json` SHA-256 was
`41af0d5aeb2f9875537bdb4956b4cb8fd6d941ec891b21409f2af2179e24041d`.

```bash
node tools/serve-built-app.mjs dist/apps/omnia-reader-search-position/browser 4435
```

With the preview running:

```bash
for browser in mobile-chromium mobile-webkit chromium firefox webkit; do
  BASE_URL=http://localhost:4435 FIREFOX_E2E=1 MOBILE_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$browser" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line reader-smoke.spec.ts -g 'retains the same-book search query'
done
```
