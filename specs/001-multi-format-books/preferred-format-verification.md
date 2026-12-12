# Preferred format in the library and reader

Issue [#29](https://github.com/Omnia-Reader/Omnia-Reader/issues/29). On the
production build of `68159f2c596973cce1cbe3c61819b2de53db0501`, the new Chromium
assertion found no accessible description on a preferred PDF in the reader's
format switcher after opening the format explicitly.

The library marks the saved format with visible “Preferred format” text.
The reader shows a star on the saved format and describes it as “Preferred
format” to assistive technology. The action names and current-format state
remain distinct. An unavailable preferred edition retains its marker and
existing recovery options. A cover open uses the existing healthy fallback
without requesting a preference write.

Verification used Node 26.15.0 and Playwright 1.66.0. All 215 app unit tests,
app and E2E lint, and the production build passed. The library component test
covers fallback when the saved PDF is unavailable. The association journey
checks that explicitly opening the PDF marks it in the reader and that both
the visible label and accessible description appear back in the library.
Chromium, Firefox, and WebKit each passed the three focused cases with zero
retries.
Packaged native navigation and a manual screen reader were outside this run.

```sh
npx nx run-many -t test lint -p omnia-reader omnia-reader-e2e --parallel=2 --skip-nx-cache --outputStyle=static
npx nx build omnia-reader --configuration production --outputPath=dist/apps/omnia-preferred-format --skip-nx-cache --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-preferred-format/browser 4409
```

Run against the production preview with each of `chromium`, `firefox`, and
`webkit` as `BROWSER`.

```sh
BASE_URL=http://localhost:4409 FIREFOX_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$BROWSER" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line library-navigation.spec.ts example.spec.ts -g 'associates EPUB and PDF entries|fits a long title|restores the filtered library'
```
