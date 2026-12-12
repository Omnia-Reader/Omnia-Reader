# Real browser quota recovery

Refs #71, [plan](./sprint-022-real-quota-plan.md).

## Reproduction

The initial browser check used the [clean d11b397 production build](../014-cross-platform-performance/sprint-022-resource-profile.md#final-evidence)
on Linux x64, Node 26.15.0, Playwright 1.66.0 and Chromium 160.0.8195.19.
Changing a live origin's limit to 1 MiB allowed an IndexedDB commit of
more than 3 MiB even with `overrideActive: true`. The new opt-in test
restarts Chromium on the same disposable profile and applies the limit
before navigation. It requires the browser's own `QuotaExceededError` on
a library binary write transaction. The observer forwards the original
transaction unchanged.

On the initial build, import showed an unfinished error and the restore
preview showed no alert when the native abort carried an empty message.
The expanded unit test failed for the empty message and passed for the
existing populated message (1 failed, 93 passed). The repository now supplies
“Storage quota exceeded. Free up space and try again.” only for an empty
quota error. Existing transaction and cleanup behavior is unchanged.

## Local verification

The patched production preview was built from the working tree at
`4669f02c5b2ed6cdce7191fcd8be1432cf939267` including the quota fix
and concurrent reader-page changes. Its locally built and HTTP-served
`ngsw.json` SHA-256 was
`f043ae4c26756beb0564357fcfe9e039a29ae97985a284b53218fcd07941b162`.
The build passed with the existing soft initial-size warning.
On the original build all three new tests observed a native quota abort
and failed on the missing user-facing explanation. The patched preview passed
all three with zero retries in 1.5 minutes. Library and E2E lint passed.
All 94 library tests passed. The optional standalone E2E TypeScript check
(`npx tsc --noEmit -p apps/omnia-reader-e2e/tsconfig.json`) reported
38 diagnostics in unrelated files and none in the new spec.

Run the following with the locked dependencies and browser installed.
Keep the loopback preview running in a separate terminal for Playwright.

```bash
npx nx run-many -t test,lint -p library-data-access,omnia-reader-e2e --parallel=2 --skip-nx-cache --outputStyle=static
npx nx build omnia-reader --configuration production --outputPath=dist/apps/omnia-issue71-quota --skip-nx-cache --outputStyle=static
sha256sum dist/apps/omnia-issue71-quota/browser/ngsw.json
node tools/serve-built-app.mjs dist/apps/omnia-issue71-quota/browser 4571
```

```bash
REAL_QUOTA_E2E=1 BASE_URL=http://127.0.0.1:4571 npx playwright test \
  --config apps/omnia-reader-e2e/playwright.config.ts --project=chromium \
  --workers=1 --retries=0 --reporter=line --output=dist/issue71/green-results storage-real-quota.spec.ts
```

Each case stages a healthy PDF and uses an EPUB under 5 MiB containing
3 MiB of random bytes. Replacement and restore start with the EPUB's
metadata but no local bytes. After the failure the test compares canonical
inventory, OPFS directory entries and the PDF's exact SHA-256 and length.
It opens the PDF via keyboard while the limit is active. After lifting the limit it retries the same
input, checking the restored EPUB's digest and length.

This check covers Chromium origin storage with service workers blocked.
It does not fill the host filesystem or exercise low disk space on physical
devices. Firefox accepted the exploratory writes. No real WebKit quota
limit was tested. The [injected quota tests](../015-sync-stability/sprint-022-quota-recovery.md)
remain separate cross-browser coverage. A separate rerun of the injected
Chromium import test recorded a PDF.js teardown console error on leaving
the healthy book (page 2 initialization after transport destruction).

## Committed production build confirmation

The [isolated 433999e preview](../015-sync-stability/sprint-022-quota-pdf-readability.md)
passed all three real Chromium quota journeys again (55.7 seconds, zero
retries). This used the application and real quota test at
433999eb918a711c06deb82f67dbe45649ddd224. The separate injected tests
were the only edits in the isolated build tree. Its ngsw.json SHA-256
matched `2e1503bd300e1e4666af1d51fc100f9f1cdd9b0f83d4bf802b6c25964000e190`.

```bash
node tools/serve-built-app.mjs dist/issue71-teardown/workspace/dist/apps/omnia-reader/browser 4502
# In another terminal
REAL_QUOTA_E2E=1 BASE_URL=http://127.0.0.1:4502 PLAYWRIGHT_BROWSERS_PATH=/tmp/omnia-playwright-166 node node_modules/.bin/playwright test -c apps/omnia-reader-e2e/playwright.config.ts storage-real-quota.spec.ts --project=chromium --workers=1 --retries=0 --trace=off --output=dist/issue71/433-results --reporter=line
```
