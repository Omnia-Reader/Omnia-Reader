# Provider switching regression

Refs #61.

A browser regression queues a bookmark while offline, switches from GitHub
to MEGA, reconnects, and verifies its remote bookmark plus separate success
histories. Returning to GitHub must reconcile that same bookmark.

The regression on 9c99eec failed after the return to GitHub. Its remote
revision checkpoint still matched, and MEGA had acknowledged the shared
journal, so the GitHub worker skipped reconciliation. Before another
provider can consume the journal or merge remote state, discard the GitHub
performance checkpoint. The next GitHub pass then compares durable state.

Both browser cases passed in Chromium, Firefox, and WebKit with zero retries. These gateways simulate provider HTTP contracts.
Live provider qualification remains pending.

## Verification

The sync-core suite passed 249 tests, and the app suite passed 224.
App and E2E lint passed with the existing app warning. The unit regression
uses a persisted checkpoint store, runs MEGA, and then constructs a new
GitHub worker to ensure the previous checkpoint cannot skip reconciliation.

The browser preview uses Node 26.15.0 and locked Playwright 1.66 on Linux
x86_64. Its ngsw.json SHA-256 is
6bfc40d98aed677176737b167c2b8b593bbf3e36e6253d465acb259cf5d5ad21.

```bash
npx nx run-many -t test,lint -p sync-core,omnia-reader,omnia-reader-e2e --parallel=2 --outputStyle=static
npx nx build omnia-reader --configuration production --outputPath=dist/apps/omnia-provider-switch --skip-nx-cache --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-provider-switch/browser 4455
for browser in chromium firefox webkit; do
  BASE_URL=http://localhost:4455 FIREFOX_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$browser" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line sync-convergence.spec.ts -g 'switches providers with queued|active transfer and success history'
done
```
