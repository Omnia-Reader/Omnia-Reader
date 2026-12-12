# Immersive keyboard verification

Refs #60.

Chromium reproduced a focused toolbar reveal control with computed opacity
zero on the 9c99eec build. The fix adds its visible focus outline and
reveals the toolbar when focus returns from the shortcut dialog.

The production preview passed the existing PDF and EPUB reader journeys
in Chromium, Firefox, and WebKit, six cases with zero retries. The EPUB
case now enters immersive mode with Enter, checks reader focus, uses Tab
to reveal controls with a visible outline, opens shortcut hints, closes
them with Escape, checks returned focus and toolbar accessibility, and
exits with Enter. The fullscreen API is simulated by the existing test
helper. Native fullscreen and manual mobile assistive technology remain
pending. Android and TalkBack are deferred.

All 224 app unit tests and app/E2E lint passed. The existing app lint
warning and production initial bundle warning remain. Linux x86_64,
Node 26.15.0, locked Playwright 1.66 browsers. Preview ngsw.json SHA-256
7cc36398bda7f9b99070d2f56f253f6cc4208b42ecefdf113b019b38110425cf.

Commands run with the production preview served on port 4453:

```bash
npx nx run-many -t test,lint -p omnia-reader,omnia-reader-e2e --parallel=2 --outputStyle=static
npx nx build omnia-reader --configuration production --outputPath=dist/apps/omnia-immersive-keyboard --skip-nx-cache --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-immersive-keyboard/browser 4453
for browser in chromium firefox webkit; do
  BASE_URL=http://localhost:4453 FIREFOX_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$browser" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line example.spec.ts -g 'reads, and resumes a PDF|navigates chapters, and blocks'
done
```

## Mixed pointer and keyboard input (#60)

On top of 4669f02c5b2ed6cdce7191fcd8be1432cf939267 the new regression
failed on the original code (223 passed, one failed). Moving the pointer
off the toolbar hid it from accessibility APIs while its control still had
focus. Passive pointer movement now preserves it. Explicit dismissal moves
focus to the reader. The app suite passed 224/224, production build and
lint passed. The preview's ngsw.json SHA-256 was
`b9d5b99ee8337fcd3eaa661b6821b3f2737faa93247a1d5713a48612e018f9eb`.

Linux x64, Node 26.15.0, Playwright 1.66, one worker, zero retries.
The first full journey passed on Chromium. Firefox timed out later at
annotation dismissal and WebKit timed out during import. With temporary
profiles on tmpfs, Chromium and Firefox completed the entire journey and
WebKit passed the focus and exit checks before the 120-second deadline
expired at a later underline action. A separate WebKit run without tracing
timed out at the initial import. The local mixed-input assertions ran
successfully on each engine. Full WebKit acceptance requires a clean run.
Mobile assistive technology and manual native fullscreen remain pending.

```bash
node node_modules/.bin/nx test omnia-reader --skip-nx-cache --outputStyle=static
node node_modules/.bin/nx build omnia-reader --configuration production --outputPath=dist/apps/omnia-60-focus --skip-nx-cache --outputStyle=static
node node_modules/.bin/nx run-many -t lint -p omnia-reader omnia-reader-e2e --parallel=1 --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-60-focus/browser 4497
# In another terminal, with the locked browsers available
TMPDIR=/dev/shm FIREFOX_E2E=1 BASE_URL=http://localhost:4497 PLAYWRIGHT_JSON_OUTPUT_NAME=$PWD/dist/omnia60-repeat.json PLAYWRIGHT_BROWSERS_PATH=/tmp/omnia-playwright-166 PLAYWRIGHT_HTML_OPEN=never node node_modules/.bin/playwright test -c apps/omnia-reader-e2e/playwright.config.ts example.spec.ts --grep "imports an EPUB, navigates chapters, and blocks publication scripts" --project=chromium --project=firefox --project=webkit --workers=1 --retries=0 --trace=retain-on-failure --output=dist/omnia60-repeat-results --reporter=line,json
```

### WebKit follow-up

The complete WebKit EPUB journey subsequently passed in 1.2 minutes with
zero retries and the original 120-second deadline on the [isolated production
preview](../001-multi-format-books/sprint-022-real-quota.md#committed-production-build-confirmation)
of 433999eb918a711c06deb82f67dbe45649ddd224. No assertion was relaxed.

```bash
BASE_URL=http://127.0.0.1:4502 PLAYWRIGHT_BROWSERS_PATH=/tmp/omnia-playwright-166 node node_modules/.bin/playwright test -c apps/omnia-reader-e2e/playwright.config.ts example.spec.ts --grep "imports an EPUB, navigates chapters, and blocks publication scripts" --project=webkit --workers=1 --retries=0 --trace=off --output=dist/issue71/433-webkit --reporter=line
```
