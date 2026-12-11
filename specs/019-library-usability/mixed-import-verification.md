# Mixed import verification

Issue [#21](https://github.com/Omnia-Reader/Omnia-Reader/issues/21). Candidate
`7fc6e1b9275d56038cfb0d8c041e7acc959440f6`, Node 26.15.0, locked dependencies,
and Playwright 1.66.0. The browser build contains the same application and test
sources as the candidate.

The new Chromium scenario first failed on baseline `01cb0c1`. The picker
accepted an edition, a duplicate, and an invalid PDF, but the library showed
zero per-file rows. With the change, Chromium, Firefox, and WebKit each passed
the two mixed import journeys with zero retries. The new journey verifies
selection order, duplicate handling, failure reasons, keyboard activation,
picker cancellation, focus return, and successful replacement while retaining
the other rows. A unit case covers files sharing the same name and rejection of
a stale retry. The app suite passed 210 tests, both lint targets passed, and the
production build passed with the existing initial budget warning at 629.83 kB.

```sh
npx nx run-many -t test lint -p omnia-reader omnia-reader-e2e --parallel=2 --skip-nx-cache --outputStyle=static
npx nx build omnia-reader --configuration production --outputPath=dist/apps/omnia-mixed-import --skip-nx-cache --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-mixed-import/browser 4397
```

Run the following against the production preview with each of `chromium`,
`firefox`, and `webkit` as `BROWSER`.

```sh
BASE_URL=http://localhost:4397 FIREFOX_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$BROWSER" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line library-navigation.spec.ts example.spec.ts -g 'shows each mixed import outcome|reports exact-edition duplicate and mixed publication imports'
```

The picker, drop, and native intake share the import service's ordered result
state. The browser test drives the picker. Native file chooser and physical
screen-reader acceptance were outside this run.

With the same output served on port 4398, Chromium passed all seven installed
PWA restart and recovery cases with zero retries.

```sh
BASE_URL=http://localhost:4398 PWA_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project=chromium --workers=1 --retries=0 --trace=retain-on-failure --reporter=line offline.spec.ts
```
