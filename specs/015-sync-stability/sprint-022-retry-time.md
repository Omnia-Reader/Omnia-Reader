# Retry time presentation

Refs #62.

The browser regression seeds a persisted provider backoff deadline, reloads
the application, and checks that Next attempt displays that exact time.
An offline event replaces the deadline with the offline status. Returning
online restores the same timestamp and leaves the stored deadline intact.
The simulated provider receives no remote documents while backoff is active.

The existing scheduler suite verifies actual 429 backoff and retry at the
deadline. The added browser test verifies the persisted deadline and its
presentation. Live provider rate-limit qualification remains pending under
#70. The test uses simulated HTTP responses and connectivity events.

Chromium, Firefox, and WebKit passed the browser regression without retries.
E2E lint passed. Product code is unchanged from 9c99eec for this test.
Linux x86_64, Node 26.15.0, locked Playwright 1.66 browsers. Preview
ngsw.json SHA-256
4a907aa93ae46f6b5f784bae4b89abb70b28325c34a7dd8916243ad4b7b57272.

```bash
npx nx lint omnia-reader-e2e --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-annotation-feedback/browser 4456
for browser in chromium firefox webkit; do
  BASE_URL=http://localhost:4456 FIREFOX_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$browser" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line sync-convergence.spec.ts -g 'persisted retry time'
done
```
