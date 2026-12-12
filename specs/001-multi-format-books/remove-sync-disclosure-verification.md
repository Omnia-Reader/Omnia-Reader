# Local-only removal and synchronized deletion

Issue [#32](https://github.com/Omnia-Reader/Omnia-Reader/issues/32). Two dialog
regressions on the previous disclosure failed because both modes showed the
same synchronized-removal copy. The sync-enabled confirmation now separates
immediate local removal from the next successful synchronization. The
local-only build explains the device-only effect and reports it after removal.
The deletion and journal operations are unchanged.

Node 26.15.0 and Playwright 1.66.0. All 218 app tests, app and E2E lint, and
both builds passed. Chromium passed both scenarios with zero retries. The
local-only scenario verified the dialog, confirmation, and empty library. The
sync-enabled scenario verified local removal and deletion at the simulated
remote destination. No live credentials or staging were used.

```sh
npx nx run-many -t test lint -p omnia-reader omnia-reader-e2e --parallel=2 --skip-nx-cache --outputStyle=static
npx nx build omnia-reader --configuration local-development --outputPath=dist/apps/omnia-remove-local-only-disclosure --skip-nx-cache --outputStyle=static
npx nx build omnia-reader --configuration production --outputPath=dist/apps/omnia-remove-remote-disclosure --skip-nx-cache --outputStyle=static
```

Serve the local-only browser output on port 4413 and the production browser
output on port 4414 with `node tools/serve-built-app.mjs <browser-output> <port>`.
The initial runner used `development`, which retains remote sync and therefore
failed the device-only assertion. The `local-development` configuration uses
the intended local-only capability replacement.

```sh
BASE_URL=http://localhost:4413 LOCAL_REMOVAL_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project=chromium --workers=1 --retries=0 --trace=retain-on-failure --reporter=line local-removal-disclosure.spec.ts
BASE_URL=http://localhost:4414 REMOTE_SYNC_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project=chromium --workers=1 --retries=0 --trace=retain-on-failure --reporter=line sync.spec.ts -g 'deletes a synchronized publication locally and remotely'
```
