# Stale provider destination recovery

Refs #68.

The GitHub browser case completes an initial sync, changes the simulated
provider's selected repository to read-only, refreshes the repository list,
checks that the old option is disabled, selects a writable replacement,
and verifies the repository link and successful synchronization.

The MEGA case changes the selected folder to read-only, reloads settings,
checks that the old option is disabled, selects a writable replacement,
and verifies the new folder in both the confirmation and global sync status.
The fixture now retains the selected folder when its PUT endpoint is used.

Both cases passed in Chromium, Firefox, and WebKit without retries.
E2E lint and all three native simulated HTTP/HTTPS gateway tests passed.
Linux x86_64, Node 26.15.0, locked Playwright 1.66 browsers. Product code is
unchanged from 9c99eec. Preview ngsw.json SHA-256
4a907aa93ae46f6b5f784bae4b89abb70b28325c34a7dd8916243ad4b7b57272.
Provider permissions and sessions are simulated at the HTTP boundary.
Live provider access changes remain part of staging qualification.

```bash
npx nx lint omnia-reader-e2e --outputStyle=static
node --test apps/omnia-reader-e2e/src/native/simulated-http-gateway.spec.mjs
node tools/serve-built-app.mjs dist/apps/omnia-annotation-feedback/browser 4458
for browser in chromium firefox webkit; do
  BASE_URL=http://localhost:4458 FIREFOX_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$browser" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line sync.spec.ts -g 'stale .* selection'
done
```
