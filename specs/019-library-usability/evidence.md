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

## Browser checks still open

The whole Chromium/WebKit invocation was stopped after repeated WebKit
timeouts under sustained host load. Chromium identified old menu locators in
the exact-source replacement cases. Both wrong-source cases and cancellation
then passed together in an isolated Chromium run.

The accessibility test now separates reading progress and view controls from
recovery and removal. Both checks passed on Chromium and E2E lint passed.
Standalone WebKit timed out before the EPUB progress control appeared and
while waiting for the visible recovery menu trigger to become stable. Neither
run reported an axe violation before its timeout. The full browser gate remains
open. These timeouts do not establish whether the same journeys are reliable
in the CI environment.
