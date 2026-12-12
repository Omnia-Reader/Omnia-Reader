# Cancel a multi-file import

Issue [#23](https://github.com/Omnia-Reader/Omnia-Reader/issues/23). The initial
service regression on the previous candidate could not compile because there
was no cancellation action. With the change, the unit test pauses validation
for a file in the middle of a batch, requests cancellation, and then completes
that file. It verifies the first two outcomes remain, the waiting file never
reaches the repository, and the next batch can import it.

The library component test covers the control, the in-progress message and focus
return. The browser test holds the first fixture's hash, presses Enter on the
cancel button, then allows the active file to finish. It verifies keyboard
focus, the added and skipped rows, the count of skipped files, and the imported
PDF card. The interruption is at a file boundary. The active file finishes with
its normal success or failure result.

With Node 26.15.0 and Playwright 1.66.0, all 212 app unit tests, app and E2E lint,
and the production build passed. Chromium, Firefox, and WebKit each passed the
three existing mixed-import cases and the new keyboard cancellation scenario
with one worker and zero retries. The production build still prints the initial
budget warning. Packaged native and physical assistive technology were outside
this run.

```sh
npx nx run-many -t test lint -p omnia-reader omnia-reader-e2e --parallel=2 --skip-nx-cache --outputStyle=static
npx nx build omnia-reader --configuration production --outputPath=dist/apps/omnia-cancel-import --skip-nx-cache --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-cancel-import/browser 4399
```

Run against the production preview with each of `chromium`, `firefox`, and
`webkit` as `BROWSER`.

```sh
BASE_URL=http://localhost:4399 FIREFOX_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$BROWSER" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line library-navigation.spec.ts example.spec.ts -g 'cancels waiting imports|shows each mixed import outcome|reports exact-edition duplicate and mixed publication imports|reports repaired copies'
```
