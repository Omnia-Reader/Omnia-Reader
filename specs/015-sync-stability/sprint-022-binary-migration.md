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

## Desktop WebKit verification plan

Use Playwright's temporary persistent WebKit context for the desktop
migration scenario. Close it in fixture teardown. Keep other projects on
their configured pages. Require the desktop run to reach the interrupted
close, cleanup and retry assertions. A skipped probe is insufficient.

### Result on the pinned desktop browsers

All three desktop projects passed (3 passed in 2.4 minutes, 0 skipped,
0 retries) with the temporary persistent WebKit fixture. This supersedes
the private-session limitation above for desktop migration. The unchanged
production app was built at d11b397da33614369e9b0663e22f272374c53704,
ngsw.json SHA-256
`e0f44f763bf97c7e4cc41146ee347895bc53da8cc8b2edd0253a79fde09de1c5`.
Linux x64, Node 26.15.0, Playwright 1.66. App and E2E lint passed.

```bash
node node_modules/.bin/nx run-many -t lint -p omnia-reader omnia-reader-e2e --parallel=1 --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-reader-resource-candidate/browser 4498
# In another terminal
TMPDIR=/dev/shm FIREFOX_E2E=1 BASE_URL=http://localhost:4498 PLAYWRIGHT_JSON_OUTPUT_NAME=$PWD/dist/omnia73.json PLAYWRIGHT_BROWSERS_PATH=/tmp/omnia-playwright-166 PLAYWRIGHT_HTML_OPEN=never node node_modules/.bin/playwright test -c apps/omnia-reader-e2e/playwright.config.ts binary-migration.spec.ts --project=chromium --project=firefox --project=webkit --workers=1 --retries=0 --trace=retain-on-failure --output=dist/omnia73-results --reporter=line,json
```
