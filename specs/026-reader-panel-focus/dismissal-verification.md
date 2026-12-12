# Reader panel dismissal verification

Sprint issue [#45](https://github.com/Omnia-Reader/Omnia-Reader/issues/45).
The regression failed on the baseline at `8a6e1c9` because both a handled
Escape and a repeated Escape invoked the shared dismissal handler. The
updated service consumed neither and continued to accept a simulated native
Back request without navigating away from the reader.

The five-panel Escape scenario passed on each desktop browser and both
mobile browser profiles, using keyboard input and zero retries. On desktop
each panel returned focus to its toolbar control. Panels opened from Reader
actions on mobile returned focus to that visible trigger. The existing
four reader smoke cases also passed in all five profiles. All 224 app unit
tests and both lint targets passed. Native Back used an injected platform
callback. Physical Android Back and manual assistive technology remain
unverified by this scenario.

Linux x86_64, Node 26.15.0, locked Playwright 1.66 browsers. The production
preview's `browser/ngsw.json` SHA-256 was
`72b5405e18688b5766a59e67af3d388799d5987dabd8d003a29d8155fd7905a9`.

```bash
NX_DAEMON=false NX_ISOLATE_PLUGINS=false NX_TUI=false npx nx run-many -t test,lint -p omnia-reader,omnia-reader-e2e --parallel=2 --outputStyle=static
npx nx build omnia-reader --configuration production --outputPath=dist/apps/omnia-reader-dismiss --skip-nx-cache --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-reader-dismiss/browser 4434
```

With the preview running:

```bash
for browser in mobile-chromium mobile-webkit chromium firefox webkit; do
  BASE_URL=http://localhost:4434 FIREFOX_E2E=1 MOBILE_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$browser" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line reader-smoke.spec.ts -g 'dismisses reader panels'
done
```
