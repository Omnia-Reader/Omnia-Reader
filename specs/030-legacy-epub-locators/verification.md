# Legacy EPUB locator replay

Sprint issue [#52](https://github.com/Omnia-Reader/Omnia-Reader/issues/52).

The old reader was built from `ffbc856f5b464a7d1ffd0b06820409f1cbbcb78c`,
the parent of the inline-frame change `964ab54`. The two trees use the
same dependency lockfile as the current checkout. The capture verified
the old frame used a blob URL. It imported the synthetic EPUB, opened
Chapter Two via the TOC, added a bookmark, and selected “second EPUB
fixture chapter” for a bluish-green underline and “Legacy EPUB note”.
Then it read the application's `progress`, `bookmarks`, and `annotations`
stores. The captured files are under
`apps/omnia-reader-e2e/src/fixtures/legacy-epub/`.

- Fixture EPUB SHA-256 `246c2e948815e8e146029147a900e69a5088697f5feef0d3d0e46c8160a66f9b`.
- Captured records SHA-256 `ca6e15d0da002e8bff217b35190079f98248e2d7ef6353182c97516fa8162131`.
- Historical build `browser/ngsw.json` SHA-256 `8564b7e18a9a814b9c3a33dae5ce52de2eec25d0f5f3315c8eefafb848a5f423`.
- Replay build from `8129ae7`, `browser/ngsw.json` SHA-256 `e45774debab8ffbeb11d53aa14a9f9771d9bcfd8d5ca09ca81c1daaa8c2b3113`.

The replay imports the exact bytes into a fresh browser profile and seeds
the captured records before opening the book. Chromium, Firefox, and
WebKit each resumed Chapter Two in a sandboxed inline frame. The CSS
highlight contained the exact quote with an underline, and the note
reopened. The saved bookmark returned from Chapter One to Chapter Two.
The test exercised a legacy storage snapshot rather than the backup
import path. The commit containing this record changes only fixtures,
tests, and the specification.

Linux x86_64, Node 26.15.0, locked Playwright 1.66 browsers. Each final replay
passed with zero retries. The first local replay used a PDF annotation
selector; it was corrected to check the EPUB note marker and CSS highlight
range. No product patch was needed.

Run the historical build in an archive of the baseline commit with its
locked dependencies available:

```bash
NX_DAEMON=false NX_ISOLATE_PLUGINS=false NX_TUI=false npx nx build omnia-reader --configuration production --outputPath=dist/apps/omnia-legacy-inline --skip-nx-cache --outputStyle=static
```

With the current production preview running:

```bash
node tools/serve-built-app.mjs dist/apps/omnia-fixed-layout-settings/browser 4443
for browser in chromium firefox webkit; do
  BASE_URL=http://localhost:4443 FIREFOX_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$browser" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line legacy-epub-locators.spec.ts
done
```
