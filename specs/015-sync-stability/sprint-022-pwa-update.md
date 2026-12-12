# PWA update recovery

Refs #77 and #78.

Plan: use an isolated loopback origin proxying one immutable production build.
Serve two shell/manifest versions with independent Angular manifest hashes,
leaving executable assets unchanged. Import both formats normally, change PDF
zoom, and navigate to page two. Observe real queued sync progress before
publishing version B. Require VERSION_READY for A → B, reload the open reader,
then close and restart its persistent profile offline. Compare exact binary
hashes/sizes and queued operation IDs, and check resumed page and zoom controls.
Add the test to the hosted production-PWA gate.

- [x] Verify the actual update, reload, and offline cold start.
- [x] Run E2E lint and record immutable artifact identity and exact commands.

No provider, native, Android, or physical-device evidence is claimed.

## Observed verification

Linux x86_64, Node 26.15.0 and locked Playwright 1.66 Chromium. All three
consecutive update runs passed without retries, and the existing stored-PDF/
EPUB offline cold-start test passed. E2E lint passed without warnings.
The artifact is the immutable production build of source `b65601b` at
`dist/apps/omnia-backup-preflight-final/browser`:

- Source ngsw.json SHA-256: `6a57f61fc5b7ad8c7d267a0fdda8bbdb194d838b838f11f9714f3add93fc62dc`.
- Angular version A: `ae86535fdb63822c73edaf9a85da95302d66e1f1`.
- Angular version B: `b4a7241b07e89e8ab6cf59e5c918af828fdafe63`.

The test asserts the actual worker's VERSION_READY current/latest hashes,
old shell until reload, new shell afterward, and new shell after the offline
browser restart. Both publication SHA-256/size pairs and the original queued
page-two progress IDs survive. PDF page two and 140% custom zoom are retained;
the EPUB's first chapter also opens offline. No local-storage writes or fake
worker/update events substitute for application operations.

```bash
npx nx lint omnia-reader-e2e --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-backup-preflight-final/browser 4467
BASE_URL=http://localhost:4467 PWA_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project=chromium --workers=1 --retries=0 --trace=retain-on-failure --reporter=line --output=dist/pwa-update-results service-worker-update.spec.ts --repeat-each=3
BASE_URL=http://localhost:4467 PWA_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project=chromium --workers=1 --retries=0 --trace=retain-on-failure --reporter=line --output=dist/pwa-update-existing-offline offline.spec.ts -g 'cold-starts stored PDF and EPUB'
git diff --check
```

The isolated proxy changes only the HTML marker and matching manifest hash;
it does not exercise a compiled-code or storage-schema upgrade. Queued local
progress is the tested branch of T077; unsaved/uncommitted progress and live
provider delivery remain outside this scenario. The worker's test-only
CHECK_FOR_UPDATES protocol is verified against the installed locked Angular
worker. [Angular's documented update flow](https://github.com/angular/angular/blob/main/adev/src/content/examples/service-worker-getting-started/src/app/prompt-update.service.ts)
recommends reload after VERSION_READY. The browser profile is fully closed
before relaunch, and offline mode is set before its first navigation.

Review found no remaining actionable defects in this test-only change.
The fixture confines requests to the preview origin and cleans up its own
browser and server even if assertions fail. No dependency, storage schema,
or application executable changed.
