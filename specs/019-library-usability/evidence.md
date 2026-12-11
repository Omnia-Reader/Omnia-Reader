# Verification evidence

Node v26.5.0. The baseline application suite had 198 passing tests.

The targeted regression run before implementation failed four tests: initial
read failure presented an empty state, one cover error blocked the library, a
late read replaced a newer result, and two concurrent imports both classified
the same edition as added. Command:

```sh
NX_DAEMON=false npx nx test omnia-reader \
  --include='**/library-page.component.spec.ts' \
  --include='**/publication-import.service.spec.ts' --skip-nx-cache
```

The sprint adds regressions for subsequent refresh failure, import picker
re-entry, mixed batch progress, keyboard navigation, and format-menu focus and
reflow. The first Chromium smoke run passed all four scenarios. A later mobile
WebKit pass reproduced Shift+Tab skipping navigation links in the original
drawer implementation. Another test loaded HTML in place of a lazy JS chunk
while a concurrent build replaced its output. Final acceptance must use a
stable artifact and the revised drawer.

Credentialed synchronization, packaged hosts and physical devices were outside
the local browser run. The formal multi-format usability study is a separate
release gate.

- The final application unit and lint command
  `NX_DAEMON=false npx nx run-many -t test lint -p omnia-reader omnia-reader-e2e --parallel=2`
  passed with 204 app tests.
- The Firefox, mobile Chromium and mobile WebKit critical matrix passed all
  12 checks, including drawer focus wrapping, responsive menu controls at
  360 px and 200% zoom, and EPUB/PDF bookmark persistence and resume.
- `PWA_E2E=1` with `offline.spec.ts --project=chromium --workers=1` passed
  all seven checks against a separately served production build. The monitor
  ignores the exact, expected scriptless-sandbox enforcement message and
  continues to fail on other console and page errors.
- The visual browser walkthrough covered a mixed import, the retry entry
  point, the format menu, and PDF page 2 after reopening. It showed that
  error spacing and the search placeholder needed tightening on narrow screens.
  This was a fixture-based walkthrough rather than participant evidence.

## Earlier browser attempts

The whole Chromium/WebKit invocation was stopped after repeated WebKit
timeouts under sustained host load. Chromium identified old menu locators in
the exact-source replacement cases. Both wrong-source cases and cancellation
then passed together in an isolated Chromium run.

The accessibility test now separates reading progress and view controls from
recovery and removal. Both checks passed on Chromium and E2E lint passed.
Standalone WebKit timed out before the EPUB progress control appeared and
while waiting for the visible recovery menu trigger to become stable. Neither
run reported an axe violation before its timeout. Those runs did not close the
browser gate and did not establish how the journeys would behave in CI.

## WebKit comparison

At a lower host load, a production build of pre-sprint commit `87ead6e`
from a Git archive and the sprint production build were served on separate
loopback ports. Both used the same locked npm dependencies. The Playwright
WebKit project used one worker with retries disabled.

- The same `reader-smoke.spec.ts` EPUB import, bookmark and resume journey
  passed on the pre-sprint build in 24.2s and on the sprint build in 23.7s.
- The pre-sprint combined library accessibility test passed in 29.2s.
  Both split library accessibility tests passed on the sprint build in 41.8s
  total without axe violations.

The original timeout did not reproduce in this comparison. The timings are
single runs with changing host load, so they do not establish a performance
trend. The complete matrix below extends this focused comparison.

## Browser matrix and isolated reruns

The full production-browser run used the same immutable sprint build as the
comparison. It exercised the default Chromium and WebKit projects with two
workers and retries disabled:

```sh
BASE_URL=http://localhost:4323 npx playwright test \
  --config apps/omnia-reader-e2e/playwright.config.ts \
  --project=chromium --project=webkit --workers=2 --retries=0
```

The matrix finished in 28.6 minutes with 169 passes, 51 skips and two WebKit
timeouts. Chromium had 86 passes and 25 skips. WebKit had 83 passes, 26 skips
and both timeouts. The skipped cases were outside the default matrix, including
opt-in provider and environment-specific scenarios.

Both outstanding cases passed against that same artifact with one WebKit worker
and retries disabled in 1.3 minutes total:

```sh
BASE_URL=http://localhost:4324 npx playwright test \
  --config apps/omnia-reader-e2e/playwright.config.ts \
  --project=webkit --workers=1 --retries=0 \
  epub-selection.spec.ts reader-smoke.spec.ts \
  --grep 'keeps a highlight while underlining|imports, bookmarks and resumes a local EPUB'
```

The EPUB selection case now uses a 90-second overall budget for the complete
import, accessibility and annotation sequence. Individual assertions retain
their original limits. The smoke case passed with its original limits. All 171
enabled Chromium and WebKit cases passed across these runs. Final E2E lint
passed with `NX_DAEMON=false npx nx lint omnia-reader-e2e --skip-nx-cache`.
