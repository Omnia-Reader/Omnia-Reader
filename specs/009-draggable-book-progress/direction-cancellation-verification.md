# Progress in LTR and RTL EPUBs

Sprint issue [#49](https://github.com/Omnia-Reader/Omnia-Reader/issues/49).
Both final cases passed in Chromium, Firefox, and WebKit with zero retries.
The test moves a real mouse pointer along the progress rail, moves to the
book boundaries with Home and End, and delivers a synthetic touch pointer
cancel on a chapter milestone. The accepted seek settles, stale movement
and pointer-up leave the position intact, and Home remains usable.

The first assertion compared an in-flight range value with the final CFI
position. The final regression waits for the seek to settle and allows
fixed-layout EPUB page snapping. The existing top-level milestone regression
also passed on all three engines. No product behavior changed in this commit.
The application preview was built from `a11ddf0` on Linux x86_64 with Node
26.15.0 and the locked Playwright 1.66 browsers. Physical touch input was not
exercised. The preview's `browser/ngsw.json` SHA-256 was
`4cf6a0b8a3edcd017b01854d54d75f1161b42138bed0117d68467275713c6d37`.

```bash
node tools/serve-built-app.mjs dist/apps/omnia-reader-search-feedback/browser 4438
```

With the preview running:

```bash
for browser in chromium firefox webkit; do
  BASE_URL=http://localhost:4438 FIREFOX_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$browser" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line reader-progress-directions.spec.ts example.spec.ts -g 'progress navigation in a|scrubs and exposes every top-level milestone'
done
```
