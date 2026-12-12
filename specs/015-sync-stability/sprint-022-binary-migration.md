# Interrupted lazy binary migration

Refs #73.

The browser regression imports a PDF with OPFS disabled and verifies its
IndexedDB binary against the fixture's SHA-256 and length. It enables OPFS
on reload and simulates an interruption after the writable stream has
closed. The reader still opens the PDF from IndexedDB with exact bytes.
The test confirms that the interrupted close actually ran and that the
attempted OPFS file was removed.

A further reload removes the fault. The same normal reader entry point
retries migration, updates the binary reference to OPFS, and opens the
first page. The stored SHA-256 and length still match the original.
The test uses the browsers' actual IndexedDB and OPFS implementations,
with a JavaScript exception injected at the close boundary. OS process
termination is outside this regression.

Linux x86_64, Node 26.15.0, locked Playwright 1.66 browsers. Product
preview source 8d62bca, ngsw.json SHA-256
019d49f45302c87e8b1ee17c5a25c553b9599d49711c2f1bc23dc198ff84815f.

```bash
npx nx lint omnia-reader-e2e --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-quota-recovery/browser 4461
for browser in chromium firefox webkit; do
  BASE_URL=http://localhost:4461 FIREFOX_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$browser" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line binary-migration.spec.ts
done
```

Chromium and Firefox passed with zero retries. WebKit was skipped after an
actual writable OPFS probe returned UnknownError in this environment.
WebKit migration acceptance remains pending. Its IndexedDB fallback is
covered separately by T072. E2E lint passed.
