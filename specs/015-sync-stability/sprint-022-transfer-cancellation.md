# Transfer cancellation and retry

Refs #63.

The upload regression aborts during transfer, checks that the journal
remains pending and no manifest is published, retries, and checks that
the operation is acknowledged and the exact binary was uploaded.
The download regression aborts from the progress callback and checks
that no partial publication or source was committed locally. The remote
manifest remains available and retry restores the exact publication bytes.

All 250 sync-core tests passed. The existing browser upload cancellation
and Resume sync journey passed in Chromium, Firefox, and WebKit with zero
retries. That journey observes pending work and the cancellation status,
then resumes to a completed upload and an empty pending queue. Download
cancellation is verified at the service boundary. The gateway and
connectivity are simulated. Live provider and hardware gates remain pending.

Linux x86_64, Node 26.15.0, locked Playwright 1.66 browsers. Browser preview
product source 9c99eec, ngsw.json SHA-256
4a907aa93ae46f6b5f784bae4b89abb70b28325c34a7dd8916243ad4b7b57272.

```bash
npx nx test sync-core --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-annotation-feedback/browser 4457
for browser in chromium firefox webkit; do
  BASE_URL=http://localhost:4457 FIREFOX_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$browser" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line sync.spec.ts -g 'cancels an automatic publication upload'
done
```
