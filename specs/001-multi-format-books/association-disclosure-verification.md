# Association disclosure and cancellation

Issue [#30](https://github.com/Omnia-Reader/Omnia-Reader/issues/30). The
Chromium regression on `4936486f738e1854ed43836e12e2fcdd0361ae60` opened an
association dialog for a destination with a saved EPUB preference. The dialog
omitted the preference and edition-specific progress and annotations.

The confirmation now describes the destination's saved preferred format or the
available-format default. It explains what happens to the selected entry's
preference and that each edition keeps its reading progress, bookmarks, and
annotations. Cancelling leaves both entries intact. The first implementation
exposed a missing focus target on the add-format button. Both the missing and
populated format controls now have the same focus target, and focus returns
after the control is enabled again. The repository association is unchanged.

Node 26.15.0 and Playwright 1.66.0. All 215 app unit tests, app and E2E lint, and
the production build passed. Chromium, Firefox, and WebKit each passed the
association and existing rejected/recovery journeys with zero retries. The
association test reads the disclosure, cancels using the keyboard, verifies
focus and unchanged membership, and then confirms on reopening. Native and
manual assistive-technology acceptance were outside this run.

```sh
npx nx run-many -t test lint -p omnia-reader omnia-reader-e2e --parallel=2 --skip-nx-cache --outputStyle=static
npx nx build omnia-reader --configuration production --outputPath=dist/apps/omnia-association-consent-final --skip-nx-cache --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-association-consent-final/browser 4411
```

Run against the production preview with each of `chromium`, `firefox`, and
`webkit` as `BROWSER`.

```sh
BASE_URL=http://localhost:4411 FIREFOX_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$BROWSER" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line example.spec.ts -g 'associates EPUB and PDF entries|preserves saved progress and notes'
```
