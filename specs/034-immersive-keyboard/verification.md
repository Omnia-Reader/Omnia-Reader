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
