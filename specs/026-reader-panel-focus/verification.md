# Reader panel focus verification

Sprint issue [#44](https://github.com/Omnia-Reader/Omnia-Reader/issues/44).
On the Chromium baseline at `d9e4e95`, the EPUB reached Chapter Two but
closed the Bookmarks panel that had opened while the chapter transition
was pending. The first test attempt reached the TOC before it was enabled;
the corrected baseline waited for it and reproduced the focus error.

The commit containing this record preserved the newer Bookmarks panel
and its focus. Escape closed it and returned focus to its trigger. A
subsequent chapter change without an intervening panel action returned
focus to the reading surface. The reader unit test verified the same
interleaving by holding a chapter transition until Bookmarks had focus.

The focused case and four reader smoke cases passed in each of Chromium,
Firefox, and WebKit with zero retries. All 223 application unit tests and
both lint targets passed. Linux x86_64, Node 26.15.0, locked Playwright 1.66
browsers. Packaged apps and manual assistive technology remained
unverified by these cases. The production preview's `browser/ngsw.json`
SHA-256 was
`89fd84236b7e5b5021ef9efdd3d66b226321321865df13de8c91a386901dc66f`.

```bash
NX_DAEMON=false NX_ISOLATE_PLUGINS=false NX_TUI=false npx nx run-many -t test,lint -p omnia-reader,omnia-reader-e2e --parallel=2 --outputStyle=static
npx nx build omnia-reader --configuration production --outputPath=dist/apps/omnia-reader-panel-focus --skip-nx-cache --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-reader-panel-focus/browser 4431
```

With the preview running:

```bash
for browser in chromium firefox webkit; do
  BASE_URL=http://localhost:4431 FIREFOX_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$browser" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line reader-panel-focus.spec.ts reader-smoke.spec.ts
done
```
