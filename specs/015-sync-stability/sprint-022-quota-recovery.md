# Quota failure recovery

Refs #71.

The import regression injects QuotaExceededError at the browser's binary
record write and verifies canonical inventory, continued healthy-book
reading, and retry. On the baseline build the failed EPUB left a metadata
record behind. A synchronous exception from the transaction callback
rejected its promise without aborting previously queued writes.

Abort the write transaction on a synchronous callback error and preserve
the original error. Import, replacement, and restore use this helper.
The focused scenarios cover import, replacement, and backup restore through the normal browser entry points. They compare canonical inventory after failure and verify successful retry. The import case also opens the healthy PDF after the failed EPUB import.
The injected exception models write failure. Actual exhausted-device quota
acceptance remains separate.


## Verification

All 82 library data-access tests and 224 app unit tests passed. App,
library, and E2E lint passed with the existing app warning. Production
build passed with the existing initial bundle warning.

Linux x86_64, Node 26.15.0, locked Playwright 1.66 browsers.
Preview ngsw.json SHA-256
019d49f45302c87e8b1ee17c5a25c553b9599d49711c2f1bc23dc198ff84815f.

```bash
npx nx run-many -t test,lint -p library-data-access,omnia-reader,omnia-reader-e2e --parallel=2 --outputStyle=static
npx nx build omnia-reader --configuration production --outputPath=dist/apps/omnia-quota-recovery --skip-nx-cache --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-quota-recovery/browser 4459
for browser in chromium firefox webkit; do
  BASE_URL=http://localhost:4459 FIREFOX_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$browser" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line storage.spec.ts -g 'healthy library after a quota|replacement exceeds quota|backup restore exceeds quota'
done
```

All nine focused browser cases passed, three each in Chromium, Firefox,
and WebKit, with zero retries. The failed restore also produces a visible
error instead of an uncaught callback exception.
