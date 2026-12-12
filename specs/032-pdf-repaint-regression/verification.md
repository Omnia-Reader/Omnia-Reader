# PDF repaint verification

Sprint issue [#54](https://github.com/Omnia-Reader/Omnia-Reader/issues/54).
The synthetic PDF has red pixels on page 1 and blue pixels on page 2.
The test checked the actual canvas pixel signature after page navigation,
custom zoom, rotation, viewport resize, and reopen. A blank canvas or
pixels from the other page fail the test. The zoom and rotation stages
also check canvas dimensions. The resize stage checks the changed viewport
and the pixels, allowing the renderer to reuse its backing bitmap.

Chromium, Firefox, and WebKit each passed with zero retries. The first
Chromium attempt expected resizing to replace the intrinsic backing
bitmap. The shown page was correct, so the final test verifies the
changed viewport and page pixels. The application preview was built
from `8129ae7`. The commit containing this record changes only fixtures,
tests, and the specification.

Linux x86_64, Node 26.15.0, locked Playwright 1.66 browsers. Native hardware
was not exercised. The production preview's `browser/ngsw.json` SHA-256
was `e45774debab8ffbeb11d53aa14a9f9771d9bcfd8d5ca09ca81c1daaa8c2b3113`.

```bash
node tools/serve-built-app.mjs dist/apps/omnia-fixed-layout-settings/browser 4445
```

With the preview running:

```bash
for browser in chromium firefox webkit; do
  BASE_URL=http://localhost:4445 FIREFOX_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$browser" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line pdf-repaint.spec.ts
done
```
