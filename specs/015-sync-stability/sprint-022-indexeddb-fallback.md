# IndexedDB fallback verification

Refs #72.

The browser fixture removes OPFS from navigator.storage before application
startup. The new case explicitly verifies that getDirectory is unavailable,
imports a PDF and EPUB, and compares stored SHA-256 hashes and lengths with
the original fixtures. It reloads, verifies the same bytes again, then opens
the PDF first page and EPUB first chapter through the normal library route.

The existing publication security-console filter is reused for Firefox's
expected blocked remote font diagnostic. The first Firefox run passed the
functional assertions but failed on that expected console message.

Linux x86_64, Node 26.15.0, locked Playwright 1.66 browsers. Product preview
source 8d62bca, ngsw.json SHA-256
019d49f45302c87e8b1ee17c5a25c553b9599d49711c2f1bc23dc198ff84815f.
This verifies IndexedDB fallback in desktop browsers. Physical device storage
and native storage paths remain separate acceptance gates.

```bash
npx nx lint omnia-reader-e2e --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-quota-recovery/browser 4460
for browser in chromium firefox webkit; do
  BASE_URL=http://localhost:4460 FIREFOX_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$browser" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line storage.spec.ts -g 'without OPFS'
done
```

Chromium, Firefox, and WebKit each passed with zero retries. E2E lint passed.
