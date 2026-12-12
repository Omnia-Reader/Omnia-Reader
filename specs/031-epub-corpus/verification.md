# Expanded EPUB browser corpus verification

Sprint issue [#53](https://github.com/Omnia-Reader/Omnia-Reader/issues/53).
The synthetic namespace variant aliases the Dublin Core prefix and adds
inline SVG with an XLink reference. The reader displayed the authored
title and author, rendered the referenced SVG shape, and loaded and
applied the packaged WOFF2 font. The fixed-layout variant displays a
single cover first, then both authored pages in left-to-right placement.
The existing RTL fixture is used independently by other browser cases.

The first spread test targeted two pages at the cover position. The
final fixture uses an unpaired cover followed by an explicit left/right
pair and verifies both frames are visible and adjacent. The first
metadata check looked for the author on a compact library card; the
final assertion uses the reader toolbar where authors are displayed.
Both cases passed in Chromium, Firefox, and WebKit with zero retries.
The application build was `8129ae7`, with no product change in this commit.

Linux x86_64, Node 26.15.0, locked Playwright 1.66 browsers. Native hardware
was not exercised. The production preview's `browser/ngsw.json` SHA-256
was `e45774debab8ffbeb11d53aa14a9f9771d9bcfd8d5ca09ca81c1daaa8c2b3113`.

```bash
node tools/serve-built-app.mjs dist/apps/omnia-fixed-layout-settings/browser 4444
```

With the preview running:

```bash
for browser in chromium firefox webkit; do
  BASE_URL=http://localhost:4444 FIREFOX_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$browser" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line epub-expanded-corpus.spec.ts
done
NX_DAEMON=false NX_ISOLATE_PLUGINS=false NX_TUI=false npx nx lint omnia-reader-e2e
```
