# Empty library search results

Issue [#25](https://github.com/Omnia-Reader/Omnia-Reader/issues/25). On the
production build of `7e5ff46d70bc2de6d3f08854eb2cebae2b08150c`, the Chromium
regression found the generic zero-results guidance instead of the active query.

The empty result now identifies the search text, the reading status, or both.
The status names match the selector. “Clear search and filters” clears both
constraints and focuses the search field. The initial empty-library view is
still used for a library with no books.

With Node 26.15.0 and Playwright 1.66.0, all 213 app unit tests, app and E2E
lint, and the production build passed. Chromium, Firefox, and WebKit each
passed the enhanced library journey with zero retries. The browser test checks
search alone, search with a reading-status constraint, keyboard activation,
focus return, and restoration of the full library. A unit case checks the
filter-only explanation. Manual assistive-technology and packaged native
acceptance were outside this run.

```sh
npx nx run-many -t test lint -p omnia-reader omnia-reader-e2e --parallel=2 --skip-nx-cache --outputStyle=static
npx nx build omnia-reader --configuration production --outputPath=dist/apps/omnia-library-zero-results --skip-nx-cache --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-library-zero-results/browser 4404
```

Run against the production preview with each of `chromium`, `firefox`, and
`webkit` as `BROWSER`.

```sh
BASE_URL=http://localhost:4404 FIREFOX_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$BROWSER" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line example.spec.ts -g 'filters, sorts, and remembers'
```
