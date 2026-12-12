# Settled reader location announcements

Sprint issue [#50](https://github.com/Omnia-Reader/Omnia-Reader/issues/50).
The baseline application from `a11ddf0` displayed the page count without
a dedicated settled-location status. The new Chromium cases reproduced
that gap. An early post-change test used an anchored pattern that failed
to allow template whitespace; the final test verifies the status role and
normalizes the text.

The production build from the commit containing this record announced one
final PDF location after four rapid input events. It announced the EPUB
page within its section together with overall book progress and kept
keyboard focus on the active control. The visible page indicator remained
available as a description without its own live announcement. The app
unit test verified that an outstanding announcement does not fire after
reader teardown.

Six cases passed in each of Chromium, Firefox, and WebKit with zero
retries, including the two announcement cases, both progress directions,
and existing reader page navigation. All 224 app unit tests and both lint
targets passed. Automated checks verified DOM status semantics and
announced text. Manual screen reader verification remains pending under
[#9](https://github.com/Omnia-Reader/Omnia-Reader/issues/9).

Linux x86_64, Node 26.15.0, locked Playwright 1.66 browsers. The production
preview's `browser/ngsw.json` SHA-256 was
`d98365a44bad61efe048e65b24b5587e3a6d31411050bf0fea7b2b4024ff3dda`.
The build passed with a 631.51 kB initial bundle warning.

```bash
NX_DAEMON=false NX_ISOLATE_PLUGINS=false NX_TUI=false npx nx run-many -t test,lint -p omnia-reader,omnia-reader-e2e --parallel=2 --outputStyle=static
npx nx build omnia-reader --configuration production --outputPath=dist/apps/omnia-reader-location-announcements --skip-nx-cache --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-reader-location-announcements/browser 4441
```

With the preview running:

```bash
for browser in chromium firefox webkit; do
  BASE_URL=http://localhost:4441 FIREFOX_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$browser" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line reader-location-announcements.spec.ts reader-progress-directions.spec.ts reader-smoke.spec.ts -g 'announces only|announces EPUB|progress navigation in a|shows PDF location|exposes page navigation'
done
```
