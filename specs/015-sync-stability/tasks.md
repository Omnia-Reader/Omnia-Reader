# Tasks: Production-Ready Synchronization

**Input**: Design documents from `specs/015-sync-stability/`

**Prerequisites**: `spec.md`, `plan.md`, `research.md`, `data-model.md`,
`contracts/`, and `quickstart.md`

**Tests**: Every behavioral task below places a failing or newly relevant test
before implementation. Documentation-only contract and runbook tasks are called
out explicitly.

**Organization**: Work is grouped by independently testable user story. GitHub
is the only provider eligible for stable promotion in this feature; MEGA remains
experimental while retaining deterministic regression coverage.

## Phase 1: Impact and Contract Preparation

**Purpose**: Lock shared evidence identities and dependency decisions before
behavioral implementation.

- [x] T001 Re-run `codegraph explore "Feature 015 synchronization stability callers tests and Nx owners"` and reconcile changed ownership in `specs/015-sync-stability/plan.md`
- [x] T002 [P] Define stable gate identifiers, mandatory-versus-reportable availability, and sanitized examples in `specs/015-sync-stability/contracts/sync-release-evidence.md`
- [x] T003 [P] Record primary-documentation review and exact versions for native HTTP, cookie, deep-link, and protected-storage crates in `specs/015-sync-stability/research.md`
- [x] T004 [P] Add sanitized valid, rejected, and unavailable evidence fixtures under `tools/release/fixtures/sync-evidence/`
- [x] T005 Run `npx prettier --check specs/015-sync-stability tools/release/fixtures/sync-evidence` and `git diff --check`, recording results in `specs/015-sync-stability/quickstart.md`

**Checkpoint**: Shared evidence vocabulary, dependency boundaries, and owning
projects are explicit.

---

## Phase 2: User Story 1 - Trust Synchronization Across Devices (Priority: P1) 🎯 MVP

**Goal**: Two clean browser profiles converge exact EPUB/PDF publications,
reading state, distinct contributions, conflicts, and tombstones through Git,
while deterministic MEGA coverage remains intact.

**Independent test**: Run the dedicated two-device suite from clean profiles
against a clean simulated destination and prove byte-identical restore and
identical valid logical state on both profiles.

### Tests for User Story 1

- [x] T006 [P] [US1] Add a failing regression for the current accessible library-open contract to `apps/omnia-reader-e2e/src/reader-state-helpers.spec.ts`
- [x] T007 [US1] Extend `apps/omnia-reader-e2e/src/sync.spec.ts` with missing Git/EPUB and MEGA/PDF two-device cases and explicit reader-route preconditions
- [x] T008 [US1] Add clean replacement-device restore assertions for publication bytes, progress, bookmarks, annotations, membership, and tombstones in `apps/omnia-reader-e2e/src/sync-convergence.spec.ts`
- [x] T009 [US1] Add concurrent create/update/delete and destination-switch isolation cases to `apps/omnia-reader-e2e/src/sync-convergence.spec.ts`
- [x] T010 [P] [US1] Add a current/legacy synchronization corpus plus restore, merge, future-schema, malformed pointer, digest, size, media-type, path, duplicate, root-ownership, and forward-compatibility cases to `apps/omnia-reader-e2e/src/fixtures/sync-compatibility/`, `libs/sync/core/src/lib/sync-root-reconciliation-service.spec.ts`, `libs/sync/core/src/lib/library-sync-manifest-service.spec.ts`, and `libs/sync/git/src/lib/github-gateway-client.spec.ts`

### Implementation for User Story 1

- [x] T011 [US1] Implement the accessible publication-open helper in `apps/omnia-reader-e2e/src/reader-state-helpers.ts` and replace stale title selectors in `apps/omnia-reader-e2e/src/sync.spec.ts` and `apps/omnia-reader-e2e/src/epub-selection.spec.ts`
- [x] T012 [US1] Split long convergence cases into `apps/omnia-reader-e2e/src/sync-convergence.spec.ts` while keeping shorter behavior in `apps/omnia-reader-e2e/src/sync.spec.ts`
- [x] T013 [US1] Extend `apps/omnia-reader-e2e/src/simulated-sync-gateway.ts` only for exact format coverage, hostile records, interruption ordering, and destination isolation required by T007–T010
- [x] T014 [US1] Add the fixed staging profile and 20-warm-up/200-measurement two-device latency runner in `apps/omnia-reader-e2e/src/sync-performance-profile.json`, `apps/omnia-reader-e2e/src/sync-performance-runner.mjs`, and `apps/omnia-reader-e2e/src/sync-performance-runner.spec.mjs`
- [x] T015 [US1] Add a dedicated Chromium/Firefox/WebKit convergence target and one-pass pull-request matrix to `apps/omnia-reader-e2e/project.json` and `.github/workflows/verify.yml`
- [x] T016 [US1] Add a three-consecutive-pass release-candidate convergence matrix with traces and zero allowed skips to `.github/workflows/verify.yml`

### Verification for User Story 1

- [x] T017 [US1] Run `npx nx run-many -t test -p sync-core sync-git sync-mega --skip-nx-cache` and record exact totals in `specs/015-sync-stability/quickstart.md`
- [x] T018 [US1] Run `PLAYWRIGHT_HTML_OPEN=never REMOTE_SYNC_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project=chromium --workers=1 sync.spec.ts sync-convergence.spec.ts`; record Firefox/WebKit evidence separately in `specs/015-sync-stability/quickstart.md`

**Checkpoint**: User Story 1 is independently demonstrable in Chromium and has
mandatory, non-skipped cross-browser release gates.

---

## Phase 3: User Story 2 - Recover Safely From Real Failures (Priority: P1)

**Goal**: Browser and packaged clients preserve local work and recover safely
from authentication, authorization, throttle, transfer, restart, session-store,
and native-boundary failures.

**Independent test**: Inject each failure while local mutations continue, then
restore the dependency and prove one complete convergence with no leaked
authority, duplicate acknowledgement, or dangling publication reference.

### Tests for User Story 2

- [x] T019 [P] [US2] Add retry-deadline, coalescing, cancellation, restart, and no-hot-loop assertions to `libs/sync/core/src/lib/auto-sync-scheduler.spec.ts` and `libs/sync/core/src/lib/change-aware-sync-worker.spec.ts`
- [x] T020 [P] [US2] Add Git/LFS interrupted-upload ordering and whole-transfer retry assertions to `libs/sync/git/src/lib/github-gateway-client.spec.ts` and `apps/sync-gateway/src/github-adapter.spec.ts`
- [x] T021 [P] [US2] Extend real Redis coverage for two instances, restart, key rotation, unchanged TTL, webhook replay/invalidation, outage, backup, restore, and readiness in `apps/sync-gateway/src/shared-session-stores.spec.ts` and `apps/sync-gateway/src/app.spec.ts`
- [x] T022 [P] [US2] Add exact-origin, typed-operation, bounded-body, redirect-denial, sanitization, cancellation, and teardown tests in `libs/sync/native/src/lib/native-sync-transport.spec.ts`
- [x] T023 [P] [US2] Add cookie-opacity, header-filtering, secret-canary, queue-bound, stream-progress, cancellation, and cleanup tests in `src-tauri/src/sync_broker/tests.rs`
- [x] T024 [P] [US2] Add handoff binding, provider, expiry, atomic-use, replay, forgery, and sanitized-failure tests in `apps/sync-gateway/src/native-handoff.spec.ts` and `src-tauri/src/native_handoff/tests.rs`
- [x] T025 [P] [US2] Add protected-versus-session-only persistence, fail-closed downgrade, and restart tests in `src-tauri/src/sync_session/tests.rs`
- [x] T026 [P] [US2] Add packaged Linux/Windows/macOS/Android proof journeys for relative-route failure, broker connection, offline reading, restart, reauthentication, 25 MiB retry, 8 MiB buffer, 64 MiB RSS, and canary absence in `apps/omnia-reader-e2e/src/native/run-native-sync-e2e.mjs`

### Implementation for User Story 2

- [x] T027 [P] [US2] Scaffold `libs/sync/native/project.json`, its TypeScript configs, `libs/sync/native/src/index.ts`, and Nx tags matching existing sync libraries
- [x] T028 [US2] Implement the typed `LibrarySyncTransport` adapter and sanitized errors in `libs/sync/native/src/lib/native-sync-transport.ts`
- [x] T029 [US2] Select the packaged transport without changing browser/PWA clients in `apps/omnia-reader/src/app/app.config.ts` and `apps/omnia-reader/src/app/app.config.spec.ts`
- [x] T030 [US2] Pin reviewed native dependencies in `src-tauri/Cargo.toml` and `src-tauri/Cargo.lock`, then implement HTTPS origin validation, typed routes, redirect denial, 8 MiB bounded streaming, cancellation, and opaque cookies in `src-tauri/src/sync_broker.rs`
- [x] T031 [US2] Register only narrow synchronization commands in `src-tauri/src/lib.rs` and `src-tauri/capabilities/default.json`
- [x] T032 [US2] Implement single-use native handoff storage and routes in `apps/sync-gateway/src/native-handoff.ts`, `apps/sync-gateway/src/provider-routes.ts`, and `apps/sync-gateway/src/app.ts`
- [x] T033 [US2] Implement deep-link validation and direct handoff redemption into the native jar in `src-tauri/src/native_handoff.rs` and `src-tauri/src/lib.rs`
- [x] T034 [US2] Implement Rust-only protected session persistence with explicit session-only fallback in `src-tauri/src/sync_session.rs`
- [x] T035 [US2] Integrate reconnect, cancellation, expiry, permission-loss, and focus restoration in `apps/omnia-reader/src/app/features/settings/sync-settings-page.component.ts`, `.html`, and `.spec.ts`
- [x] T036 [US2] Make Redis-backed production readiness fail closed without memory fallback in `apps/sync-gateway/src/shared-session-stores.ts`, `apps/sync-gateway/src/configuration.ts`, and `apps/sync-gateway/src/app.ts`
- [x] T037 [US2] Add a pinned loopback Redis harness in `deployment/compose.redis-test.yaml` and `apps/sync-gateway/project.json`
- [ ] T038 [US2] Wire packaged synchronization for Linux, Windows, macOS, and Android into `apps/omnia-reader-e2e/src/native/run-linux-package-e2e.mjs`, `apps/omnia-reader-e2e/src/native/run-native-e2e.mjs`, `apps/omnia-reader-e2e/src/native/run-native-sync-e2e.mjs`, and `apps/omnia-reader-e2e/project.json`

### Verification for User Story 2

- [x] T039 [US2] Run `npx nx run-many -t test -p sync-core sync-git sync-gateway sync-native platform --skip-nx-cache` and `cargo test --manifest-path src-tauri/Cargo.toml`, recording results in `specs/015-sync-stability/quickstart.md`
- [ ] T040 [US2] Run `OMNIA_SYNC_REDIS_TEST_URL=redis://127.0.0.1:6379/15 npx nx test sync-gateway --skip-nx-cache` plus packaged Linux, Windows, macOS, and Android targets; record unavailable host/emulator gates in `specs/015-sync-stability/quickstart.md`

**Checkpoint**: User Story 2 is independently recoverable in browser and every
available packaged host, with unavailable evidence explicit.

---

## Phase 4: User Story 3 - Operate Synchronization With Confidence (Priority: P2)

**Goal**: Operators promote and roll back one immutable candidate using public
HTTPS, real shared sessions, sanitized evidence, scans, signatures, and canary
results.

**Independent test**: Exercise staging against one candidate, rotate and restore
sessions, detect a canary regression, and restore accepted digests without a
rebuild.

### Tests for User Story 3

- [x] T041 [P] [US3] Add schema, confidentiality, candidate-identity, browser-attempt, unavailable-gate, and aggregate-decision tests to `tools/release/verify-sync-evidence.spec.mjs`
- [x] T042 [P] [US3] Add public HTTPS, headers, readiness, Redis failure, graceful shutdown, image identity, low-cardinality telemetry, and injected alert-threshold assertions to `deployment/smoke.spec.mjs` and `apps/sync-gateway/src/sync-observability.spec.ts`
- [x] T043 [P] [US3] Add staging canary and digest-only rollback tests to `tools/release/sync-promotion.spec.mjs`
- [x] T044 [P] [US3] Add protected GitHub OAuth, LFS EPUB/PDF, two-client, restore, conflict, interruption, permission, revocation, replica-restart, fixed-profile latency sampling, and scoped-cleanup journeys to `apps/omnia-reader-e2e/src/sync-live-github.spec.ts`
- [x] T045 [P] [US3] Add trace, IPC, log, report, redirect, evidence, and synchronized-record canary tests to `tools/release/scan-sync-evidence.spec.mjs`

### Implementation for User Story 3

- [x] T046 [US3] Implement the evidence validator and aggregator in `tools/release/verify-sync-evidence.mjs`
- [x] T047 [US3] Integrate sync evidence into `tools/release/verify-release.mjs` and focused release integration tests
- [x] T048 [US3] Implement the artifact canary scanner in `tools/release/scan-sync-evidence.mjs`
- [x] T049 [US3] Implement sanitized low-cardinality sync telemetry in `apps/sync-gateway/src/sync-observability.ts` and `apps/sync-gateway/src/app.ts`, then extend `deployment/smoke.sh` with bounded health, headers, proxy, Redis readiness, alert, and shutdown checks
- [x] T050 [US3] Implement digest-only staging, canary, acceptance, and rollback in `tools/release/sync-promotion.mjs` and document protected inputs in `deployment/gateway.env.example`
- [x] T051 [US3] Add a protected live GitHub workflow that rejects untrusted PR execution and uploads only sanitized evidence in `.github/workflows/sync-live-github.yml`
- [x] T052 [US3] Add build-once OCI digest, SBOM, provenance, scan, signing, canary, and rollback jobs pinned by full commits in `.github/workflows/sync-release.yml`
- [x] T053 [US3] Add deterministic container smoke and evidence gates to `.github/workflows/verify.yml`
- [x] T054 [US3] Document routes, readiness, native handoff, Redis rotation/restore, and safe errors in `docs/sync-gateway-api.md`
- [x] T055 [US3] Document promotion, canary thresholds, rollback, evidence retention, unavailable gates, and diagnostics in `docs/release-and-rollback.md`

### Verification for User Story 3

- [x] T056 [US3] Run `npm run container:smoke`, `npm run release:test`, `npm run release:verify`, and new evidence/promotion tests; record a persistent Docker blocker in `specs/015-sync-stability/quickstart.md`
- [x] T057 [US3] Run protected GitHub and immutable release workflows for the exact candidate or record unavailable staging, credential, registry, signing, and deployment gates in `specs/015-sync-stability/quickstart.md`

**Checkpoint**: User Story 3 produces a reproducible decision for one candidate
and supports digest-only rollback.

---

## Phase 5: User Story 4 - Understand Provider Maturity (Priority: P2)

**Goal**: Readers see GitHub's evidence-backed support status and MEGA's
experimental status in setup, activity, success, failure, restart, and recovery
without relying on color.

**Independent test**: Supply supported and experimental presentation metadata
to the provider/status surfaces across keyboard, touch, screen-reader, and
narrow-viewport journeys; each value remains stable after success, failure, and
restart. Production GitHub stays experimental until T074.

### Tests for User Story 4

- [x] T058 [P] [US4] Add maturity-policy and history-independence assertions to `libs/sync/core/src/lib/sync-provider-selection.spec.ts`
- [x] T059 [P] [US4] Add card label, consequence, screen-reader, keyboard, touch, and narrow-viewport assertions to `apps/omnia-reader/src/app/features/settings/sync-settings-page.component.spec.ts`
- [x] T060 [P] [US4] Add ready/syncing/success/error/recovery maturity assertions to `apps/omnia-reader/src/app/navigation/navigation.component.spec.ts` and `apps/omnia-reader/src/app/sync-connection-status.service.spec.ts`
- [x] T061 [P] [US4] Add axe, keyboard, focus, touch, restart, and color-independent journeys to `apps/omnia-reader-e2e/src/sync-accessibility.spec.ts`

### Implementation for User Story 4

- [x] T062 [US4] Add centralized provider presentation metadata with both providers initially experimental in `libs/sync/core/src/lib/sync-provider-selection.ts` and `libs/sync/core/src/index.ts`
- [x] T063 [US4] Render maturity labels and consequences in `apps/omnia-reader/src/app/features/settings/sync-settings-page.component.ts` and `.html`
- [x] T064 [US4] Carry maturity through toolbar and recovery status in `apps/omnia-reader/src/app/sync-connection-status.service.ts`, `apps/omnia-reader/src/app/navigation/navigation.component.ts`, and `.html`

### Verification for User Story 4

- [x] T065 [US4] Run `npx nx test sync-core --skip-nx-cache`, `npx nx test omnia-reader --skip-nx-cache`, and the Chromium/Firefox/WebKit `sync-accessibility.spec.ts` matrix; record results in `specs/015-sync-stability/quickstart.md`

**Checkpoint**: User Story 4 identifies maturity on every relevant surface and
remains independently accessible.

---

## Final Phase: Cross-Cutting Acceptance and Promotion

- [x] T066 Reconcile all artifacts under `specs/015-sync-stability/` with implementation discoveries
- [x] T067 Run `npx nx run-many -t lint --all --skip-nx-cache` and record results in `specs/015-sync-stability/quickstart.md`
- [x] T068 Run production builds for `omnia-reader` and `sync-gateway` with `--skip-nx-cache`, recording evidence in `specs/015-sync-stability/quickstart.md`
- [x] T069 Run `npm audit --omit=dev`, `npm run release:test`, `npm run release:verify`, and `git diff --check`, recording results in `specs/015-sync-stability/quickstart.md`
- [x] T070 Run `$verify-omnia-reader` and preserve exact deterministic, browser, Redis, native, container, provider, and release evidence in `specs/015-sync-stability/quickstart.md`
- [x] T071 Run `$review-omnia-reader` across sync, gateway security, native authority, accessibility, CI, deployment, and release changes and resolve findings
- [x] T072 Update `docs/universal-reader-plan.md` only with verified status, architecture, release gates, and unavailable external evidence
- [x] T073 Validate one immutable candidate against `specs/015-sync-stability/contracts/sync-release-evidence.md`; leave GitHub experimental when any mandatory gate fails or is unavailable
- [ ] T074 Change GitHub maturity to `supported` in `libs/sync/core/src/lib/sync-provider-selection.ts` only after T073 accepts the evidence; keep MEGA experimental

## Dependencies and Execution Order

- Phase 1 freezes gate identities, native dependency choices, and evidence
  fixtures before behavior changes.
- US1 and US2 are P1. Start US1 first because its known red selector is the
  smallest proof; native US2 may proceed after Phase 1.
- US3 consumes US1 browser evidence and US2 session/native evidence, though its
  validator and workflow tests may be authored earlier.
- US4 is independently testable after Phase 1, but GitHub's final `supported`
  value is deferred to T074.
- Tests precede corresponding implementation. Tasks sharing a file run
  sequentially even if surrounding work is parallel.
- Final acceptance depends on all story checkpoints. T074 depends on T073.

## Parallel Opportunities

- After Phase 1, T006/T010, T019/T021/T022/T024/T026, T041/T044/T045, and
  T058/T061 own distinct test paths.
- US1 convergence and US4 presentation can progress in parallel until final
  promotion.
- US2 TypeScript, Rust, and gateway handoff work can split after the native
  contract and dependency decisions are fixed.
- US3 evidence validation, container smoke, and protected workflow work own
  different paths; promotion waits for all three.

## Parallel Example: User Story 2

```text
T022: TypeScript transport contract in libs/sync/native/
T023: Rust broker contract in src-tauri/src/
T024: gateway/native handoff contract in apps/sync-gateway/ and src-tauri/src/
T026: packaged black-box journey in apps/omnia-reader-e2e/src/native/
```

## Implementation Strategy

1. Complete Phase 1.
2. Complete US1 through T018 as the MVP and re-run the known red Chromium gate.
3. Complete US2, then US3 and US4 without advertising GitHub as supported.
4. Run cross-cutting acceptance and change maturity only after T073 accepts one
   immutable candidate.

## Completion Rules

- Mark a task `[x]` only after its artifact or exact command is complete.
- Preserve unrelated Feature 014 changes; do not stage or rewrite them here.
- Keep commits narrow and aligned with verified vertical slices.
- Do not change existing synchronized record schemas, merge ordering,
  tombstones, backup format, or journal acknowledgement beyond the approved
  additive preference document and typed preference payload amendment.
- Report unavailable browser, provider, credentialed, native, emulator,
  physical-device, registry, signing, and deployment gates explicitly.

---

## Phase 6: Convergence - Reader Preferences and Release Baseline

**Goal**: Add durable provider-neutral EPUB/PDF preference synchronization,
repair the release baseline, and qualify the exact GitHub distributable without
weakening existing synchronization semantics.

- [x] T075 Amend Feature 015 specification, data model, research, contracts, plan, checklist, and append-only task traceability for portable preferences
- [x] T076 [P] Add preference schema, validation, canonical serialization, per-field register merge, and malformed-input tests in `libs/reader/domain/`
- [x] T077 [P] Add IndexedDB v10-to-v11 migration, atomic preference/outbox, recovery, acknowledgement, and synchronization-metadata tests in `libs/library/data-access/`
- [x] T078 [P] Add provider-neutral preference document, manifest capability, typed journal payload, remote-first baseline, seeding, retry, and verification tests in `libs/sync/core/`
- [x] T079 [P] Add application orchestration and next-open preference application tests in `apps/omnia-reader/src/app/`
- [x] T080 [P] Add simulated and live two-device preference convergence, clean-profile restore, invalid-input, interruption, and secret-scan journeys in `apps/omnia-reader-e2e/`
- [x] T081 Implement version 1 `ReaderPreferenceSyncState`, field registers, validation, canonical serialization, and deterministic merge in the provider-neutral domain
- [x] T082 Upgrade IndexedDB to version 11 and implement atomic preference-plus-outbox persistence, relay recovery, acknowledgement, and sync metadata in `libs/library/data-access/`
- [x] T083 Implement `.omnia-reader/preferences/state.json`, `reader-preferences` capability negotiation, typed preference journal operations, remote-first baseline, empty-destination seeding, and verified acknowledgement in `libs/sync/core/`
- [x] T084 Integrate preference relay and incoming persistence with synchronization orchestration while deferring renderer application until next open or reload in `apps/omnia-reader/src/app/`
- [x] T085 Extend simulated and protected live GitHub evidence to prove progress plus preferences converge across two isolated clients and restore to a clean replacement profile
- [x] T086 Repair the remaining Chromium and WebKit annotation/navigation acceptance failures with no retries, flakes, skips, or relaxed assertions
- [x] T087 Repair Linux packaged native startup and prove the fixture opens through the packaged synchronization journey

Verification: [Task reconciliation and exact evidence](../022-first-release-reliability/sprint-022-task-reconciliation.md).

- [ ] T088 Provision the Android SDK deterministically in CI and make the Android-emulator packaged synchronization gate executable
- [x] T089 Complete T053 deterministic container CI and current-image security/readiness/shutdown evidence
- [ ] T090 Complete T038 packaged Linux, Windows, macOS, and Android-emulator synchronization targets
- [ ] T091 Complete T040 real-Redis lifecycle and packaged synchronization evidence
- [ ] T092 Run Spec Kit analysis, `$verify-omnia-reader`, `$review-omnia-reader`, formatting, lint, builds, and complete mandatory browser matrices; reconcile documentation and evidence
- [ ] T093 Require a green `Verify` run on `dev`, merge that exact candidate to `main`, then activate the protected stagingHub workflows and provision the GitHub App, disposable private repositories, public HTTPS staging, Redis, protected runners/environments, signing, and control drivers
- [ ] T094 Produce an accepted evidence manifest with no missing, failed, unavailable, skipped, retried, flaky, or insufficient-attempt mandatory gate before T074
- [ ] T095 After T074, rerun the complete evidence set for the exact supported distributable commit; revert GitHub maturity to experimental if that post-promotion evidence is not accepted

### Phase 6 Dependencies

- T076-T080 precede their corresponding implementation tasks T081-T085.
- T081 precedes T082-T084; T082 and T083 precede T084; T084 precedes T085.
- T086-T091 may proceed independently after T075, but all are required by T092.
- T093 requires T092 and a fully green `dev` Verify run. T094 requires T085 and
  T093. T074 still requires T094; T095 follows T074 and binds qualification to
  the exact supported distributable commit.

## Sprint T018 backup rehearsal

- [x] T102 Add real exported-archive restore in an empty replacement context with exact editions, association, reading records and preference assertions.
- [x] T103 Run the rehearsal on Chromium, Firefox and WebKit without retries; retain archive/inventory evidence and commands, and review the test boundary.

### Sprint 022 convergence gate correction

- [x] T100 Explicitly disable Playwright retries in the convergence target and inspect resolved CI configuration for all three browsers.
- [x] T101 Retain the first Firefox convergence failure and obtain three consecutive zero-retry passes per browser on the corrected candidate; distinguish the successful gate from an unproven product-code fix.

## Sprint T013 implementation slices

- [x] T096 Add loopback simulated-gateway tests for binary integrity, request limits, unsupported routes, and shutdown; adapt the shared browser fixture without changing its behavior.
- [x] T097 Extend packaged Linux acceptance with source/replacement profiles, real broker synchronization, and exact PDF bytes, progress and annotation assertions.
- [x] T098 Run fixture regressions, lint, and the actual Debian package journey; retain exact candidate/artifact evidence and failures. Keep T038/T090 open for their remaining platform and protected-conformance gates.
- [x] T099 Fix native-only shell CSP and build/serve wiring so binary IPC remains raw; add a policy regression test, preserve web policy, and rerun the packaged replacement-profile journey.

## Sprint T077–T078: PWA update recovery

- [x] Verify queued PDF progress survives a real service-worker update and reload.
- [x] Restart the updated persistent profile offline and verify exact EPUB/PDF bytes, library access, PDF resume, queued operations, and reader preferences.
- [x] Include the regression in the hosted production-PWA gate and retain [commands and artifact identities](sprint-022-pwa-update.md).

## Sprint T080: composite replacement-device recovery

- [x] Preserve already-published missing-edition metadata without weakening new-upload integrity guards.
- [x] Keep format resolutions causal and their mutation records bounded to affected groupings.
- [x] Verify clean-profile recovery, exclusions, unavailable editions, both readable formats, repeat sync, and file repair through both deterministic providers in all three browser engines. See [commands and artifact identity](sprint-022-composite-replacement.md).

## Sprint T064: actual process termination

- [x] Add independently verified post-commit response-control hooks to the shared simulated provider fixture.
- [x] Verify isolated Chromium ownership, process group, and session before signalling.
- [x] Terminate at object commit, manifest commit, and before local acknowledgement for both simulated providers.
- [x] Restart the same persistent profile and verify retained bytes, membership, reading position, empty recovered pending work, and no duplicate remote publication.

Evidence: [Actual process termination and recovery](sprint-022-termination-boundaries.md). Refs #64.

## Sprint #67 protected cookie lifetime

- [x] Reproduce the expired synthetic cookie after hard stop with a live control and no server deletion.
- [x] Verify Max-Age, Expires, sibling deadlines, provider path isolation, replacement, legacy rejection and process-only sessions in Rust.
- [x] Persist only deadline-bearing authority using the original cookie store's parsed lifetime and an absolute protected limit.
- [x] Rebuild the debug Debian package and run isolated revocation and expiry journeys.
- [ ] Verify packaged credentials on Windows and Apple Silicon when available.
- [x] Verify local provider disconnect before remote deletion, including remote failure, cancellation, stale responses and sibling preservation.

Evidence is in the [Linux protected credential receipt](sprint-022-credential-linux.md).

## Keyboard recovery after automatic sync interruption (#9)

- [x] Reproduce loss of focus during cancellation and resume.
- [x] Keep focus on the status group and verify the keyboard journey.

Both component focus assertions failed before the change. All 226 app tests,
both lint targets and the production build passed afterwards. The initial
bundle was 633.56 kB against a 500 kB warning threshold. The six simulated
browser cases passed without retries. The MEGA case verifies the focus
target, one Tab to Resume sync, one uploaded object and an empty pending
queue after resume. Live accounts and mobile assistive technology remain
outside this check.

```bash
node node_modules/.bin/nx build omnia-reader --outputPath=dist/apps/omnia-9-sync --skip-nx-cache --outputStyle=static
node node_modules/.bin/nx test omnia-reader --skip-nx-cache --outputStyle=static
node node_modules/.bin/nx run-many -t lint -p omnia-reader omnia-reader-e2e --skip-nx-cache --outputStyle=static
# Run in a separate terminal during Playwright.
node tools/serve-built-app.mjs dist/apps/omnia-9-sync/browser 4513
FIREFOX_E2E=1 BASE_URL=http://localhost:4513 node node_modules/.bin/playwright test -c apps/omnia-reader-e2e/playwright.config.ts sync.spec.ts --grep "cancels an automatic publication upload|offers reconnection when GitHub authorization" --project=chromium --project=firefox --project=webkit --workers=1 --retries=0 --trace=retain-on-failure --output=dist/omnia9sync-results --reporter=line,json
```

## Manual provider backoff (#70)

- [x] Verify manual 429 persistence, provider isolation and expiry.
- [x] Verify manual controls and simulated recovery after reload and reconnect.
- [ ] Qualify the live GitHub path on disposable staging when available.

The original Chromium repository 429 displayed an alert but left no stored
deadline. The original component tests also showed manual errors bypassed
the scheduler. A second test reproduced an earlier tab ignoring an extended
deadline. On the first fix, opening the library during a manual 429 still
issued a metadata probe. The final change checks the selected provider
before synchronized recovery and leaves local file selection available.

The production manifest SHA-256 for the local verification was
`1ca5ee176a48aa745a7d8ffc47fdbeb846ba6e5f355283abb3a9c4c505f639e6`.
The build passed with a 633.89 kB initial bundle against a 500 kB warning
threshold. All 266 sync-core and 229 app tests passed. All three lint
targets passed.

```bash
node node_modules/.bin/nx build omnia-reader --outputPath=dist/apps/omnia-70-guard --skip-nx-cache --outputStyle=static
node node_modules/.bin/nx test sync-core --skip-nx-cache --outputStyle=static
node node_modules/.bin/nx test omnia-reader --skip-nx-cache --outputStyle=static
node node_modules/.bin/nx run-many -t lint -p omnia-reader omnia-reader-e2e sync-core --skip-nx-cache --outputStyle=static
# Serve in a separate terminal.
node tools/serve-built-app.mjs dist/apps/omnia-70-guard/browser 4527
FIREFOX_E2E=1 BASE_URL=http://localhost:4527 node node_modules/.bin/playwright test -c apps/omnia-reader-e2e/playwright.config.ts sync.spec.ts sync-convergence.spec.ts --grep "persisted retry time|backs off safely when GitHub rate limits|offers reconnection when GitHub authorization|cancels an automatic publication upload" --project=chromium --project=firefox --project=webkit --workers=1 --retries=0 --trace=retain-on-failure --output=dist/omnia70final-results --reporter=line,json
```

All 12 browser cases passed without retries. The simulated GitHub case
kept the same deadline through reload and offline/online events, issued
no premature uploads and cleared the queue after the delay. The simulated
service and clock do not establish live GitHub acceptance.
