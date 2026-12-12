# Reader open-state verification

Sprint issue [#42](https://github.com/Omnia-Reader/Omnia-Reader/issues/42).
The baseline application from `bc1430e` lacked a loading status role and an
unavailable heading. The new Chromium cases reproduced both gaps. The
protected PDF already opened a focused password prompt.

On the production build from the commit containing this record, Chromium,
Firefox, and WebKit each passed the three cases with zero retries. A delayed
PDF worker request exposed the loading status. Aborting that request showed
a display failure, and returning to the library let the PDF reopen after
the worker request was restored. Removing the exact bytes triggered a
separate unavailable heading with the existing recovery advice. The
password dialog received focus, hid the loading status while active, and
opened the PDF after unlocking. An application unit test also simulated
a renderer mount failure and a missing source.

All eight Chromium offline cases passed. The application passed 223 unit
tests and both lint targets. Linux x86_64, Node 26.15.0, locked Playwright
1.66 browsers. Native dialogs and manual assistive technology remained
unverified by these cases. The build passed with a 631.35 kB initial bundle
warning. The preview `browser/ngsw.json` SHA-256 was
`302db8898d3ed1a2a4fbb0cb814b23863718c8115e99a7029e7bd89aaf50147e`.

```bash
NX_DAEMON=false NX_ISOLATE_PLUGINS=false NX_TUI=false npx nx run-many -t test,lint -p omnia-reader,omnia-reader-e2e --parallel=2 --outputStyle=static
npx nx build omnia-reader --configuration production --outputPath=dist/apps/omnia-reader-open-states --skip-nx-cache --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-reader-open-states/browser 4426
```

With the preview running:

```bash
for browser in chromium firefox webkit; do
  BASE_URL=http://localhost:4426 FIREFOX_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$browser" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line reader-open-states.spec.ts
done
BASE_URL=http://localhost:4426 PWA_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project=chromium --workers=1 --retries=0 --trace=retain-on-failure --reporter=line offline.spec.ts
```
