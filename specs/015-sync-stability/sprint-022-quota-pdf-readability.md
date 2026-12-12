# Read the recovered PDF after a quota failure

Refs #71, #89. Follow-up to [quota recovery](sprint-022-quota-recovery.md).

## Expected outcome

The healthy PDF remains readable after an EPUB import fails. Replacement
and backup restore also produce a readable PDF after retry. The initial page
counter alone cannot demonstrate that the worker can render the book.

## Plan

Use the existing storage journeys and the keyboard to open the two-page
fixture. Keep the initial page assertion, navigate to the second page and
require the new page counter, visible canvas and exact fixture text. Keep the
canonical inventory comparisons, retry assertions and browser error checks.
Run all three journeys with a single worker, zero retries and fresh profiles.

## Separate rapid-exit risk

The [WebKit shard report](../020-dev-verification/sprint-022-browser-shards.md)
records a console error on a quick exit from PDF reading. To probe that path,
use the original storage test at `433999eb918a711c06deb82f67dbe45649ddd224`.
In the healthy-library case go back immediately after the Page 1 of 2 status,
before interacting with the PDF. Keep console and page error capture active
through the retry. This race is intermittent.

In the pinned PDF.js 6.2.108 viewer, `setDocument` starts eager page requests
after a page renders or the hidden-view fallback fires. `resetDocument` clears
the viewer and destroys the loading task. A pending page request can then
reject with `Unable to get page 2 to initialize viewer Error: Transport destroyed`.
Clearing the viewer also removes page views used by successful callbacks.
Waiting unconditionally for `pagesPromise` could block an exit before the
first paint. Waiting only for requests already in flight can miss subsequent
batches. This change leaves the production lifecycle and fetch policy intact.
The readability scenarios do not establish that rapid exit is safe or prove
the absence of retained resources.

## Local verification

Linux x86_64, Node 26.15.0, Playwright 1.66.0. Isolate an archive of
`433999eb918a711c06deb82f67dbe45649ddd224` with the locked dependencies
and only the modified storage test. Its SHA-256 is
`7699dc9bf89d8d893df0d9642c6c4f0d66e3b75461b8562f3871da8ef52d18e7`.
Use an isolated disk-backed `TMPDIR`, `NX_WORKSPACE_DATA_DIRECTORY` and
`NX_CACHE_DIRECTORY`. The production build passed with a 706.07 kB initial
bundle above the 500 kB warning threshold. The production `ngsw.json` SHA-256
is `2e1503bd300e1e4666af1d51fc100f9f1cdd9b0f83d4bf802b6c25964000e190`.

```bash
here=$(dirname "$PWD") # Run from the isolated workspace beneath the evidence directory.
export NX_DAEMON=false NX_ISOLATE_PLUGINS=false NX_TUI=false
node node_modules/.bin/nx build omnia-reader --configuration production --skip-nx-cache --outputStyle=static
node node_modules/.bin/nx lint omnia-reader-e2e --skip-nx-cache --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-reader/browser 4496 &
preview=$!
trap 'kill "$preview"' EXIT
export BASE_URL=http://127.0.0.1:4496 FIREFOX_E2E=1
export PLAYWRIGHT_JSON_OUTPUT_NAME="$here/results.json"
node node_modules/.bin/playwright test --config apps/omnia-reader-e2e/playwright.config.ts \
  --project=webkit --project=chromium --project=firefox --workers=1 --retries=0 \
  --trace=retain-on-failure --output="$here/results" --reporter=line,json storage.spec.ts \
  -g 'healthy library after a quota|replacement exceeds quota|backup restore exceeds quota'
```

E2E lint passed. All nine cases passed on the first attempt in 4.5 minutes,
three each in Chromium, Firefox and WebKit. Each read the second page and
reported no unexpected console errors or page exceptions. This verifies
injected write failures. [Actual Chromium quota exhaustion](../001-multi-format-books/sprint-022-real-quota.md)
has separate evidence. No native or physical-device checks ran here.
