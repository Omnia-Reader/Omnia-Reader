# Returning to a filtered library

Issue [#24](https://github.com/Omnia-Reader/Omnia-Reader/issues/24). The new
Chromium test on baseline `80d98ae0d1644d052a53471534ca5434f2edaab7` returned
from the reader through the Library link and observed an empty search field
where “Omnia PDF” had been entered.

The library takes an in-memory snapshot when opening a readable book. The
next library instance restores search and reading status and focuses the same
card control after its data loads. The snapshot is consumed once and a failed
navigation clears it. An overlapping open cannot replace the original target.
If the card is filtered out by updated reading progress, the search receives
focus and the filter stays in effect.

The browser scenario covers the Library link, browser Back, both cover and
format buttons, and the empty result after the book no longer matches. The
surrounding navigation scenarios cover narrow cards and the mobile drawer.

With Node 26.15.0 and Playwright 1.66.0, all 213 app unit tests passed, including
the overlapping open regression. App and E2E lint passed. The production build
passed with the existing initial budget warning. Each of Chromium, Firefox,
and WebKit passed the three navigation scenarios with zero retries. The browser
run did not exercise packaged native navigation or a manual screen reader.

```sh
npx nx run-many -t test lint -p omnia-reader omnia-reader-e2e --parallel=2 --skip-nx-cache --outputStyle=static
npx nx build omnia-reader --configuration production --outputPath=dist/apps/omnia-library-return-final --skip-nx-cache --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-library-return-final/browser 4403
```

Run against the production preview with each of `chromium`, `firefox`, and
`webkit` as `BROWSER`.

```sh
BASE_URL=http://localhost:4403 FIREFOX_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$BROWSER" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line library-navigation.spec.ts -g 'restores the filtered library|keeps focus in the mobile navigation|keeps format actions usable'
```

The hosted [mobile Chromium](https://github.com/Omnia-Reader/Omnia-Reader/actions/runs/48904124575/job/150403879977)
and [mobile WebKit](https://github.com/Omnia-Reader/Omnia-Reader/actions/runs/48904124575/job/150403879969)
jobs showed that the test tried to click the Library link with the mobile
navigation drawer closed. The test now opens the drawer on mobile. Against the
same production build, the corrected scenario passed in mobile Chromium and
mobile WebKit with zero retries and without application changes.
