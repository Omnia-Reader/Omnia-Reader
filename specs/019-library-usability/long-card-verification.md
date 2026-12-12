# Long, multi-format library cards at narrow widths

Issue [#28](https://github.com/Omnia-Reader/Omnia-Reader/issues/28). With the
production build of `a567a2a3be7391486e770f984810becb57b22d65`, the Chromium
regression observed a hidden EPUB label at 360 px with 200% root text size.
The fixture imports a long-titled PDF and associates a real EPUB.

List cards now let the cover and details wrap when their widths compete.
Reading buttons and overflow menus wrap onto separate lines when needed.
Long titles and labels can break inside their available width. The thumbnail,
format choices, and menus remain available in grid and list views.

All 215 app unit tests, app and E2E lint, and the production build passed with
Node 26.15.0. Playwright 1.66.0 passed both narrow-card scenarios in desktop
Chromium, Firefox, and WebKit and in the mobile Chromium and WebKit profiles,
with zero retries. The tests verify text within card bounds, both format
controls, menu target size, and keyboard focus after dismissal. Mobile
profiles simulate the browser viewport and input. Physical devices and manual
assistive technology were outside this run.

```sh
npx nx run-many -t test lint -p omnia-reader omnia-reader-e2e --parallel=2 --skip-nx-cache --outputStyle=static
npx nx build omnia-reader --configuration production --outputPath=dist/apps/omnia-library-long-card --skip-nx-cache --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-library-long-card/browser 4408
```

Run against the production preview with each of `chromium`, `firefox`,
`webkit`, `mobile-chromium`, and `mobile-webkit` as `BROWSER`.

```sh
BASE_URL=http://localhost:4408 FIREFOX_E2E=1 MOBILE_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$BROWSER" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line library-navigation.spec.ts -g 'fits a long title|keeps format actions usable'
```
