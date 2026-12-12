# Confirm removal of a specific edition

Issue [#31](https://github.com/Omnia-Reader/Omnia-Reader/issues/31). The offline
non-last removal regression on `4936486f738e1854ed43836e12e2fcdd0361ae60` found
no indication that the existing EPUB would remain after removing the PDF.

The confirmation names the file and format. It names the edition and reading
state that remain, or says that removing the last format takes the book out
of the library. When another edition remains, the confirm button names the
format being removed. If membership changes while confirmation is open, the
app reloads the card and asks for a fresh decision before deleting anything.

With Node 26.15.0 and Playwright 1.66.0, app and E2E lint and the production
build passed. All seven Chromium PWA recovery tests and both targeted storage
and backup cases passed with zero retries. The non-last case removed the PDF
and confirmed the EPUB and its state after an offline restart. The backup
case checked the last-format message, cancelled once, then confirmed and
restored the real backup. All 215 pre-existing app tests passed, then the
47-test library suite passed with the added changed-membership regression.
Packaged native and live synchronization acceptance were outside this run.

```sh
npx nx run-many -t test lint -p omnia-reader omnia-reader-e2e --parallel=2 --skip-nx-cache --outputStyle=static
npx nx build omnia-reader --configuration production --outputPath=dist/apps/omnia-remove-format --skip-nx-cache --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-remove-format/browser 4412
```

```sh
BASE_URL=http://localhost:4412 PWA_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project=chromium --workers=1 --retries=0 --trace=retain-on-failure --reporter=line offline.spec.ts
BASE_URL=http://localhost:4412 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project=chromium --workers=1 --retries=0 --trace=retain-on-failure --reporter=line storage.spec.ts example.spec.ts -g 'REC-delete-non-last|exports and restores a complete portable library backup'
```
