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

# Sprint #7 recovery follow-up (2026-12-11)

Base candidate: `9f5c0b7d063be027dd346fa895abb6c55a6502c6`; the following
changes are recorded in the accompanying recovery commit.

A healthy card could discover missing bytes on open and expose local replacement
without probing for a synchronized copy. `readFormat` now marks the unavailable
state for rendering and uses the existing guarded exact-copy probe. Local
replacement, repository validation, and provider credential boundaries are
unchanged.

The new component regression failed before implementation (41 passed, one
failed at the absent download action), then all 42 library component tests
passed. Commands used Node 26.15.0, `NX_DAEMON=false`,
`NX_ISOLATE_PLUGINS=false`, `NX_TUI=false`, and an isolated
`NX_WORKSPACE_DATA_DIRECTORY=/tmp/omnia-sprint-nx-data`:

- `node node_modules/.bin/nx test omnia-reader --watch=false --include='**/library-page.component.spec.ts' --skip-nx-cache --outputStyle=static`
  — 42 passed; red/green logs at `/tmp/omnia-sprint-recovery-{red,green}.log`.
- `node node_modules/.bin/nx run-many -t test lint -p omnia-reader omnia-reader-e2e --parallel=2 --skip-nx-cache --outputStyle=static`
  — app tests 205 passed; both lint targets passed with one existing unrelated
  non-null assertion warning. Log: `/tmp/omnia-sprint-recovery-checks.log`.
- `node node_modules/.bin/nx build omnia-reader --configuration production --skip-nx-cache --outputStyle=static`
  — passed; initial bundle 650.15 kB exceeds the 500 kB warning threshold but
  remains within the 1 MB error budget. Log: `/tmp/omnia-sprint-recovery-build.log`.

The filesystem sandbox remaps `/tmp` ownership, which Nx rejects as an unsafe
cache directory. The above Nx checks passed with host access; this is an
environment boundary, not a passing sandbox run. Direct ESLint must run from
`apps/omnia-reader-e2e` to load that project's Playwright rules; running it from
the repository root produced missing-rule diagnostics. The project-scoped
rerun passed (`/tmp/omnia-sprint-recovery-e2e-lint2.log`).

An extra `node node_modules/typescript/bin/tsc --noEmit -p
apps/omnia-reader-e2e/tsconfig.json` reports 17 existing diagnostics. A compiler
host comparison using both changed browser files from `HEAD` reproduced the
same 17 messages with no new diagnostics
(`/tmp/omnia-sprint-recovery-type-comparison.log`). This extra gate is not
reported as passing.

Browser verification adds focus assertions after cancellation, wrong-source
rejection, and successful replacement. A separate public-UI journey saves PDF
page-two progress and a highlighted note, rejects a different edition, restores
the exact copy, compares the nonempty persisted records, and reopens the saved
page and note. Results are recorded below.

`PLAYWRIGHT_BROWSERS_PATH=/tmp/omnia-playwright-166 FIREFOX_E2E=1
REMOTE_SYNC_E2E=1 BASE_URL=http://localhost:4391 node
node_modules/.bin/playwright test -c apps/omnia-reader-e2e/playwright.config.ts
--project=chromium --project=firefox --project=webkit --workers=1 --retries=0
--trace=retain-on-failure --reporter=line --max-failures=1
--output=/tmp/omnia-sprint-nonempty-traces example.spec.ts --grep
'preserves saved progress and notes'` passed all three browser cases against
the production build served by `tools/serve-built-app.mjs`.
Log: `/tmp/omnia-sprint-nonempty-browser.log`.

The six recovery cases (local replacement success, cancellation, wrong digest,
wrong format, interrupted synchronized download, and corrupt synchronized
bytes) passed in all three engines: **18 passed**, one worker, zero retries.
Command: the same Playwright invocation above with `BASE_URL=http://localhost:4389`,
`example.spec.ts storage.spec.ts sync.spec.ts --grep 'unavailable exact
source|cancels exact-source|wrong-digest PDF replacement|disguised as a PDF
replacement|interrupted exact synchronized-source|corrupted synchronized source'`.
The focused Chromium PWA run with `PWA_E2E=1`, `offline.spec.ts --grep
'exact-source replacement'` passed **1 test**, including offline cold restart.
Log: `/tmp/omnia-sprint-recovery-browser2.log`.

The first browser attempt exposed an incorrect helper import in the new test,
not a product failure; it is retained in `/tmp/omnia-sprint-recovery-browser.log`.
The corrected helper uses the existing format badge locator.

Review found no remaining defect in the changed open-failure path: the existing
remote probe suppresses stale card/availability results and treats provider
failure as unavailable recovery; the local replacement action stays usable.
No credentialed provider, native, physical-device, or manual screen-reader
acceptance is claimed by these deterministic browser tests.
