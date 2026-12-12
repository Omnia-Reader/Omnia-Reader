# Annotation save feedback verification

Sprint issue [#57](https://github.com/Omnia-Reader/Omnia-Reader/issues/57).
The new unit assertions failed on the `caab920` source because the editor
did not show saving feedback during a deferred storage write.

All 224 app unit tests and app/E2E lint passed, with one existing app lint
warning. The reader unit test holds a save open, switches editor context,
rejects one write, and verifies that retry uses the same ID and draft.
The added browser case injects a single annotation-store write exception.
It verifies the alert, draft retention and focus, activation of Retry save
with Enter, the saved status, restored note focus, and the same saved note
after a full reload. The legacy and unavailable-anchor cases also passed.
The existing PDF and EPUB read, annotate, and export journeys passed
against the same production build. Chromium, Firefox, and WebKit each
passed all five cases, with zero retries.

Linux x86_64, Node 26.15.0, locked Playwright 1.66 browsers. This injected
write failure does not represent actual exhausted device storage. Native
and manual assistive technology were outside this desktop browser run.
The preview's `browser/ngsw.json` SHA-256 was
`4a907aa93ae46f6b5f784bae4b89abb70b28325c34a7dd8916243ad4b7b57272`.

```bash
npx nx run-many -t test,lint -p omnia-reader,omnia-reader-e2e --parallel=2 --outputStyle=static
npx nx build omnia-reader --configuration production --outputPath=dist/apps/omnia-annotation-feedback --skip-nx-cache --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-annotation-feedback/browser 4448
```

With the preview running:

```bash
export BASE_URL=http://localhost:4448 FIREFOX_E2E=1
for browser in chromium firefox webkit; do
  npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$browser" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line legacy-epub-locators.spec.ts
  npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$browser" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line example.spec.ts -g 'reads, and resumes a PDF|navigates chapters, and blocks'
done
```
