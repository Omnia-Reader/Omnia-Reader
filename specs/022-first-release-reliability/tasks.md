# Tasks: First-release reliability

Sprint reference: `022-first-release-reliability`.

This publication backlog preserves the 100 ranked activities recovered from the approved planning conversation on 2026-12-11 (session `01a26592-629d-7503-983e-a5aec25d4aee`). See [approved activities](approved-activities.md). Task IDs are scoped to this sprint, not interchangeable with IDs in other specs.

Ranks 1–10 are the two-week commitment for two engineers; 11–20 are stretch; 21–100 remain unmilestoned backlog. Milestone due dates and assignees are unset. Rank is priority, not an assertion that all earlier tasks block later ones.

Before behavioral implementation, amend or create the owning feature's Spec Kit artifacts and follow its implementation, verification, and review skills. This sprint index does not replace existing specifications or relax release gates. GitHub and MEGA remain experimental until their applicable evidence is accepted. Platform, credential, device, and manual accessibility results must remain distinct from build or simulated evidence.

Publishing an issue does not complete its task. Complete the GitHub mapping before starting implementation.

## Execution-order override (2026-12-11)

The user deferred Windows/macOS hardware acceptance and Android target work.
T003, T004, T005, T014, T066, T076, and T091 now follow all other backlog work
at lowest priority, in that order, without milestones. T009 and T060 continue
for desktop; their Android/TalkBack portions are deferred. T076 remains open
as a combined desktop/Android profiling task. Historical rank and task IDs
remain unchanged; `issue-mapping.json` records current execution order.

## T001 — Sprint commitment

- [x] T001 Close the dependency-refresh branch

User outcome: Reviewers can identify and review an exact release candidate.

Acceptance criteria:

- Close the dependency-refresh branch. Review the working-tree changes, separate tooling, reader, and test-harness changes into reviewable commits, and identify the candidate by commit SHA.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/021-dependency-refresh/plan.md](../../specs/021-dependency-refresh/plan.md).

## T002 — Sprint commitment

- [x] T002 Run hosted verification on that candidate

User outcome: Readers receive a candidate that has passed the hosted browser and offline gates.

Acceptance criteria:

- Run hosted verification on that candidate. Require the existing `Verify` workflow, all three browser engines, and the Chromium PWA gate. Retain the report for the first failing attempt and track any rerun against the same SHA.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.

Prerequisites: [T001](#t001--sprint-commitment)

Existing scope/evidence: [specs/021-dependency-refresh/plan.md](../../specs/021-dependency-refresh/plan.md).

Completion evidence for T001–T002: [candidate verification](verification.md).

## T003 — Deferred platform acceptance (lowest priority)

- [ ] T003 Verify the Windows installer on a clean Windows x64 profile

User outcome: Windows readers can install, open and resume their books reliably.

Acceptance criteria:

- Verify the Windows installer on a clean Windows x64 profile. Install, open EPUB and PDF from the file manager, verify single-instance forwarding and exact resume, and record the installer identity and results.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.

Prerequisites: [T001](#t001--sprint-commitment)

Existing scope/evidence: [specs/021-dependency-refresh/plan.md](../../specs/021-dependency-refresh/plan.md).

## T004 — Deferred platform acceptance (lowest priority)

- [ ] T004 Verify the macOS bundle on Apple Silicon

User outcome: macOS readers can install, open and resume their books reliably.

Acceptance criteria:

- Verify the macOS bundle on Apple Silicon. Install on a clean profile, exercise Finder open-with and deep links, verify exact resume after relaunch, and record signing or Gatekeeper limitations separately from runtime results.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.

Prerequisites: [T001](#t001--sprint-commitment)

Existing scope/evidence: [specs/021-dependency-refresh/plan.md](../../specs/021-dependency-refresh/plan.md).

## T005 — Deferred platform acceptance (lowest priority)

- [ ] T005 Verify Android ARM64 on a device

User outcome: Android readers retain their reading position across a forced stop and offline restart.

Acceptance criteria:

- Verify Android ARM64 on a device. Install the candidate APK, import EPUB and PDF via the document picker and share sheet, exercise Back, then force-stop and reopen offline to verify exact resume. Record device, OS, WebView, ABI, and APK identity.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.

Prerequisites: [T001](#t001--sprint-commitment)

Existing scope/evidence: [specs/021-dependency-refresh/plan.md](../../specs/021-dependency-refresh/plan.md).

## T006 — Sprint commitment

- [x] T006 Run the Linux journey from the Debian package

User outcome: Linux readers can use the installed package through normal desktop entry points.

Acceptance criteria:

- Run the Linux journey from the Debian package. Use a clean desktop profile and verify file association, EPUB forwarding, PDF navigation, deep links, and hard-restart resume. Fix package startup or desktop registration if the package fails.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.

Prerequisites: [T001](#t001--sprint-commitment)

Existing scope/evidence: [specs/021-dependency-refresh/plan.md](../../specs/021-dependency-refresh/plan.md).

## T007 — Sprint commitment

- [x] T007 Make unavailable books recoverable from the library card

User outcome: Readers can recover an unavailable copy without losing reading data.

Acceptance criteria:

- Make unavailable books recoverable from the library card. Show the reason, preserve existing progress and annotations, and expose the existing exact-file replacement action plus synchronized download when available. Verify focus return and clear wrong-edition feedback.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/019-library-usability/spec.md](../../specs/019-library-usability/spec.md).

Integrated verification: [Issue evidence](../019-library-usability/evidence.md#sprint-7-recovery-follow-up-2026-12-11) and [Verify](https://github.com/Omnia-Reader/Omnia-Reader/actions/runs/48900475826).

## T008 — Sprint commitment

- [x] T008 Make sync interruption and recovery actionable

User outcome: Readers understand interrupted synchronization and can take the correct recovery action.

Acceptance criteria:

- Make sync interruption and recovery actionable. On the toolbar and Sync settings, identify the active destination, show what remains queued, and present the appropriate retry or reconnect action for offline, cancelled, and expired-session states.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/004-sync-status-ux/spec.md](../../specs/004-sync-status-ux/spec.md), [specs/015-sync-stability/tasks.md](../../specs/015-sync-stability/tasks.md).

Integrated verification: [Issue evidence](../004-sync-status-ux/sprint-022-evidence.md) and [Verify](https://github.com/Omnia-Reader/Omnia-Reader/actions/runs/48900475826).

## T009 — Sprint commitment

- [ ] T009 Run and act on a manual accessibility pass

User outcome: Readers using keyboard or assistive technology can complete core recovery journeys.

Acceptance criteria:

- Run and act on a manual accessibility pass. Cover import, library recovery, reader panels, and sync recovery using keyboard, one desktop screen reader, and TalkBack when the Android device is available. Fix any verified blocker that prevents completing those journeys.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.

Prerequisites: [T007](#t007--sprint-commitment), [T008](#t008--sprint-commitment)

Existing scope/evidence: [docs/universal-reader-plan.md](../../docs/universal-reader-plan.md), [.specify/memory/constitution.md](../../.specify/memory/constitution.md).

## T010 — Sprint commitment

- [x] T010 Give contributors one starting point for verification

User outcome: Contributors can reproduce the required checks from a clean checkout.

Acceptance criteria:

- Give contributors one starting point for verification. Document the shortest commands for local-only development, full-stack development, browser checks, PWA checks, and native smoke. Include a clean-checkout preflight for Node, browser binaries, and the production build.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/020-dev-verification/spec.md](../../specs/020-dev-verification/spec.md), [specs/017-development-startup/spec.md](../../specs/017-development-startup/spec.md).

Integrated verification: [Issue evidence](../020-dev-verification/evidence.md) and [Verify](https://github.com/Omnia-Reader/Omnia-Reader/actions/runs/48900475826).

## T011 — Stretch

- [x] T011 Add the existing deterministic container smoke to hosted `Verify` with image digests, readiness results, and shutdown evidence

User outcome: Release owners and contributors can assess first-release reliability using reproducible evidence for this activity.

Acceptance criteria:

- Add the existing deterministic container smoke to hosted `Verify` with image digests, readiness results, and shutdown evidence.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.

Prerequisites: [T001](#t001--sprint-commitment)

Existing scope/evidence: [specs/015-sync-stability/tasks.md](../../specs/015-sync-stability/tasks.md), [specs/015-sync-stability/spec.md](../../specs/015-sync-stability/spec.md).

Integrated verification: [Issue evidence](../015-sync-stability/sprint-022-container-evidence.md) and [Verify](https://github.com/Omnia-Reader/Omnia-Reader/actions/runs/48900475826).

## T012 — Stretch

- [x] T012 Run the existing convergence suite three consecutive times per browser on the release candidate with one worker, zero retries, and retained failure traces

User outcome: Release owners and contributors can assess first-release reliability using reproducible evidence for this activity.

Acceptance criteria:

- Run the existing convergence suite three consecutive times per browser on the release candidate with one worker, zero retries, and retained failure traces.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.

Prerequisites: [T001](#t001--sprint-commitment)

Existing scope/evidence: [specs/015-sync-stability/tasks.md](../../specs/015-sync-stability/tasks.md), [specs/015-sync-stability/spec.md](../../specs/015-sync-stability/spec.md).

Integrated verification: [Issue evidence](../015-sync-stability/sprint-022-convergence-evidence.md) and [Verify](https://github.com/Omnia-Reader/Omnia-Reader/actions/runs/48900475826).

## T013 — Stretch

- [x] T013 Add a packaged Linux sync journey against an isolated simulated gateway. Verify exact bytes, annotations, and progress on a replacement profile

User outcome: Release owners and contributors can assess first-release reliability using reproducible evidence for this activity.

Acceptance criteria:

- Add a packaged Linux sync journey against an isolated simulated gateway. Verify exact bytes, annotations, and progress on a replacement profile.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.

Prerequisites: [T006](#t006--sprint-commitment)

Existing scope/evidence: [specs/015-sync-stability/tasks.md](../../specs/015-sync-stability/tasks.md), [specs/015-sync-stability/spec.md](../../specs/015-sync-stability/spec.md).

Integrated verification: [Issue evidence](../015-sync-stability/sprint-022-native-linux-evidence.md) and [Verify](https://github.com/Omnia-Reader/Omnia-Reader/actions/runs/48900475826).

## T014 — Deferred platform acceptance (lowest priority)

- [ ] T014 Make an Android emulator smoke job reproducible with pinned SDK inputs, a recorded WebView version, and install-and-launch evidence. Track physical-device results separately

User outcome: Release owners and contributors can assess first-release reliability using reproducible evidence for this activity.

Acceptance criteria:

- Make an Android emulator smoke job reproducible with pinned SDK inputs, a recorded WebView version, and install-and-launch evidence. Track physical-device results separately.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.

Prerequisites: [T001](#t001--sprint-commitment)

Existing scope/evidence: [specs/015-sync-stability/tasks.md](../../specs/015-sync-stability/tasks.md), [specs/015-sync-stability/spec.md](../../specs/015-sync-stability/spec.md).

## T015 — Stretch

- [ ] T015 Qualify disposable HTTPS staging for GitHub synchronization with scoped test repositories, protected credentials, and fixture data

User outcome: Release owners and contributors can assess first-release reliability using reproducible evidence for this activity.

Acceptance criteria:

- Qualify disposable HTTPS staging for GitHub synchronization with scoped test repositories, protected credentials, and fixture data.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/015-sync-stability/tasks.md](../../specs/015-sync-stability/tasks.md), [specs/015-sync-stability/spec.md](../../specs/015-sync-stability/spec.md).

## T016 — Stretch

- [ ] T016 Run live GitHub two-device and replacement-device journeys in staging. Collect import, queued progress, and permission-recovery evidence

User outcome: Release owners and contributors can assess first-release reliability using reproducible evidence for this activity.

Acceptance criteria:

- Run live GitHub two-device and replacement-device journeys in staging. Collect import, queued progress, and permission-recovery evidence.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.

Prerequisites: [T015](#t015--stretch)

Existing scope/evidence: [specs/015-sync-stability/tasks.md](../../specs/015-sync-stability/tasks.md), [specs/015-sync-stability/spec.md](../../specs/015-sync-stability/spec.md).

## T017 — Stretch

- [ ] T017 Run the Redis-backed gateway lifecycle gate for restart, expiry, provider isolation, and lost Redis connectivity

User outcome: Release owners and contributors can assess first-release reliability using reproducible evidence for this activity.

Acceptance criteria:

- Run the Redis-backed gateway lifecycle gate for restart, expiry, provider isolation, and lost Redis connectivity.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.

Prerequisites: [T015](#t015--stretch)

Existing scope/evidence: [specs/015-sync-stability/tasks.md](../../specs/015-sync-stability/tasks.md), [specs/015-sync-stability/spec.md](../../specs/015-sync-stability/spec.md).

## T018 — Stretch

- [x] T018 Add a restore rehearsal using a real exported archive in a clean browser profile. Confirm exact editions, associations, progress, annotations, and preferences

User outcome: Release owners and contributors can assess first-release reliability using reproducible evidence for this activity.

Acceptance criteria:

- Add a restore rehearsal using a real exported archive in a clean browser profile. Confirm exact editions, associations, progress, annotations, and preferences.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/015-sync-stability/tasks.md](../../specs/015-sync-stability/tasks.md), [specs/015-sync-stability/spec.md](../../specs/015-sync-stability/spec.md).

Integrated verification: [Issue evidence](../015-sync-stability/sprint-022-backup-evidence.md) and [Verify](https://github.com/Omnia-Reader/Omnia-Reader/actions/runs/48900475826).

## T019 — Stretch

- [x] T019 Investigate the initial bundle warning with production chunk attribution. Apply one measured reduction and rerun reader startup checks.

User outcome: Release owners and contributors can assess first-release reliability using reproducible evidence for this activity.

Acceptance criteria:

- Investigate the initial bundle warning with production chunk attribution. Apply one measured reduction and rerun reader startup checks. [Bundle measurements and verification](../021-dependency-refresh/bundle-verification.md)
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.

Prerequisites: [T001](#t001--sprint-commitment)

Existing scope/evidence: [specs/021-dependency-refresh/plan.md](../../specs/021-dependency-refresh/plan.md).

## T020 — Stretch

- [x] T020 Review available stable dependency updates in compatibility groups. Start with lint and test tooling, and evaluate renderer upgrades in separate changes with their own acceptance gates

User outcome: Release owners and contributors can assess first-release reliability using reproducible evidence for this activity.

Acceptance criteria:

- Review available stable dependency updates in compatibility groups. Start with lint and test tooling, and evaluate renderer upgrades in separate changes with their own acceptance gates.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [Compatibility review and acceptance gates](../021-dependency-refresh/compatibility-review.md).

## T021 — Backlog

- [x] T021 Make mixed import results actionable per file with status, reason, and retry where applicable

User outcome: Readers can manage their library and recover from import or storage problems with clear feedback.

Acceptance criteria:

- Make mixed import results actionable per file with status, reason, and retry where applicable.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [Mixed import verification](../019-library-usability/mixed-import-verification.md).

## T022 — Backlog

- [x] T022 Separate already-owned editions, repaired copies, and failed imports in the import summary

User outcome: Readers can manage their library and recover from import or storage problems with clear feedback.

Acceptance criteria:

- Separate already-owned editions, repaired copies, and failed imports in the import summary.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [Repaired import verification](../019-library-usability/repaired-import-verification.md).

## T023 — Backlog

- [x] T023 Offer cancellation for a multi-file import while keeping books already committed

User outcome: Readers can manage their library and recover from import or storage problems with clear feedback.

Acceptance criteria:

- Offer cancellation for a multi-file import while keeping books already committed.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [Import cancellation verification](../019-library-usability/cancel-import-verification.md).

## T024 — Backlog

- [x] T024 Preserve the active search, filters, and focused card when returning from the reader

User outcome: Readers can manage their library and recover from import or storage problems with clear feedback.

Acceptance criteria:

- Preserve the active search, filters, and focused card when returning from the reader.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [Library return verification](../019-library-usability/library-return-verification.md).

## T025 — Backlog

- [x] T025 Make the zero-results view explain which search or filter is active and offer a clear reset action

User outcome: Readers can manage their library and recover from import or storage problems with clear feedback.

Acceptance criteria:

- Make the zero-results view explain which search or filter is active and offer a clear reset action.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [Zero-results verification](../019-library-usability/zero-results-verification.md).

## T026 — Backlog

- [x] T026 Benchmark search and filter responsiveness against the existing full-cardinality dataset

User outcome: Readers can manage their library and recover from import or storage problems with clear feedback.

Acceptance criteria:

- Benchmark search and filter responsiveness against the existing full-cardinality dataset.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [Full-library benchmark](../016-library-stress-regressions/search-filter-benchmark.md).

## T027 — Backlog

- [x] T027 Keep library search responsive while cover previews load

User outcome: Readers can manage their library and recover from import or storage problems with clear feedback.

Acceptance criteria:

- Keep library search responsive while cover previews load.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/019-library-usability/spec.md](../../specs/019-library-usability/spec.md).

Verification: [Search during cover loading](../016-library-stress-regressions/cover-loading-verification.md).

## T028 — Backlog

- [x] T028 Improve narrow-screen library cards for long titles, enlarged text, and multiple formats

User outcome: Readers can manage their library and recover from import or storage problems with clear feedback.

Acceptance criteria:

- Improve narrow-screen library cards for long titles, enlarged text, and multiple formats.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/019-library-usability/spec.md](../../specs/019-library-usability/spec.md).

Verification: [Narrow-card behavior](../019-library-usability/long-card-verification.md).

## T029 — Backlog

- [x] T029 Surface the preferred reading format where the user chooses which version to open

User outcome: Readers can manage their library and recover from import or storage problems with clear feedback.

Acceptance criteria:

- Surface the preferred reading format where the user chooses which version to open.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/001-multi-format-books/spec.md](../../specs/001-multi-format-books/spec.md).

Verification: [Preferred format marker](../001-multi-format-books/preferred-format-verification.md).

## T030 — Backlog

- [x] T030 Explain the effect of format association on preferred format, progress, and edition-specific annotations before confirmation

User outcome: Readers can manage their library and recover from import or storage problems with clear feedback.

Acceptance criteria:

- Explain the effect of format association on preferred format, progress, and edition-specific annotations before confirmation.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/001-multi-format-books/spec.md](../../specs/001-multi-format-books/spec.md).

Verification: [Association disclosure and cancellation](../001-multi-format-books/association-disclosure-verification.md).

## T031 — Backlog

- [x] T031 Make it clear which local format will be removed and whether another format will remain

User outcome: Readers can manage their library and recover from import or storage problems with clear feedback.

Acceptance criteria:

- Make it clear which local format will be removed and whether another format will remain.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/001-multi-format-books/spec.md](../../specs/001-multi-format-books/spec.md).

Verification: [Removal scope](../001-multi-format-books/remove-format-verification.md).

## T032 — Backlog

- [x] T032 Clarify the consequences of device-only removal and remote deletion at their respective confirmation steps

User outcome: Readers can manage their library and recover from import or storage problems with clear feedback.

Acceptance criteria:

- Clarify the consequences of device-only removal and remote deletion at their respective confirmation steps.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/001-multi-format-books/spec.md](../../specs/001-multi-format-books/spec.md).

Verification: [Removal and synchronization disclosure](../001-multi-format-books/remove-sync-disclosure-verification.md).

## T033 — Backlog

- [x] T033 Distinguish missing bytes, permission failure, and integrity quarantine in recovery guidance

User outcome: Readers can manage their library and recover from import or storage problems with clear feedback.

Acceptance criteria:

- Distinguish missing bytes, permission failure, and integrity quarantine in recovery guidance.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/019-library-usability/spec.md](../../specs/019-library-usability/spec.md).

Verification: [Recovery guidance](../019-library-usability/recovery-guidance-verification.md).

## T034 — Backlog

- [x] T034 Make recovery diagnostics available from a failed card with a preview of included data

User outcome: Readers can manage their library and recover from import or storage problems with clear feedback.

Acceptance criteria:

- Make recovery diagnostics available from a failed card with a preview of included data.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/019-library-usability/spec.md](../../specs/019-library-usability/spec.md).

Verification: [Recovery diagnostics](../019-library-usability/recovery-diagnostics-verification.md).

## T035 — Backlog

- [x] T035 Offer an explicit metadata refresh for a book whose metadata extraction failed

User outcome: Readers can manage their library and recover from import or storage problems with clear feedback.

Acceptance criteria:

- Offer an explicit metadata refresh for a book whose metadata extraction failed.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/019-library-usability/spec.md](../../specs/019-library-usability/spec.md).

Verification: [Metadata refresh](../019-library-usability/metadata-refresh-verification.md).

## T036 — Backlog

- [x] T036 Normalize fallback titles derived from filenames while preserving the original filename for export and diagnostics

User outcome: Readers can manage their library and recover from import or storage problems with clear feedback.

Acceptance criteria:

- Normalize fallback titles derived from filenames while preserving the original filename for export and diagnostics.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/019-library-usability/spec.md](../../specs/019-library-usability/spec.md).

Verification: [Filename title and exact export](../019-library-usability/filename-title-verification.md).

## T037 — Backlog

- [x] T037 Add multilingual title and author search fixtures covering diacritics and mixed scripts

User outcome: Readers can manage their library and recover from import or storage problems with clear feedback.

Acceptance criteria:

- Add multilingual title and author search fixtures covering diacritics and mixed scripts.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/019-library-usability/spec.md](../../specs/019-library-usability/spec.md).

Verification: [Multilingual library search](../019-library-usability/multilingual-search-verification.md).

## T038 — Backlog

- [x] T038 Verify file-picker cancellation from import, replacement, and restore returns focus and leaves the library intact

User outcome: Readers can manage their library and recover from import or storage problems with clear feedback.

Acceptance criteria:

- Verify file-picker cancellation from import, replacement, and restore returns focus and leaves the library intact.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/019-library-usability/spec.md](../../specs/019-library-usability/spec.md).

Verification: [File-picker cancellation and focus](../019-library-usability/picker-cancellation-verification.md).

## T039 — Backlog

- [x] T039 Add keyboard regression coverage for opening, exporting, and recovering a specific format from a multi-format card

User outcome: Readers can manage their library and recover from import or storage problems with clear feedback.

Acceptance criteria:

- Add keyboard regression coverage for opening, exporting, and recovering a specific format from a multi-format card.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/001-multi-format-books/spec.md](../../specs/001-multi-format-books/spec.md).

Verification: [Multi-format keyboard workflow](../001-multi-format-books/keyboard-format-verification.md).

## T040 — Backlog

- [x] T040 Test re-import, duplicate repair, and exact-byte recovery after a browser restart with storage constrained

User outcome: Readers can manage their library and recover from import or storage problems with clear feedback.

Acceptance criteria:

- Test re-import, duplicate repair, and exact-byte recovery after a browser restart with storage constrained.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/001-multi-format-books/spec.md](../../specs/001-multi-format-books/spec.md).

Verification: [Exact-file repair with limited origin storage](../001-multi-format-books/quota-repair-verification.md).

## T041 — Backlog

- [x] T041 Make the current location and the next available navigation action clear after a book opens

User outcome: Readers can navigate and annotate books with predictable, accessible controls.

Acceptance criteria:

- Make the current location and the next available navigation action clear after a book opens.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [docs/universal-reader-plan.md](../../docs/universal-reader-plan.md), [.specify/memory/constitution.md](../../.specify/memory/constitution.md).

Verification: [Reader page navigation](../023-reader-page-navigation/verification.md).

## T042 — Backlog

- [x] T042 Distinguish active loading, password-required, unavailable, and rendering-failed states in the reader

User outcome: Readers can navigate and annotate books with predictable, accessible controls.

Acceptance criteria:

- Distinguish active loading, password-required, unavailable, and rendering-failed states in the reader.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [docs/universal-reader-plan.md](../../docs/universal-reader-plan.md), [.specify/memory/constitution.md](../../.specify/memory/constitution.md).

Verification: [Reader open states](../024-reader-open-states/verification.md).

## T043 — Backlog

- [x] T043 Give slow EPUB or PDF opens a clear way back to the library while underlying work is cancelled

User outcome: Readers can navigate and annotate books with predictable, accessible controls.

Acceptance criteria:

- Give slow EPUB or PDF opens a clear way back to the library while underlying work is cancelled.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [docs/universal-reader-plan.md](../../docs/universal-reader-plan.md), [.specify/memory/constitution.md](../../.specify/memory/constitution.md).

Verification: [Cancel a slow reader open](../025-cancel-reader-open/verification.md).

## T044 — Backlog

- [x] T044 Keep focus predictable when a chapter transition and a panel action overlap

User outcome: Readers can navigate and annotate books with predictable, accessible controls.

Acceptance criteria:

- Keep focus predictable when a chapter transition and a panel action overlap.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [docs/universal-reader-plan.md](../../docs/universal-reader-plan.md), [.specify/memory/constitution.md](../../.specify/memory/constitution.md).

Verification: [Reader panel focus during navigation](../026-reader-panel-focus/verification.md).

## T045 — Backlog

- [x] T045 Standardize Escape and Back behavior across TOC, bookmarks, search, settings, and annotation panels

User outcome: Readers can navigate and annotate books with predictable, accessible controls.

Acceptance criteria:

- Standardize Escape and Back behavior across TOC, bookmarks, search, settings, and annotation panels.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [docs/universal-reader-plan.md](../../docs/universal-reader-plan.md), [.specify/memory/constitution.md](../../.specify/memory/constitution.md).

Verification: [Reader panel dismissal](../026-reader-panel-focus/dismissal-verification.md).

## T046 — Backlog

- [x] T046 Verify search navigation keeps the active result visible and announces result position

User outcome: Readers can navigate and annotate books with predictable, accessible controls.

Acceptance criteria:

- Verify search navigation keeps the active result visible and announces result position.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [docs/universal-reader-plan.md](../../docs/universal-reader-plan.md), [.specify/memory/constitution.md](../../.specify/memory/constitution.md).

Verification: [Reader search position](../027-reader-search-position/verification.md).

## T047 — Backlog

- [x] T047 Preserve a same-book search query when toggling the search panel

User outcome: Readers can navigate and annotate books with predictable, accessible controls.

Acceptance criteria:

- Preserve a same-book search query when toggling the search panel.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [docs/universal-reader-plan.md](../../docs/universal-reader-plan.md), [.specify/memory/constitution.md](../../.specify/memory/constitution.md).

Verification: [Search query retention](../027-reader-search-position/query-retention-verification.md).

## T048 — Backlog

- [x] T048 Add distinct search feedback for indexing, no matches, and a failed search

User outcome: Readers can navigate and annotate books with predictable, accessible controls.

Acceptance criteria:

- Add distinct search feedback for indexing, no matches, and a failed search.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [docs/universal-reader-plan.md](../../docs/universal-reader-plan.md), [.specify/memory/constitution.md](../../.specify/memory/constitution.md).

Verification: [Reader search feedback](../027-reader-search-position/search-feedback-verification.md).

## T049 — Backlog

- [x] T049 Verify progress dragging, keyboard adjustment, and cancellation in LTR and RTL books

User outcome: Readers can navigate and annotate books with predictable, accessible controls.

Acceptance criteria:

- Verify progress dragging, keyboard adjustment, and cancellation in LTR and RTL books.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/009-draggable-book-progress/spec.md](../../specs/009-draggable-book-progress/spec.md).

Verification: [Progress gestures in LTR and RTL books](../009-draggable-book-progress/direction-cancellation-verification.md).

## T050 — Backlog

- [x] T050 Improve progress announcements so screen readers receive meaningful location changes during rapid navigation

User outcome: Readers can navigate and annotate books with predictable, accessible controls.

Acceptance criteria:

- Improve progress announcements so screen readers receive meaningful location changes during rapid navigation.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/009-draggable-book-progress/spec.md](../../specs/009-draggable-book-progress/spec.md).

Verification: [Settled reader location announcements](../028-reader-location-announcements/verification.md).

## T051 — Backlog

- [x] T051 Make EPUB fixed-layout settings explain which appearance controls are available for the open book

User outcome: Readers can navigate and annotate books with predictable, accessible controls.

Acceptance criteria:

- Make EPUB fixed-layout settings explain which appearance controls are available for the open book.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [docs/universal-reader-plan.md](../../docs/universal-reader-plan.md), [.specify/memory/constitution.md](../../.specify/memory/constitution.md).

Verification: [Fixed-layout EPUB settings](../029-fixed-layout-settings/verification.md).

## T052 — Backlog

- [x] T052 Verify representative legacy EPUB locators and annotations reopen after moving chapters into sandboxed inline frames

User outcome: Readers can navigate and annotate books with predictable, accessible controls.

Acceptance criteria:

- Verify representative legacy EPUB locators and annotations reopen after moving chapters into sandboxed inline frames.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/021-dependency-refresh/plan.md](../../specs/021-dependency-refresh/plan.md).

Verification: [Legacy EPUB locator replay](../030-legacy-epub-locators/verification.md).

## T053 — Backlog

- [x] T053 Expand the EPUB corpus with XML namespaces, SVG, embedded fonts, and fixed-layout spreads

User outcome: Readers can navigate and annotate books with predictable, accessible controls.

Acceptance criteria:

- Expand the EPUB corpus with XML namespaces, SVG, embedded fonts, and fixed-layout spreads.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [docs/universal-reader-plan.md](../../docs/universal-reader-plan.md), [.specify/memory/constitution.md](../../.specify/memory/constitution.md).

Verification: [Expanded EPUB browser corpus](../031-epub-corpus/verification.md).

## T054 — Backlog

- [x] T054 Add regression coverage for blank or stale PDF pages after zoom, rotate, resize, and reopen

User outcome: Readers can navigate and annotate books with predictable, accessible controls.

Acceptance criteria:

- Add regression coverage for blank or stale PDF pages after zoom, rotate, resize, and reopen.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [docs/universal-reader-plan.md](../../docs/universal-reader-plan.md), [.specify/memory/constitution.md](../../.specify/memory/constitution.md).

Verification: [PDF repaint and reopen](../032-pdf-repaint-regression/verification.md).

## T055 — Backlog

- [x] T055 Verify password prompt retry, cancellation, focus return, and reopening an encrypted PDF

User outcome: Readers can navigate and annotate books with predictable, accessible controls.

Acceptance criteria:

- Verify password prompt retry, cancellation, focus return, and reopening an encrypted PDF.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [docs/universal-reader-plan.md](../../docs/universal-reader-plan.md), [.specify/memory/constitution.md](../../.specify/memory/constitution.md).

Verification: [Protected PDF cancellation](../024-reader-open-states/password-cancellation-verification.md).

## T056 — Backlog

- [x] T056 Keep the saved quote and note inspectable when an annotation’s rendered anchor can no longer be resolved

User outcome: Readers can navigate and annotate books with predictable, accessible controls.

Acceptance criteria:

- Keep the saved quote and note inspectable when an annotation’s rendered anchor can no longer be resolved.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/018-annotation-review-fixes/spec.md](../../specs/018-annotation-review-fixes/spec.md).

Verification: [Unavailable annotation location](../018-annotation-review-fixes/anchor-verification.md).

## T057 — Backlog

- [x] T057 Improve annotation editing feedback for saving, saved, and retryable failure

User outcome: Readers can navigate and annotate books with predictable, accessible controls.

Acceptance criteria:

- Improve annotation editing feedback for saving, saved, and retryable failure.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/018-annotation-review-fixes/spec.md](../../specs/018-annotation-review-fixes/spec.md).

Verification: [Annotation save feedback](../018-annotation-review-fixes/save-feedback-verification.md).

## T058 — Backlog

- [x] T058 Verify annotation export filename, UTF-8 content, and selected scope on all three engines

User outcome: Readers can navigate and annotate books with predictable, accessible controls.

Acceptance criteria:

- Verify annotation export filename, UTF-8 content, and selected scope on all three engines.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/018-annotation-review-fixes/spec.md](../../specs/018-annotation-review-fixes/spec.md).

Verification: [Annotation Markdown export](../018-annotation-review-fixes/export-verification.md).

## T059 — Backlog

- [x] T059 Test keyboard and touch access to reader controls at high zoom, large text, and narrow landscape widths

User outcome: Readers can navigate and annotate books with predictable, accessible controls.

Acceptance criteria:

- Test keyboard and touch access to reader controls at high zoom, large text, and narrow landscape widths.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [docs/universal-reader-plan.md](../../docs/universal-reader-plan.md), [.specify/memory/constitution.md](../../.specify/memory/constitution.md).

Verification: [Narrow landscape reader controls](../033-reader-landscape-controls/verification.md).

## T060 — Backlog

- [ ] T060 Test immersive mode entry and exit, visible focus, and shortcut hints with a keyboard and mobile assistive technology

User outcome: Readers can navigate and annotate books with predictable, accessible controls.

Acceptance criteria:

- Test immersive mode entry and exit, visible focus, and shortcut hints with a keyboard and mobile assistive technology.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [docs/universal-reader-plan.md](../../docs/universal-reader-plan.md), [.specify/memory/constitution.md](../../.specify/memory/constitution.md).

Desktop automation: [Immersive keyboard verification](../034-immersive-keyboard/verification.md). Manual assistive technology remains pending.

## T061 — Backlog

- [x] T061 Test provider switching with queued changes and verify that destination-specific status and history stay scoped

User outcome: Readers retain their data and can recover synchronization and offline access.

Acceptance criteria:

- Test provider switching with queued changes and verify that destination-specific status and history stay scoped.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/004-sync-status-ux/spec.md](../../specs/004-sync-status-ux/spec.md), [specs/015-sync-stability/tasks.md](../../specs/015-sync-stability/tasks.md).

Verification: [Provider switching](../015-sync-stability/sprint-022-provider-switch.md).

## T062 — Backlog

- [x] T062 Show the next retry time during provider backoff and refresh it when connectivity changes

User outcome: Readers retain their data and can recover synchronization and offline access.

Acceptance criteria:

- Show the next retry time during provider backoff and refresh it when connectivity changes.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/004-sync-status-ux/spec.md](../../specs/004-sync-status-ux/spec.md), [specs/015-sync-stability/tasks.md](../../specs/015-sync-stability/tasks.md).

Verification: [Retry time presentation](../015-sync-stability/sprint-022-retry-time.md).

## T063 — Backlog

- [x] T063 Verify cancellation of both upload and download retains the correct retryable work

User outcome: Readers retain their data and can recover synchronization and offline access.

Acceptance criteria:

- Verify cancellation of both upload and download retains the correct retryable work.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/004-sync-status-ux/spec.md](../../specs/004-sync-status-ux/spec.md), [specs/015-sync-stability/tasks.md](../../specs/015-sync-stability/tasks.md).

Verification: [Transfer cancellation](../015-sync-stability/sprint-022-transfer-cancellation.md).

## T064 — Backlog

- [x] T064 Test abrupt termination at transfer, manifest publication, and acknowledgement boundaries with simulated providers

User outcome: Readers retain their data and can recover synchronization and offline access.

Acceptance criteria:

- Test abrupt termination at transfer, manifest publication, and acknowledgement boundaries with simulated providers.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/015-sync-stability/tasks.md](../../specs/015-sync-stability/tasks.md), [specs/015-sync-stability/spec.md](../../specs/015-sync-stability/spec.md).

Verification: [Actual process termination and recovery](../015-sync-stability/sprint-022-termination-boundaries.md).

## T065 — Backlog

- [x] T065 Add long-offline, two-device tests for conflicting bookmarks, annotation edits, and tombstones

User outcome: Readers retain their data and can recover synchronization and offline access.

Acceptance criteria:

- Add long-offline, two-device tests for conflicting bookmarks, annotation edits, and tombstones.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/015-sync-stability/tasks.md](../../specs/015-sync-stability/tasks.md), [specs/015-sync-stability/spec.md](../../specs/015-sync-stability/spec.md).

Verification: [Long offline conflicts](../015-sync-stability/sprint-022-long-offline.md).

## T066 — Deferred platform acceptance (lowest priority)

- [ ] T066 Verify Android session-only behavior after restart and make the required reconnect step clear

User outcome: Readers retain their data and can recover synchronization and offline access.

Acceptance criteria:

- Verify Android session-only behavior after restart and make the required reconnect step clear.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/004-sync-status-ux/spec.md](../../specs/004-sync-status-ux/spec.md), [specs/015-sync-stability/tasks.md](../../specs/015-sync-stability/tasks.md).

## T067 — Backlog

- [ ] T067 Test expired or revoked desktop sessions against the packaged credential-store path

User outcome: Readers retain their data and can recover synchronization and offline access.

Acceptance criteria:

- Test expired or revoked desktop sessions against the packaged credential-store path.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: [T003](#t003--deferred-platform-acceptance-lowest-priority), [T004](#t004--deferred-platform-acceptance-lowest-priority), [T006](#t006--sprint-commitment)

Existing scope/evidence: [specs/015-sync-stability/tasks.md](../../specs/015-sync-stability/tasks.md), [specs/015-sync-stability/spec.md](../../specs/015-sync-stability/spec.md).

Partial verification: [Linux protected credential restart and revocation](../015-sync-stability/sprint-022-credential-linux.md). Windows and Apple Silicon remain deferred.

## T068 — Backlog

- [x] T068 Verify stale repository and folder selection recovery following a permission change

User outcome: Readers retain their data and can recover synchronization and offline access.

Acceptance criteria:

- Verify stale repository and folder selection recovery following a permission change.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/004-sync-status-ux/spec.md](../../specs/004-sync-status-ux/spec.md), [specs/015-sync-stability/tasks.md](../../specs/015-sync-stability/tasks.md).

Verification: [Stale provider destinations](../015-sync-stability/sprint-022-stale-destinations.md).

## T069 — Backlog

- [ ] T069 Run live MEGA acceptance with private fixtures for sign-in, folder selection, transfer, and interruption recovery

User outcome: Readers retain their data and can recover synchronization and offline access.

Acceptance criteria:

- Run live MEGA acceptance with private fixtures for sign-in, folder selection, transfer, and interruption recovery.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/015-sync-stability/tasks.md](../../specs/015-sync-stability/tasks.md), [specs/015-sync-stability/spec.md](../../specs/015-sync-stability/spec.md).

## T070 — Backlog

- [ ] T070 Qualify the live GitHub rate-limit path in staging and verify the UI, persisted backoff, and reconnect behavior

User outcome: Readers retain their data and can recover synchronization and offline access.

Acceptance criteria:

- Qualify the live GitHub rate-limit path in staging and verify the UI, persisted backoff, and reconnect behavior.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: [T015](#t015--stretch)

Existing scope/evidence: [specs/015-sync-stability/tasks.md](../../specs/015-sync-stability/tasks.md), [specs/015-sync-stability/spec.md](../../specs/015-sync-stability/spec.md).

## T071 — Backlog

- [x] T071 Test storage-quota exhaustion during import, replacement, and restore, including cleanup and continued access to healthy books

User outcome: Readers retain their data and can recover synchronization and offline access.

Acceptance criteria:

- Test storage-quota exhaustion during import, replacement, and restore, including cleanup and continued access to healthy books.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/015-sync-stability/tasks.md](../../specs/015-sync-stability/tasks.md), [specs/015-sync-stability/spec.md](../../specs/015-sync-stability/spec.md).

Verification: [Chromium quota exhaustion and recovery](../001-multi-format-books/sprint-022-real-quota.md) and [cross-browser injected failures](../015-sync-stability/sprint-022-quota-recovery.md).

## T072 — Backlog

- [x] T072 Add explicit browser IndexedDB fallback coverage when OPFS is unavailable

User outcome: Readers retain their data and can recover synchronization and offline access.

Acceptance criteria:

- Add explicit browser IndexedDB fallback coverage when OPFS is unavailable.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/015-sync-stability/tasks.md](../../specs/015-sync-stability/tasks.md), [specs/015-sync-stability/spec.md](../../specs/015-sync-stability/spec.md).

Verification: [IndexedDB fallback](../015-sync-stability/sprint-022-indexeddb-fallback.md).

## T073 — Backlog

- [x] T073 Verify lazy binary migration resumes safely after interruption

User outcome: Readers retain their data and can recover synchronization and offline access.

Acceptance criteria:

- Verify lazy binary migration resumes safely after interruption.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/015-sync-stability/tasks.md](../../specs/015-sync-stability/tasks.md), [specs/015-sync-stability/spec.md](../../specs/015-sync-stability/spec.md).

Verification: [Interrupted binary migration](../015-sync-stability/sprint-022-binary-migration.md). Chromium, Firefox and desktop WebKit passed with zero retries.

## T074 — Backlog

- [x] T074 Show a clear backup preflight summary of included books, skipped entries, and any detected conflicts

User outcome: Readers retain their data and can recover synchronization and offline access.

Acceptance criteria:

- Show a clear backup preflight summary of included books, skipped entries, and any detected conflicts.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/015-sync-stability/tasks.md](../../specs/015-sync-stability/tasks.md), [specs/015-sync-stability/spec.md](../../specs/015-sync-stability/spec.md).

Verification: [Backup restore preflight](../035-backup-preflight/verification.md).

## T075 — Backlog

- [x] T075 Exercise archive restore cancellation and stale-preview confirmation against concurrent local changes

User outcome: Readers retain their data and can recover synchronization and offline access.

Acceptance criteria:

- Exercise archive restore cancellation and stale-preview confirmation against concurrent local changes.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.
- For changed behavior, add a focused regression scenario before implementation and verify the observable result; include failure recovery and keyboard/focus behavior where applicable.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/015-sync-stability/tasks.md](../../specs/015-sync-stability/tasks.md), [specs/015-sync-stability/spec.md](../../specs/015-sync-stability/spec.md).

Verification: [Backup restore preflight](../035-backup-preflight/verification.md).

## T076 — Deferred platform acceptance (lowest priority)

- [ ] T076 Profile large archive export and restore on a constrained Android device and a desktop host

User outcome: Readers retain their data and can recover synchronization and offline access.

Acceptance criteria:

- Profile large archive export and restore on a constrained Android device and a desktop host.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/012-performance-evidence-core/spec.md](../../specs/012-performance-evidence-core/spec.md), [specs/014-cross-platform-performance/spec.md](../../specs/014-cross-platform-performance/spec.md).

Partial verification: [Desktop Chromium export and clean restore](../014-cross-platform-performance/sprint-022-large-backup.md). Constrained Android remains deferred.

## T077 — Backlog

- [x] T077 Verify a PWA update while a reader has unsaved or queued progress, including exact resume after reload

User outcome: Readers retain their data and can recover synchronization and offline access.

Acceptance criteria:

- Verify a PWA update while a reader has unsaved or queued progress, including exact resume after reload.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/015-sync-stability/tasks.md](../../specs/015-sync-stability/tasks.md), [specs/015-sync-stability/spec.md](../../specs/015-sync-stability/spec.md).

Verification: [PWA update and offline recovery](../015-sync-stability/sprint-022-pwa-update.md).

## T078 — Backlog

- [x] T078 Run an offline cold start after a service-worker update and confirm existing library access and settings

User outcome: Readers retain their data and can recover synchronization and offline access.

Acceptance criteria:

- Run an offline cold start after a service-worker update and confirm existing library access and settings.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/015-sync-stability/tasks.md](../../specs/015-sync-stability/tasks.md), [specs/015-sync-stability/spec.md](../../specs/015-sync-stability/spec.md).

Verification: [PWA update and offline recovery](../015-sync-stability/sprint-022-pwa-update.md).

## T079 — Backlog

- [ ] T079 Practice staging backup restoration and rollback with synthetic provider state and recorded recovery steps

User outcome: Readers retain their data and can recover synchronization and offline access.

Acceptance criteria:

- Practice staging backup restoration and rollback with synthetic provider state and recorded recovery steps.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.

Prerequisites: [T015](#t015--stretch)

Existing scope/evidence: [specs/015-sync-stability/tasks.md](../../specs/015-sync-stability/tasks.md), [specs/015-sync-stability/spec.md](../../specs/015-sync-stability/spec.md).

## T080 — Backlog

- [x] T080 Verify clean-profile recovery from a remote library with device exclusions, unavailable publications, and reconciled formats

User outcome: Readers retain their data and can recover synchronization and offline access.

Acceptance criteria:

- Verify clean-profile recovery from a remote library with device exclusions, unavailable publications, and reconciled formats.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/015-sync-stability/tasks.md](../../specs/015-sync-stability/tasks.md), [specs/015-sync-stability/spec.md](../../specs/015-sync-stability/spec.md).

Verification: [Composite replacement-device recovery](../015-sync-stability/sprint-022-composite-replacement.md).

## T081 — Backlog

- [x] T081 Remove remaining duplicated storage schema version pins from browser fixtures where the application owns database initialization

User outcome: Contributors and release owners can reproduce failures and assess the exact candidate from retained evidence.

Acceptance criteria:

- Remove remaining duplicated storage schema version pins from browser fixtures where the application owns database initialization.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/021-dependency-refresh/plan.md](../../specs/021-dependency-refresh/plan.md).

Verification: [Browser fixture schema ownership](../021-dependency-refresh/sprint-022-schema-ownership.md).

## T082 — Backlog

- [x] T082 Make test reports identify the browser, provider, publication format, device, and stage that failed

User outcome: Contributors and release owners can reproduce failures and assess the exact candidate from retained evidence.

Acceptance criteria:

- Make test reports identify the browser, provider, publication format, device, and stage that failed.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/020-dev-verification/spec.md](../../specs/020-dev-verification/spec.md), [specs/017-development-startup/spec.md](../../specs/017-development-startup/spec.md).

Verification: [Sync report context and named stages](../020-dev-verification/sprint-022-sync-reporting.md).

## T083 — Backlog

- [x] T083 Add named sync test steps for connect, transfer, converge, tombstone, and replacement to make failures easier to locate

User outcome: Contributors and release owners can reproduce failures and assess the exact candidate from retained evidence.

Acceptance criteria:

- Add named sync test steps for connect, transfer, converge, tombstone, and replacement to make failures easier to locate.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/020-dev-verification/spec.md](../../specs/020-dev-verification/spec.md), [specs/017-development-startup/spec.md](../../specs/017-development-startup/spec.md).

Verification: [Sync report context and named stages](../020-dev-verification/sprint-022-sync-reporting.md).

## T084 — Backlog

- [x] T084 Record CI shard durations and rebalance heavy browser files from actual timings

User outcome: Contributors and release owners can reproduce failures and assess the exact candidate from retained evidence.

Acceptance criteria:

- Record CI shard durations and rebalance heavy browser files from actual timings.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/020-dev-verification/spec.md](../../specs/020-dev-verification/spec.md), [specs/017-development-startup/spec.md](../../specs/017-development-startup/spec.md).

Verification: [Browser file timing and shard allocation](../020-dev-verification/sprint-022-browser-shards.md).

## T085 — Backlog

- [x] T085 Make the critical Firefox subset part of the default contributor verification where its browser binary is available

User outcome: Contributors and release owners can reproduce failures and assess the exact candidate from retained evidence.

Acceptance criteria:

- Make the critical Firefox subset part of the default contributor verification where its browser binary is available.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/020-dev-verification/spec.md](../../specs/020-dev-verification/spec.md), [specs/017-development-startup/spec.md](../../specs/017-development-startup/spec.md).

Verification: [Default contributor Firefox verification](../020-dev-verification/sprint-022-default-firefox.md).

## T086 — Backlog

- [x] T086 Add a repeatable local recipe for reproducing a failed hosted browser case from its trace and exact commit

User outcome: Contributors and release owners can reproduce failures and assess the exact candidate from retained evidence.

Acceptance criteria:

- Add a repeatable local recipe for reproducing a failed hosted browser case from its trace and exact commit.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/020-dev-verification/spec.md](../../specs/020-dev-verification/spec.md), [specs/017-development-startup/spec.md](../../specs/017-development-startup/spec.md).

Verification: [Hosted failure reproduction recipe](../020-dev-verification/sprint-022-hosted-reproduction.md).

## T087 — Backlog

- [x] T087 Record production initial bundle, engine chunks, and worker sizes in CI for change-by-change comparison

User outcome: Contributors and release owners can reproduce failures and assess the exact candidate from retained evidence.

Acceptance criteria:

- Record production initial bundle, engine chunks, and worker sizes in CI for change-by-change comparison.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/012-performance-evidence-core/spec.md](../../specs/012-performance-evidence-core/spec.md), [specs/014-cross-platform-performance/spec.md](../../specs/014-cross-platform-performance/spec.md).

Verification: [Production build-size inventory](../012-performance-evidence-core/sprint-022-bundle-inventory.md).

## T088 — Backlog

- [x] T088 Benchmark cold open, warm reopen, and repeated format switching on the reference EPUB and PDF corpus

User outcome: Contributors and release owners can reproduce failures and assess the exact candidate from retained evidence.

Acceptance criteria:

- Benchmark cold open, warm reopen, and repeated format switching on the reference EPUB and PDF corpus.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/012-performance-evidence-core/spec.md](../../specs/012-performance-evidence-core/spec.md), [specs/014-cross-platform-performance/spec.md](../../specs/014-cross-platform-performance/spec.md).

Verification: [Supplemental reference reader timings and raw results](../014-cross-platform-performance/sprint-022-reader-lifecycle.md).

## T089 — Backlog

- [x] T089 Profile repeated open-and-close cycles for retained frames, canvases, workers, and object URLs

User outcome: Contributors and release owners can reproduce failures and assess the exact candidate from retained evidence.

Acceptance criteria:

- Profile repeated open-and-close cycles for retained frames, canvases, workers, and object URLs.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/012-performance-evidence-core/spec.md](../../specs/012-performance-evidence-core/spec.md), [specs/014-cross-platform-performance/spec.md](../../specs/014-cross-platform-performance/spec.md).

Verification: [Clean resource profiles and teardown regression](../014-cross-platform-performance/sprint-022-resource-profile.md).

## T090 — Backlog

- [ ] T090 Qualify the packaged desktop performance driver against an exact installer identity before collecting release metrics

User outcome: Contributors and release owners can reproduce failures and assess the exact candidate from retained evidence.

Acceptance criteria:

- Qualify the packaged desktop performance driver against an exact installer identity before collecting release metrics.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.

Prerequisites: [T003](#t003--deferred-platform-acceptance-lowest-priority), [T004](#t004--deferred-platform-acceptance-lowest-priority), [T006](#t006--sprint-commitment)

Existing scope/evidence: [specs/012-performance-evidence-core/spec.md](../../specs/012-performance-evidence-core/spec.md), [specs/014-cross-platform-performance/spec.md](../../specs/014-cross-platform-performance/spec.md).

## T091 — Deferred platform acceptance (lowest priority)

- [ ] T091 Qualify the Android performance driver against exact APK, instrumentation, and WebView identities

User outcome: Contributors and release owners can reproduce failures and assess the exact candidate from retained evidence.

Acceptance criteria:

- Qualify the Android performance driver against exact APK, instrumentation, and WebView identities.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.

Prerequisites: [T005](#t005--deferred-platform-acceptance-lowest-priority)

Existing scope/evidence: [specs/012-performance-evidence-core/spec.md](../../specs/012-performance-evidence-core/spec.md), [specs/014-cross-platform-performance/spec.md](../../specs/014-cross-platform-performance/spec.md).

## T092 — Backlog

- [x] T092 Evaluate EPUB and PDF renderer updates independently against saved locators, accessibility, and offline behavior

User outcome: Contributors and release owners can reproduce failures and assess the exact candidate from retained evidence.

Acceptance criteria:

- Evaluate EPUB and PDF renderer updates independently against saved locators, accessibility, and offline behavior.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/021-dependency-refresh/plan.md](../../specs/021-dependency-refresh/plan.md).

Verification: [Saved positions, shell accessibility and offline behavior](../021-dependency-refresh/sprint-022-renderer-review.md).

## T093 — Backlog

- [x] T093 Evaluate archive-library updates against old backups, malformed inputs, cancellation, and memory use

User outcome: Contributors and release owners can reproduce failures and assess the exact candidate from retained evidence.

Acceptance criteria:

- Evaluate archive-library updates against old backups, malformed inputs, cancellation, and memory use.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/021-dependency-refresh/plan.md](../../specs/021-dependency-refresh/plan.md).

Verification: [Archive compatibility and memory observations](../021-dependency-refresh/sprint-022-archive-review.md).

## T094 — Backlog

- [x] T094 Evaluate ESLint, Vitest, jsdom, and SWC upgrades separately against Nx, Angular, and the existing test discovery

User outcome: Contributors and release owners can reproduce failures and assess the exact candidate from retained evidence.

Acceptance criteria:

- Evaluate ESLint, Vitest, jsdom, and SWC upgrades separately against Nx, Angular, and the existing test discovery.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/021-dependency-refresh/plan.md](../../specs/021-dependency-refresh/plan.md).

Verification: [Independent Nx, Angular and test discovery results](../021-dependency-refresh/sprint-022-tooling-review.md).

## T095 — Backlog

- [x] T095 Recheck Tauri and WebDriver stable compatibility together. Upgrade the tuple only when the Linux lifecycle gate can run on stable components

User outcome: Contributors and release owners can reproduce failures and assess the exact candidate from retained evidence.

Acceptance criteria:

- Recheck Tauri and WebDriver stable compatibility together. Upgrade the tuple only when the Linux lifecycle gate can run on stable components.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/021-dependency-refresh/plan.md](../../specs/021-dependency-refresh/plan.md).

Verification: [Stable Tauri and WebDriver resolution](../021-dependency-refresh/sprint-022-tauri-webdriver-review.md).

## T096 — Backlog

- [x] T096 Review pinned MEGA SDK and bridge dependencies separately and rebuild the SDK-linked bridge and container smoke

User outcome: Contributors and release owners can reproduce failures and assess the exact candidate from retained evidence.

Acceptance criteria:

- Review pinned MEGA SDK and bridge dependencies separately and rebuild the SDK-linked bridge and container smoke.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/021-dependency-refresh/plan.md](../../specs/021-dependency-refresh/plan.md).

Verification: [Pinned bridge build and hosted smoke](../021-dependency-refresh/sprint-022-bridge-review.md).

## T097 — Backlog

- [ ] T097 Generate and review native and bridge SBOMs and scan the exact packaged artifacts before signing

User outcome: Contributors and release owners can reproduce failures and assess the exact candidate from retained evidence.

Acceptance criteria:

- Generate and review native and bridge SBOMs and scan the exact packaged artifacts before signing.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.

Prerequisites: [T001](#t001--sprint-commitment)

Existing scope/evidence: [specs/021-dependency-refresh/plan.md](../../specs/021-dependency-refresh/plan.md).

Partial verification: [Unsigned desktop inventories](../021-dependency-refresh/sprint-022-native-scan.md) and [bridge scan and remediation](../021-dependency-refresh/sprint-022-bridge-scan.md). Coordinated release scans remain pending.

## T098 — Backlog

- [ ] T098 Rehearse signed artifact promotion and rollback in the protected staging workflow using immutable digests

User outcome: Contributors and release owners can reproduce failures and assess the exact candidate from retained evidence.

Acceptance criteria:

- Rehearse signed artifact promotion and rollback in the protected staging workflow using immutable digests.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.

Prerequisites: [T002](#t002--sprint-commitment), [T097](#t097--backlog)

Existing scope/evidence: [specs/015-sync-stability/tasks.md](../../specs/015-sync-stability/tasks.md), [specs/015-sync-stability/spec.md](../../specs/015-sync-stability/spec.md).

## T099 — Backlog

- [x] T099 Reconcile open Spec Kit tasks with exact-commit evidence and close only the tasks whose recorded gates passed

Verification: [Task reconciliation and exact evidence](sprint-022-task-reconciliation.md).

User outcome: Contributors and release owners can reproduce failures and assess the exact candidate from retained evidence.

Acceptance criteria:

- Reconcile open Spec Kit tasks with exact-commit evidence and close only the tasks whose recorded gates passed.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.

Prerequisites: No additional sprint dependency; use the linked owning specification and evidence.

Existing scope/evidence: [specs/015-sync-stability/tasks.md](../../specs/015-sync-stability/tasks.md), [specs/015-sync-stability/spec.md](../../specs/015-sync-stability/spec.md).

## T100 — Backlog

- [ ] T100 Run the full promotion evidence workflow when every required platform and provider gate is available. Promote GitHub support only after its evidence is accepted and verified again on the distributable commit

User outcome: Contributors and release owners can reproduce failures and assess the exact candidate from retained evidence.

Acceptance criteria:

- Run the full promotion evidence workflow when every required platform and provider gate is available. Promote GitHub support only after its evidence is accepted and verified again on the distributable commit.
- Attach the exact command or manual steps, candidate commit, relevant environment/artifact identity, and observed result. Record unavailable gates explicitly; do not mark an unverified gate passed.

Prerequisites: [T002](#t002--sprint-commitment), [T003](#t003--deferred-platform-acceptance-lowest-priority), [T004](#t004--deferred-platform-acceptance-lowest-priority), [T005](#t005--deferred-platform-acceptance-lowest-priority), [T006](#t006--sprint-commitment), [T011](#t011--stretch), [T012](#t012--stretch), [T013](#t013--stretch), [T014](#t014--deferred-platform-acceptance-lowest-priority), [T015](#t015--stretch), [T016](#t016--stretch), [T017](#t017--stretch), [T069](#t069--backlog), [T097](#t097--backlog), [T098](#t098--backlog), [T099](#t099--backlog)

Existing scope/evidence: [specs/015-sync-stability/tasks.md](../../specs/015-sync-stability/tasks.md), [specs/015-sync-stability/spec.md](../../specs/015-sync-stability/spec.md).
