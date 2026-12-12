# Slow reader-open cancellation verification

Sprint issue [#43](https://github.com/Omnia-Reader/Omnia-Reader/issues/43).
The baseline application from `f1d55b1` showed loading after a PDF worker or
EPUB resource request was held, but the loading view had no Return to library
action. Both Chromium scenarios reached the missing link before timing out.

On the build from the commit containing this record, Chromium, Firefox, and
WebKit each passed both cancellation scenarios and all three existing reader
open-state scenarios with zero retries. Returning during PDF startup focused
the original Resume PDF control and reopening resumed page 2. Returning
during EPUB startup aborted the intercepted cover request, focused the
original Read EPUB control, and allowed reopening. The Chromium offline
suite also passed all eight cases.

The PDF unit test verified that abort destroys the active loading task once.
The EPUB test verified a cancelled source read does not start the renderer.
The shell test verified that an engine delivered after route destruction
is closed without opening a publication. The app, reader-domain, reader-core,
reader-epub, and reader-pdf unit targets and all applicable lint targets
passed. Shared browser module loads or EPUB runtime preparation that cannot
be interrupted are allowed to settle before safe cleanup. Packaged apps,
physical devices, and manual assistive technology were not exercised.

Linux x86_64, Node 26.15.0, locked Playwright 1.66 browsers. The preview
`browser/ngsw.json` SHA-256 was
`e261f03095dc0619ec7ad330fd100c9fa8025351e79d3665391aef0077583553`.

```bash
NX_DAEMON=false NX_ISOLATE_PLUGINS=false NX_TUI=false npx nx run-many -t test,lint -p omnia-reader,omnia-reader-e2e,reader-domain,reader-core,reader-epub,reader-pdf --parallel=2 --outputStyle=static
npx nx build omnia-reader --configuration production --outputPath=dist/apps/omnia-reader-open-cancellation --skip-nx-cache --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-reader-open-cancellation/browser 4430
```

With the preview running:

```bash
for browser in chromium firefox webkit; do
  BASE_URL=http://localhost:4430 FIREFOX_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$browser" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line reader-open-cancellation.spec.ts reader-open-states.spec.ts
done
BASE_URL=http://localhost:4430 PWA_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project=chromium --workers=1 --retries=0 --trace=retain-on-failure --reporter=line offline.spec.ts
```
