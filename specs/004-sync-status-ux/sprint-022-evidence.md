# Sprint #8 interruption and recovery evidence

Base dependency candidate: `9f5c0b7d063be027dd346fa895abb6c55a6502c6`.
Changes are recorded in the accompanying sync-recovery commit on
`fix/first-release-reliability`.

Interrupted toolbar descriptions now identify the known destination and queued
book/reading work; the accessible name includes the recovery guidance. Cancelled
sync no longer falls back to a stale last-success description. Settings exposes
Resume sync through the existing guarded immediate-retry handler and retains
the pending count. Active/cancelling descriptions reflect their actual state.

The strengthened revoked-session browser test additionally reproduced a stale
ready toolbar while settings requested reconnection. HTTP 401 handling now
forces the existing shared readiness refresh. Its generation guard suppresses
older in-flight results; no provider/session or journal contract changed.

## Verification

Node 26.15.0; Nx daemon/plugin isolation/TUI disabled; cache bypassed. Nx used
the isolated `/tmp/omnia-sprint-nx-data` directory with host access because
the filesystem sandbox remaps its parent ownership.

- Before implementation, the three interrupted-toolbar regressions and missing
  Resume action failed: 4 failed, 44 passed
  (`/tmp/omnia-sprint-sync-red.log`). An existing exact-label assertion then
  exposed the need for an active-sync description; the corrected focused
  navigation/settings suite passed all 48 tests.
- `node node_modules/.bin/nx test omnia-reader --watch=false --include='**/navigation.component.spec.ts' --include='**/sync-settings-page.component.spec.ts' --include='**/sync-connection-status.service.spec.ts' --skip-nx-cache --outputStyle=static`
  passed **54 tests** after the HTTP 401 follow-up. Log:
  `/tmp/omnia-sprint-sync-green3.log`.
- `node node_modules/.bin/nx run-many -t lint -p omnia-reader omnia-reader-e2e --parallel=2 --skip-nx-cache --outputStyle=static`
  passed, retaining the existing unrelated non-null assertion warning.
  Log: `/tmp/omnia-sprint-sync-lint3.log`.
- `node node_modules/.bin/nx build omnia-reader --configuration production --skip-nx-cache --outputStyle=static`
  passed. The initial bundle retains the warning threshold overrun; the error
  budget passes. Log: `/tmp/omnia-sprint-sync-build3.log`.

Browser runs used the matching Playwright binaries at
`/tmp/omnia-playwright-166`, a dedicated production preview, one worker, zero
retries, and retained failure traces:

```sh
FIREFOX_E2E=1 REMOTE_SYNC_E2E=1 BASE_URL=http://localhost:4389 \
PLAYWRIGHT_BROWSERS_PATH=/tmp/omnia-playwright-166 \
node node_modules/.bin/playwright test \
  -c apps/omnia-reader-e2e/playwright.config.ts \
  --project=chromium --project=firefox --project=webkit \
  --workers=1 --retries=0 --trace=retain-on-failure --reporter=line \
  --max-failures=1 sync.spec.ts \
  --grep 'status and setup one click|authorization is revoked|cancels an automatic|automatic recovery while offline'
```

**12 passed**. The same browser options with `sync-accessibility.spec.ts
reader-smoke.spec.ts library-navigation.spec.ts` passed **15 cases**. Both
results are in `/tmp/omnia-sprint-sync-browser.log`.

The added global revoked-session assertion then failed before the refresh fix;
its log and trace remain at `/tmp/omnia-sprint-expired-browser.log` and
`/tmp/omnia-sprint-expired-traces`. After the final production rebuild, the same
three-browser command with `BASE_URL=http://localhost:4391`,
`--output=/tmp/omnia-sprint-expired-traces2`, and only
`sync.spec.ts --grep 'authorization is revoked'` passed **3 cases**. Log:
`/tmp/omnia-sprint-expired-browser2.log`.

Review confirmed that readiness still takes precedence over stale success,
Resume is offered only for a configured destination and uses the existing
busy guards, and the 401 refresh cannot publish an older generation over a
newer state. These tests use simulated providers. No live credentials, manual
screen reader, or native/Android runtime result is claimed; those remain
separate gates. The additional whole-E2E TypeScript check has the unchanged
baseline diagnostics recorded with the library recovery evidence.
