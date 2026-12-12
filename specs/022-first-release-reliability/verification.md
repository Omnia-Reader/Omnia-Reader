# Sprint implementation evidence

## T001 — dependency candidate and branch closure

Candidate: `9f5c0b7d063be027dd346fa895abb6c55a6502c6`.

The pending work was reviewed and preserved in separate commits:
`ffbc856` (browser tooling), `964ab54` (reader/accessibility/harness),
`cabfe17` (Node provenance regression), `8f2e096` (planning/evidence), and
`9f5c0b7` (Linux desktop registration dependency). The dependency plan is now
published at `specs/021-dependency-refresh/plan.md` in that candidate; the
original issue's local-only caveat is historical.

After the candidate Verify run succeeded, local and remote `dev` and `main`
were fast-forwarded to the candidate. The upgrade branch was deleted locally
and remotely. `git status --short --branch` reports clean `dev`; `git
ls-remote --heads origin` confirms both shared branches at the candidate and
no upgrade branch. Rechecked on 2026-12-11.

## T002 — hosted candidate verification

Exact-candidate [Verify run 48868666921](https://github.com/Omnia-Reader/Omnia-Reader/actions/runs/48868666921)
completed successfully, attempt 2. Web/gateway/release checks, both Chromium
and WebKit shards, Firefox critical journeys, mobile browser journeys,
Chromium PWA/performance, Linux packaged lifecycle, Windows/macOS bundles,
and Android debug packages passed. The macOS first attempt could not acquire
a hosted ARM64 runner; only that job was rerun on the same SHA. Conditional
PR convergence and three-consecutive dispatch jobs were skipped by event;
this does not complete T012.

The earlier candidate's [first failing run 48865881958](https://github.com/Omnia-Reader/Omnia-Reader/actions/runs/48865881958)
and logs remain identified in the dependency plan: Linux lacked
`update-desktop-database` (fixed in `9f5c0b7`); Android dependency downloads
received Maven Central HTTP 429. Those failures are not counted as passes.

The subsequent [main run 48874987036](https://github.com/Omnia-Reader/Omnia-Reader/actions/runs/48874987036)
also succeeded on the exact candidate. The independent [dev run 48874986627](https://github.com/Omnia-Reader/Omnia-Reader/actions/runs/48874986627)
hit Maven Central HTTP 429 fetching Kotlin 2.0.21; its first failure log is
retained at `/tmp/omnia-sprint-dev-android.log`. Command
`gh run rerun 48874986627 --job 150303758985` requested a same-SHA retry.
That additional retry subsequently completed successfully (attempt 2) on the
same SHA; the initial HTTP 429 remains recorded as a failure.

Verification commands: `gh run view <run-id> --json
headSha,status,conclusion,attempt,jobs`, plus `git ls-remote --heads origin`
and `git status --short --branch`. Local exact commands and focused browser
results remain in the dependency plan.

Bundle success does not establish clean Windows/macOS installed runtime or
physical Android acceptance. No mobile devices were returned by the device
inventory on 2026-12-11. At the user’s request, T003–T005 are deferred to the end of the backlog at
lowest priority and removed from the sprint milestone; they remain unverified.

## T006 — Debian package desktop journey

On candidate `9f5c0b7d063be027dd346fa895abb6c55a6502c6`, the Linux job
[150290372796](https://github.com/Omnia-Reader/Omnia-Reader/actions/runs/48868666921/job/150290372796)
passed `dbus-run-session -- xvfb-run -a npx nx run
omnia-reader-e2e:native-linux-package` on a fresh hosted Ubuntu x64 runner.
The tested package was `omnia-reader` version `0.1.0`, architecture `amd64`,
built in that job under `src-tauri/target/debug/bundle/deb/`.

The runner extracts the Debian package, installs its desktop entry into a
fresh isolated XDG profile, registers and verifies EPUB/PDF/protocol defaults,
and runs its packaged executable in WebKitGTK. Logs explicitly confirm PDF
startup and keyboard navigation, EPUB forwarding through `gio open`, exact
edition deep-link reopening, durable page-two progress and pending sync work,
and exact PDF resume after SIGKILL/relaunch. The first attempt failed because
`update-desktop-database` was missing; `9f5c0b7` adds its `desktop-file-utils`
package to the CI host setup. The corrected run passed every assertion.

Evidence was read using `gh api
repos/Omnia-Reader/Omnia-Reader/actions/jobs/150290372796/logs`; local copy:
`/tmp/omnia-sprint-linux-package.log`. This proves the package contents and
isolated desktop integration, not a system-wide `apt` installation, a signed
release bundle, or manual physical-desktop acceptance.

## T007 — library-copy recovery

Implemented and locally validated in `b71b78a` on
`fix/first-release-reliability`; shared-branch integration is pending.
A copy that disappears after the library loads now exposes synchronized
recovery after a failed open. Local replacement keeps the exact-source gate.
Focused regressions, nonempty page-two progress/note preservation, keyboard
focus, all three browsers, and offline PWA restart passed. Full commands,
counts, first failures, and the unchanged optional E2E type-check diagnostics
are in [the owning feature evidence](../019-library-usability/evidence.md).

## T008 — interrupted synchronization

Implemented in `2de99b6`: interrupted toolbar descriptions identify the known
destination and queued work; settings offers Resume sync after cancellation;
HTTP 401 refreshes shared readiness so the toolbar requests reconnection.
Final focused suites passed 54 tests, affected lint and production build passed,
and recovery/accessibility/browser checks passed across three engines. Exact
commands and the reproduced stale-ready defect are recorded in
[the owning evidence](../004-sync-status-ux/sprint-022-evidence.md).

## T009 — manual accessibility gate remains open

Keyboard focus and automated browser accessibility are covered by the recovery
changes. No desktop screen reader is configured here (`command -v orca`
returned no executable), so the required manual assistive-technology pass is
not claimed. Android/TalkBack is deferred by request.

[Desktop keyboard and screen-reader procedure](desktop-accessibility.md) covers the four required journeys and the immersive focus regression.

## T010 — contributor verification guide

Implemented in `e886a7b`: README links to
[the verification entrypoint](../../docs/verification.md), including exact Node,
browser and production-build preflight and local/full-stack/browser/PWA/native
recipes. Links, shell syntax and target names were validated; 12 three-browser
reader/navigation smoke cases passed. Scope and commands are in
[the owning evidence](../020-dev-verification/evidence.md).

T007, T008 and T010 remain open pending shared-branch integration through
[PR #101](https://github.com/Omnia-Reader/Omnia-Reader/pull/101). The seven deferred
platform issues have no milestone and carry the `priority: lowest` label;
their current execution positions are 94–100 in `issue-mapping.json`.

## T011 — deterministic hosted container verification

Implemented in `0b06a46`, corrected in `e452564` to install the smoke's required
`ripgrep` host dependency. Local exact-source smoke passed; the first hosted
failure was retained, then both corrected hosted container jobs passed with
image identities, security/cache, readiness, shutdown, and scoped cleanup.
Full commands, image IDs, first failure and hosted artifact links are in
[the owning evidence](../015-sync-stability/sprint-022-container-evidence.md).
[PR #102](https://github.com/Omnia-Reader/Omnia-Reader/pull/102) is ready for review;
the sprint issue remains open pending shared-branch integration.

## T015–T017 — staging unavailable

On 2026-12-11, repository environment, secret-name and variable-name inventories
were empty. The user confirmed that no staging environment is available and
requested that these gates remain pending. No credential values were requested
or inspected. HTTPS staging, live GitHub two/replacement-device acceptance,
and the staging Redis lifecycle gate remain unverified; independent work
continues.
