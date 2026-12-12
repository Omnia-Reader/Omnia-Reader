# Fixed-layout EPUB settings verification

Sprint issue [#51](https://github.com/Omnia-Reader/Omnia-Reader/issues/51).
The Chromium regression on `d1b2d38` found an empty accessible description
on Page presentation even though the fixed-layout note was visible.

On the build from the commit containing this record, Chromium, Firefox,
and WebKit verified the description, both presentation choices, and
keyboard focus. The existing RTL page navigation and safe-link checks
also passed in each case with zero retries. The shell unit test checked
the fixed-layout description and association and their absence for a
reflowable EPUB. All 224 app unit tests and both lint targets passed.

Linux x86_64, Node 26.15.0, locked Playwright 1.66 browsers. Manual assistive
technology was unverified in this scenario. The production preview's
`browser/ngsw.json` SHA-256 was
`e45774debab8ffbeb11d53aa14a9f9771d9bcfd8d5ca09ca81c1daaa8c2b3113`.

```bash
NX_DAEMON=false NX_ISOLATE_PLUGINS=false NX_TUI=false npx nx run-many -t test,lint -p omnia-reader,omnia-reader-e2e --parallel=2 --outputStyle=static
npx nx build omnia-reader --configuration production --outputPath=dist/apps/omnia-fixed-layout-settings --skip-nx-cache --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-fixed-layout-settings/browser 4440
```

With the preview running:

```bash
for browser in chromium firefox webkit; do
  BASE_URL=http://localhost:4440 FIREFOX_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$browser" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line example.spec.ts -g 'preserves fixed-layout EPUB pages'
done
```
