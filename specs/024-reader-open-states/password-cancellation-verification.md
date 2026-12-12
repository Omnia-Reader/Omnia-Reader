# Protected PDF cancellation verification

Sprint issue [#55](https://github.com/Omnia-Reader/Omnia-Reader/issues/55).
With the baseline `8129ae7` build, the new Chromium regression observed the
password cancellation message and hidden publication viewport, but Return to
library never received focus.

The production preview from the source in this commit passed nine cases
without retries (three each in Chromium, Firefox, and WebKit). The new case
checks keyboard cancellation with a draft password, focus on Return to
library, focus on the same book after following the link, an empty password
field on reopen, a visible alert and password focus after an incorrect
submission, and the first page after the correct password.

Linux x86_64, Node 26.15.0, locked Playwright 1.66 browsers. Native bundle and
manual assistive technology were outside this desktop browser run.
The preview's `browser/ngsw.json` SHA-256 was
`bc6b206e7cfce20b3c6cae40b9fd8665ee5f656ff7bf65d99b4faa5c907dd3e6`.

```bash
npx nx run-many -t test,lint -p omnia-reader,omnia-reader-e2e --parallel=2 --outputStyle=static
npx nx build omnia-reader --configuration production --outputPath=dist/apps/omnia-pdf-password-cancellation --skip-nx-cache --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-pdf-password-cancellation/browser 4446
```

With the preview running:

```bash
for browser in chromium firefox webkit; do
  BASE_URL=http://localhost:4446 FIREFOX_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$browser" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line reader-open-states.spec.ts example.spec.ts -g 'cancels protected PDF|focused password challenge|opens an encrypted PDF'
done
```
