# Reader page-navigation verification

Sprint issue [#41](https://github.com/Omnia-Reader/Omnia-Reader/issues/41).
The Chromium baseline built from `9726126` displayed the PDF and EPUB page
positions and omitted visible page-turn buttons. The PDF regression failed
on the missing control. The first EPUB assertion matched only a single
space in the page text; the test now allows the template's whitespace.

The production application from the commit containing this record showed
a scoped location beside Previous and Next. The keyboard cases advanced a
PDF and an EPUB. At the final PDF page, Next became unavailable and kept
focus. Shift+Tab reached Previous and Enter returned to page 1. The shell
unit test verified the existing navigation error and a successful retry.

Four reader smoke cases passed in each of Chromium, Firefox, WebKit,
mobile Chromium, and mobile WebKit. Additional desktop cases covered PDF
resume, protected PDF retry, reflowable EPUB, and fixed-layout RTL EPUB.
Chromium also passed all eight PWA offline tests. All browser checks used
zero retries. These are Linux x86_64 browser profiles, with packaged apps,
physical devices, and manual assistive technology unverified here.

The tested build used Node 26.15.0 and the locked Playwright 1.66 browsers.
The preview `browser/ngsw.json` SHA-256 was
`e49b62c8d1d77740956c3ea17b761036145e94531d07c7c4e70ba21d6fd0b25d`.
The build passed with a 631.35 kB initial bundle warning.

```bash
NX_DAEMON=false NX_ISOLATE_PLUGINS=false NX_TUI=false npx nx run-many -t test,lint -p omnia-reader,omnia-reader-e2e,reader-domain,reader-core,reader-epub,reader-pdf --parallel=2 --outputStyle=static
npx nx build omnia-reader --configuration production --outputPath=dist/apps/omnia-reader-page-navigation --skip-nx-cache --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-reader-page-navigation/browser 4427
```

With the preview running:

```bash
for browser in mobile-chromium mobile-webkit chromium firefox webkit; do
  BASE_URL=http://localhost:4427 FIREFOX_E2E=1 MOBILE_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$browser" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line reader-smoke.spec.ts
done
BASE_URL=http://localhost:4427 PWA_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project=chromium --workers=1 --retries=0 --trace=retain-on-failure --reporter=line offline.spec.ts
```
