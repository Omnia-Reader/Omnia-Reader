# Unavailable annotation location verification

Sprint issue [#56](https://github.com/Omnia-Reader/Omnia-Reader/issues/56).
The test imported the recorded legacy EPUB and changed only the stored
annotation's section and fragment target. Chromium on the `640f38b` source
failed because Go to produced no alert. The annotation already appeared in
the panel before activation.

The production build from this commit passed both the missing-section and
valid-legacy tests in Chromium, Firefox, and WebKit with zero retries.
The missing-section case checks the accessible alert, keyboard focus,
unchanged reading position, the saved quote, and the original note in
the editor. The valid case confirms that Go to closes the panel and focuses
the reader. All 224 app unit tests and app/E2E lint passed, with one existing
app lint warning.

Linux x86_64, Node 26.15.0, locked Playwright 1.66 browsers. Native bundle and
manual assistive technology were outside this desktop browser run.
The preview's `browser/ngsw.json` SHA-256 was
`5757c3ebd104da0b7979d876bd23e43c712e6705f2b2ecc34c241932d6f51e22`.

```bash
npx nx run-many -t test,lint -p omnia-reader,omnia-reader-e2e --parallel=2 --outputStyle=static
npx nx build omnia-reader --configuration production --outputPath=dist/apps/omnia-missing-annotation --skip-nx-cache --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-missing-annotation/browser 4447
```

With the preview running:

```bash
for browser in chromium firefox webkit; do
  BASE_URL=http://localhost:4447 FIREFOX_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$browser" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line legacy-epub-locators.spec.ts
done
```
