# Search during cover loading

Issue [#27](https://github.com/Omnia-Reader/Omnia-Reader/issues/27). The first
component regression held one cover read open and timed out waiting for the
search field. It established that optional preview reads blocked the initial
library view.

The library now renders from book metadata, availability, and reading state.
It reads optional covers in batches of 16 and applies them without rebuilding
the search results. The same generation guard used by the library reload
rejects late previews. Removed and replaced previews release their object URLs.
The tests defer a preview while searching and verify that a late result cannot
recreate a preview for a removed book.

With Node 26.15.0 and Playwright 1.66.0, all 215 app unit tests passed, along
with app and E2E lint and the production build. Chromium, Firefox, and WebKit
each passed three filtering, return navigation, and format-association cases
with zero retries. Delayed cover storage was exercised in the component tests.
These checks cover web behavior. Native and manual assistive-technology gates
remain separate.

```sh
npx nx run-many -t test lint -p omnia-reader omnia-reader-e2e --parallel=2 --skip-nx-cache --outputStyle=static
npx nx build omnia-reader --configuration production --outputPath=dist/apps/omnia-library-cover --skip-nx-cache --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-library-cover/browser 4407
```

Run against the production preview with each of `chromium`, `firefox`, and
`webkit` as `BROWSER`.

```sh
BASE_URL=http://localhost:4407 FIREFOX_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$BROWSER" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line library-navigation.spec.ts example.spec.ts -g 'filters, sorts, and remembers|restores the filtered library|associates EPUB and PDF entries'
```
