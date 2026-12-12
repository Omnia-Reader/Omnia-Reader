# Feature Specification: Production-Ready Synchronization

**Feature Directory**: `015-sync-stability`

**Created**: 2026-09-11

**Status**: Approved for implementation

**Input**: User description: "Finalize the synchronization feature to reach a stable, production-ready version."

## Outcome and Scope _(mandatory)_

**Outcome**: Readers can rely on GitHub synchronization as a stable feature in
production: two devices converge without data loss, local reading remains
authoritative during failures, authentication and provider disruptions recover
safely, and operators have repeatable evidence that the deployed service is
secure and recoverable. MEGA remains clearly identified as experimental until
its independent live-provider acceptance gates pass.

**In scope**:

- Promote the existing GitHub and Git LFS synchronization path from a tested
  implementation to a production-supported capability.
- Make complete two-device convergence, interruption, conflict, deletion, and
  recovery journeys mandatory release evidence on every supported browser.
- Validate authentication, authorization changes, provider throttling, large
  publication transfer, service restart, and shared-session behavior against a
  disposable live GitHub environment reached through HTTPS.
- Validate the supported desktop and Android hosts against the same observable
  synchronization contract before those packages advertise stable sync.
- Establish deployment, monitoring, canary, rollback, image-integrity, and
  incident-diagnostic evidence for the synchronization service.
- Present provider maturity and unavailable capabilities truthfully to readers.
- Synchronize portable EPUB and PDF reading preferences independently per
  field without synchronizing provider or device configuration.

**Non-goals**:

- Change the current library, progress, bookmark, annotation, publication, or
  tombstone semantics beyond the approved additive reader-preference state.
- Synchronize repository selection, authentication, credentials, provider
  configuration, synchronization-service settings, or hardware-specific state.
- Require partial-transfer or byte-range resume; safe whole-transfer retry is
  sufficient for this stability milestone.
- Guarantee delivery after a browser or operating system forcibly terminates
  the application; durable pending work must instead resume on the next run.
- Promote MEGA to stable before its separate live account, quota, race,
  interruption, session, and production-image gates pass.
- Change reader rendering, library management, or the unrelated cross-platform
  performance feature except where a synchronization release gate directly
  exercises those surfaces.

## User Scenarios and Testing _(mandatory)_

### User Story 1 - Trust synchronization across devices (Priority: P1)

A reader connects a private GitHub destination, imports EPUB and PDF books, and
uses two devices. Publications, progress, bookmarks, highlights, notes, and
deletions converge without either device losing a valid contribution. Portable
EPUB and PDF reading preferences converge without one field overwriting an
independent field changed on the other device.

**Why this priority**: Cross-device convergence without loss is the core promise
that must be true before synchronization can be called stable.

**Independent test**: Start with two clean application profiles and a clean
private destination, create distinct changes on both profiles, synchronize in
both directions, and verify identical valid library state and exact publication
bytes on both profiles and at the remote destination.

**Acceptance scenarios**:

1. **Given** two clean devices connected to the same empty destination, **When**
   each device contributes different reading state and one device contributes
   an EPUB and a PDF, **Then** both devices converge on every valid contribution
   and restore publication bytes matching the original editions.
2. **Given** one device is offline while both devices edit different records,
   **When** the offline device reconnects and synchronization completes,
   **Then** deterministic merging preserves both contributions and no stale
   record resurrects a deletion tombstone.
3. **Given** a previously synchronized destination and a clean replacement
   device, **When** the reader reconnects that destination, **Then** the complete
   readable library and reading state can be restored without access to the
   original device.
4. **Given** two devices change different reading-preference fields, **When**
   they synchronize in either order, **Then** both fields converge and neither
   valid change is discarded.
5. **Given** an upgraded device has legacy local preferences and the destination
   already contains reader-preference state, **When** it synchronizes for the
   first time, **Then** the remote state is adopted as the baseline without an
   unversioned local value overwriting it.

---

### User Story 2 - Recover safely from real failures (Priority: P1)

A reader can continue reading and editing locally when authentication expires,
permissions change, the network disappears, the provider throttles requests, a
transfer is interrupted, or the synchronization service restarts. The reader
sees a safe next action, and pending work succeeds later without duplication or
data loss.

**Why this priority**: A feature that succeeds only on an uninterrupted path is
not production-stable and could undermine the offline-first product promise.

**Independent test**: Inject each supported failure into a live-provider
journey, confirm the local operation remains durable and usable, restore the
dependency or authorization, and verify one successful convergence without
dangling publication references or duplicated records.

**Acceptance scenarios**:

1. **Given** a publication upload is interrupted before publication, **When**
   the reader retries after connectivity returns, **Then** no incomplete remote
   reference is visible and the exact publication is eventually synchronized.
2. **Given** a provider session expires or repository permission is removed,
   **When** synchronization runs, **Then** local reading continues, the user sees
   a provider-independent recovery action, and unrelated destination or library
   state is retained.
3. **Given** a provider throttles synchronization, **When** local changes keep
   arriving, **Then** automatic work observes the retry deadline without a
   request burst and later converges all pending changes.
4. **Given** the synchronization service is restarted during active use,
   **When** the user resumes synchronization, **Then** valid sessions and
   pending local work recover according to the documented availability policy.

---

### User Story 3 - Operate synchronization with confidence (Priority: P2)

An operator can deploy a specific synchronization release, verify its health
through the public HTTPS route, detect actionable failures without exposing
credentials, rotate service keys, restore shared session state, canary a new
version, and roll back application code without losing readers' local data.

**Why this priority**: Repeatable operational recovery is required to keep a
functionally correct feature dependable after deployment.

**Independent test**: Promote one immutable release through a staging canary,
run the complete readiness probe and credentialed smoke journey, rotate the
active session key, restart service replicas, restore a session-store backup,
and execute the documented rollback while local libraries remain usable.

**Acceptance scenarios**:

1. **Given** a candidate release and production-shaped staging environment,
   **When** the operator runs the release gate, **Then** the exact deployed
   artifacts, public security boundary, provider connection, session
   continuity, and recovery journey are verified before promotion.
2. **Given** a canary exposes an actionable synchronization regression, **When**
   the operator invokes rollback, **Then** service traffic returns to the last
   accepted version without rolling back durable local schemas or deleting
   pending reader work.
3. **Given** diagnostic logs and reports from successful and failed journeys,
   **When** they are inspected or exported, **Then** they contain sufficient
   correlation and outcome information but no credentials, reusable sessions,
   provider transfer URLs, publication contents, or provider-controlled error
   text.

---

### User Story 4 - Understand provider maturity (Priority: P2)

A reader can distinguish the supported GitHub synchronization path from the
experimental MEGA path before connecting a provider and whenever recovery help
is shown.

**Why this priority**: Truthful maturity labels prevent an implemented but
unproven provider from weakening the stable release claim.

**Independent test**: Exercise supported and experimental presentation metadata
in isolation across synchronization setup and recovery on every supported
viewport. Verify that each supplied maturity is announced consistently and that
historical success cannot change it. The production GitHub value remains
experimental until the final candidate evidence is accepted.

**Acceptance scenarios**:

1. **Given** a reader opens synchronization setup, **When** provider choices are
   displayed, **Then** the supported and experimental providers have distinct,
   accessible maturity labels and concise consequences.
2. **Given** an experimental-provider session has succeeded previously,
   **When** the reader returns after restart or sees an error, **Then** the
   experimental label remains truthful and historical success is not presented
   as production support.

### Edge Cases

- Two devices concurrently create, update, or delete the same logical record;
  deterministic conflict rules converge and deletion tombstones are not
  silently resurrected.
- Two devices concurrently change different preference fields; both changes
  survive. Concurrent changes to the same field converge by revision, device
  identity, and immutable change identity, independent of arrival order.
- A preference document contains an invalid or duplicate field, malformed
  revision, unknown field, oversized content, or future schema; synchronization
  rejects it without changing valid local preferences.
- Remote preferences arrive while a publication is open; they are persisted
  immediately but do not alter that renderer until the publication is reopened
  or reloaded.
- A remote manifest, child record, pointer, publication, declared size, or
  digest is malformed, inconsistent, missing, duplicated, or from an unknown
  future schema; synchronization fails closed while valid local data remains
  usable and the unsafe remote material is not imported.
- A destination is switched while work is pending; work and success history
  remain scoped to the correct destination and never leak into the new one.
- Authentication is cancelled, refreshed concurrently, revoked by webhook, or
  invalidated during disconnect; no detached authority remains usable.
- A large transfer is cancelled, the browser closes, the service restarts, or
  the network fails at each publication-ordering boundary; retry never exposes
  an incomplete publication or acknowledges unfinished local work.
- The session store is temporarily unavailable or restored from backup; the
  gateway fails closed and the application remains locally usable.
- Narrow viewport, keyboard-only, touch, and screen-reader users can identify
  synchronization state, cancel a transfer, and reach the correct recovery
  action without relying on color or pointer hover.

## Requirements _(mandatory)_

### Functional Requirements

- **FR-001**: Omnia Reader MUST synchronize exact EPUB and PDF editions,
  library membership, per-device progress, bookmarks, annotations, their
  deletion tombstones, preferred editions, and portable EPUB/PDF reading
  preferences between two devices through the supported provider.
- **FR-002**: Omnia Reader MUST converge distinct valid contributions from two
  devices deterministically without silently discarding data or resurrecting a
  stale deletion.
- **FR-003**: A clean replacement device MUST be able to restore the complete
  synchronized library and reading state from the configured destination.
- **FR-004**: Local imports, reading, progress, bookmarks, annotations, and
  library management MUST remain available when synchronization is absent,
  offline, throttled, unauthorized, interrupted, or unavailable.
- **FR-005**: Local durable work MUST be recorded before synchronization is
  attempted and MUST remain pending until the corresponding remote outcome is
  confirmed.
- **FR-006**: Remote records and publication bytes MUST be rejected before
  import when their schema, identity, declared size, digest, path, media type,
  or root ownership is invalid.
- **FR-007**: Publication bytes MUST become remotely referenceable only after
  the complete immutable object has been uploaded and a provider read-after-write
  check confirms its declared size and SHA-256 digest. Only then may the
  manifest or pointer referencing it be published.
- **FR-008**: Interrupted, cancelled, or timed-out synchronization MUST preserve
  a retryable local operation and MUST NOT leave a dangling remote publication
  reference.
- **FR-009**: Authentication cancellation, expiry, revocation, refresh failure,
  disconnect, and destination-permission loss MUST expose a safe recovery action
  without clearing unrelated reader data or displaying provider-controlled
  error text.
- **FR-010**: Provider throttling MUST delay automatic retries according to a
  bounded retry deadline and MUST coalesce new local work rather than producing
  a request burst. At most one automatic synchronization may be active per
  destination, and no retry may start before a valid `Retry-After` deadline.
- **FR-011**: Synchronization success, failure, cancellation, offline state,
  pending work, active transfer progress, provider maturity, and next action
  MUST remain truthful after navigation and application restart.
- **FR-012**: Browser-readable code MUST reach the production synchronization
  service only through the application's authenticated HTTPS origin. Packaged
  hosts MUST use a narrow privileged platform boundary that is restricted to
  the configured HTTPS service and does not expose reusable authority to the
  application webview. Both paths MUST fail closed when required provider or
  session configuration is incomplete.
- **FR-013**: Reusable provider authority and service secrets MUST never be
  stored in browser-readable application data, synchronized documents, URLs,
  publication metadata, or diagnostic output.
- **FR-014**: A production deployment MUST preserve active session continuity
  across the supported service restart and replica lifecycle and MUST define a
  tested recovery procedure for shared session-state loss.
- **FR-015**: Every production artifact MUST have an immutable identity and MUST
  pass the required integrity, vulnerability, and authenticity checks before
  promotion.
- **FR-016**: Operators MUST be able to canary and roll back a synchronization
  service release without reversing durable local schemas or deleting local
  libraries and pending operations.
- **FR-017**: Complete simulated two-device synchronization and recovery
  journeys MUST run as mandatory release gates rather than optional tests.
- **FR-018**: Live credentialed GitHub conformance MUST pass through the same
  public HTTPS boundary and provider permissions used by the release
  environment. Production-shaped staging means the release container images,
  public reverse proxy, HTTPS, shared Redis session store, and disposable private
  GitHub destination are used without test-only authentication or provider
  control routes.
- **FR-019**: The stable synchronization contract MUST be verified on Chromium,
  Firefox, WebKit, Linux, Windows, and macOS packaged desktop hosts, and an
  Android emulator;
  any unavailable physical-device gate MUST be reported explicitly before a
  distribution claim is made.
- **FR-020**: GitHub synchronization MUST be presented as supported only after
  all mandatory release evidence passes; MEGA MUST remain labeled experimental
  until its independent completion gates pass.
- **FR-021**: Omnia Reader MUST synchronize EPUB theme, font family, font size,
  line height, paragraph spacing, margins, maximum line width, flow, and spread,
  plus PDF zoom mode, zoom percentage, and rotation, as independent fields.
- **FR-022**: Every synchronized preference field MUST be a validated bounded
  register containing its value, monotonic revision, device identity, and
  immutable change identity. Concurrent values MUST resolve deterministically
  by revision, device identity, then change identity without wall-clock
  authority.
- **FR-023**: A local preference mutation and its preference outbox record MUST
  commit atomically. Pending preference work MUST survive failure, cancellation,
  throttling, and restart until the remote state is reread and verified.
- **FR-024**: On first upgraded synchronization, existing remote preference
  state MUST be authoritative. When no remote state exists, the first upgraded
  device MAY seed it from stored preferences, but unchanged defaults MUST NOT
  create work and unversioned legacy values MUST NOT overwrite remote state.
- **FR-025**: Valid remotely received preferences MUST be persisted immediately
  and MUST affect rendering only when the next publication is opened or the
  current publication is explicitly reloaded.

### Key Entities and Durable State _(include when data changes)_

- **Synchronization destination**: The provider-scoped remote root selected by
  a reader. Readiness, pending work, history, and recovery state belong to one
  destination and must not transfer implicitly to another.
- **Pending synchronization operation**: Durable evidence that a completed
  local mutation still requires a confirmed remote outcome. It survives
  failure, cancellation, restart, and provider throttling until acknowledged.
- **Provider session**: Server-held authority for one provider and reader
  session. Its lifecycle includes creation, rotation, revocation, expiry,
  restart continuity, and fail-closed recovery.
- **Release evidence set**: The immutable collection of automated, browser,
  live-provider, deployment, security, and recovery results that authorizes a
  specific synchronization release and provider-maturity label.
- **Reader preference synchronization state**: The canonical versioned
  `.omnia-reader/preferences/state.json` document containing one deterministic
  register per portable EPUB/PDF preference field.
- **Existing synchronization records**: Current manifests, publications,
  progress, bookmarks, annotations, exclusions, and tombstones retain their
  existing identities and merge semantics; the additive reader-preference
  document does not alter those records or introduce an incompatible schema.

### Quality and Boundary Requirements _(mandatory)_

**Offline and recovery**

- Every failure exercise must prove that the local library remains readable and
  editable, unfinished work remains recoverable, and a later valid attempt
  converges exactly once without manual data repair.
- Service, browser, and network restart tests must cover interruption before
  upload, after object upload but before publication, during document conflict,
  and before local acknowledgement.

**Security and trust**

- Live and simulated tests must treat provider responses and synchronized data
  as hostile and verify path, schema, size, digest, content-type, authorization,
  origin, and request-forgery boundaries before state changes.
- Credential scans must cover browser storage, synchronized data, generated
  reports, application and gateway logs, redirect locations, and transfer
  metadata using unique test-only canaries.
- Production promotion requires a reviewed vulnerability result, signed release
  artifacts, immutable artifact identities, and non-sensitive externally
  observable errors.

**Accessibility and interaction**

- Provider labels, synchronization status, transfer progress, cancellation, and
  recovery actions must expose accessible names and state, remain keyboard and
  touch operable, announce meaningful state changes, preserve focus after
  cancellation or errors, and not rely on color alone.

**Platform and compatibility**

- Mandatory browser evidence covers current supported Chromium, Firefox, and
  WebKit engines with isolated persistent profiles and exact publication-byte
  assertions.
- Packaged desktop and Android evidence covers provider connection, one complete
  synchronization, restart, offline local use, and recovery from one
  authorization or network failure. Physical-device evidence is required for a
  physical-device support claim and otherwise remains explicitly unverified.
- Provider-specific capabilities may have different maturity labels, but they
  must preserve the same local-first data and security guarantees.

**Lifecycle and performance**

- The synchronization staging profile uses two logical CPUs, 4 GiB of memory,
  100 ms round-trip latency, 10 Mbit/s symmetric bandwidth, no injected packet
  loss, the one-second reading-state quiet period, and the ten-second active
  remote-revision poll. It records 20 warm-up and at least 200 measured targeted
  reading-state attempts per candidate.
- Under the documented staging network profile, 95 percent of targeted
  reading-state synchronization attempts complete within 2 seconds after their
  configured quiet period, and an unchanged synchronization performs no
  publication transfer.
- A 25 MiB publication synchronization must expose monotonic progress, remain
  cancellable, and leave no dangling reference after cancellation. The native
  broker may retain at most 8 MiB of unacknowledged body data per transfer and
  its additional resident memory must remain within 64 MiB of the post-session
  idle baseline in the controlled Linux and Android profiles.
- Visible polling, throttling, queued work, navigation, and teardown must not
  create duplicate concurrent synchronization, unbounded timers, or request
  bursts.

**Migration and compatibility**

- The existing synchronization schema and valid persisted provider selections,
  pending operations, histories, and sessions must remain compatible through
  the stabilization release.
- IndexedDB version 11 migration MUST preserve existing preferences, create the
  preference outbox and synchronization metadata stores, and implement the
  remote-first or empty-destination seeding rules without publishing unchanged
  defaults.
- Release rollback may revert application or service code only when the prior
  version can safely read all durable state produced by the candidate. Durable
  schemas use forward repair rather than destructive rollback.
- A corpus representing every supported current and legacy synchronization
  schema must pass restore, merge, rejection, and forward-compatibility checks
  before promotion.

**Operations and monitoring**

- The staging and canary environments must expose low-cardinality counts and
  latency distributions for synchronization outcomes, readiness failures,
  session renewal, provider throttling, cancellation, and recovery. Metrics and
  alerts must not contain account, repository, path, publication, credential, or
  session identifiers.
- Release evidence must prove that alert thresholds detect an injected readiness
  failure and elevated synchronization failure rate, and that the linked
  diagnostic correlation identifier resolves to sanitized application-owned
  logs.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: In three consecutive release-candidate runs per supported browser,
  two clean devices synchronize an EPUB and a PDF plus distinct progress,
  bookmark, annotation, deletion, preferred-edition, and reading-preference
  changes with 100 percent byte identity and no lost or resurrected record or
  preference field.
- **SC-002**: Every required interruption, conflict, authentication,
  authorization, throttling, restart, and corrupt-remote scenario preserves
  local usability and completes a successful retry without manual data repair.
- **SC-003**: In the documented staging network profile, at least 95 percent of
  targeted reading-state changes become visible on the second active device
  within 15 seconds, and at least 95 percent of manual targeted synchronizations
  finish within 2 seconds.
- **SC-004**: A 25 MiB publication can be synchronized, cancelled at each
  publication boundary, and retried successfully with zero incomplete remote
  references and monotonic user-visible progress.
- **SC-005**: Restarting or replacing synchronization service instances during
  a release exercise causes zero loss of valid shared sessions, local libraries,
  or pending operations under the documented availability policy.
- **SC-006**: Test-canary scans find zero credentials, reusable sessions,
  transfer URLs, provider-controlled messages, or publication contents in
  browser storage, synchronized records, redirects, logs, and release reports.
- **SC-007**: Keyboard, touch, narrow-viewport, and screen-reader acceptance
  journeys complete provider setup, status inspection, transfer cancellation,
  and recovery with no serious or critical accessibility violation.
- **SC-008**: One immutable candidate completes all mandatory deterministic,
  browser, packaged-host, credentialed-provider, deployment, security, canary,
  and rollback gates before GitHub synchronization is labeled stable.
- **SC-009**: Preference migration, different-field merge, same-field conflict,
  outbox crash recovery, invalid-document rejection, and next-open application
  tests pass with identical state regardless of synchronization order.

## Acceptance Evidence _(mandatory)_

- Focused contract evidence for deterministic merges, tombstones, operation
  acknowledgement, immutable publication ordering, preference registers and
  outbox recovery, input validation, retry deadlines, session rotation, and
  destination isolation.
- Mandatory two-device simulated-provider journeys for Git and MEGA on Chromium,
  Firefox, and WebKit, repeated three times against isolated profiles.
- Credentialed GitHub App and Git LFS journeys through a production-shaped HTTPS
  deployment, including setup, two-device convergence, clean-device restore,
  cancellation, conflict, token refresh, revocation, permission loss, rate
  limiting, large objects, disconnect, and service restart.
- Shared production-shaped session-store evidence for multiple service
  instances, key rotation, webhook invalidation, backup, restore, failover, and
  fail-closed unavailability.
- Packaged desktop and Android-emulator synchronization, offline restart, and
  recovery journeys; unavailable physical-device results must be listed rather
  than inferred.
- Container and release evidence for public-route security, streaming, health,
  shutdown, immutable artifact identity, vulnerability scanning, signing,
  canary promotion, monitoring, rollback, and post-rollback synchronization.
- A release report mapping every requirement and success criterion to an exact
  artifact, command, environment identity, observed result, and remaining
  unavailable boundary.

## Assumptions

Sprint #11 adds the deterministic container scenario to ordinary `Verify`.
It must bind the built web/gateway images to the checked-out revision, compare
their immutable image IDs with the running containers, retain successful
readiness and graceful-shutdown results, and clean up its isolated Compose
project on success or failure. This gate does not establish public HTTPS,
real Redis outage/recovery, credentialed provider, signing, or promotion evidence.

- GitHub and Git LFS are the supported priority synchronization provider for
  this milestone; MEGA remains available only with an experimental maturity
  label until a later promotion decision.
- Existing provider-neutral record schemas, tombstones, same-origin credential
  boundaries, and safe whole-transfer retry remain the baseline. The approved
  additive preference document and typed preference journal payload extend that
  baseline without changing existing record semantics.
- Disposable provider accounts, a private GitHub repository, HTTPS staging,
  multiple synchronization service instances, a production-shaped shared
  session store, supported browser engines, packaged desktop hosts, and an
  Android emulator can be made available for release acceptance.
- Provider outages and platform gates that cannot be exercised during a local
  run remain unverified; deterministic substitutes support development but do
  not satisfy the corresponding production gate.

### Regression: authorization survives overnight restart (2026-09-14)

A browser/PC restart must preserve an existing GitHub authorization and selected
repository when its bounded session remains valid. The default encrypted session
and persistent HttpOnly cookie lifetime is 30 days instead of 12 hours; an
explicit `OMNIA_SYNC_SESSION_TTL_MS` applies to both. Successful session checks
renew the cookie so a refreshed server token is not stranded behind the original
cookie expiry. Existing expired/deleted sessions cannot be recovered without
reconnecting; GitHub revocation, token expiry, and explicit disconnect remain
authoritative. Persistent server storage and a stable encryption key are required
across gateway restarts. No credentials enter JavaScript storage.

Regression verification: first reproduce overnight encrypted-store loss and
12-hour cookie expiry; then test recreated persistent stores, configured cookie
lifetime, cookie renewal, and existing token-refresh/revocation/disconnect paths.

Validation on 2026-09-14 with Node v26.5.0:

- Before the fix, focused Vitest reported two failures: the overnight file-store
  record was null and the cookie advertised `Max-Age=43200`.
- `npx vitest run --config apps/sync-gateway/vitest.config.ts`: 141 passed;
  two Redis integration cases unavailable, three opt-in browser cases run below.
- `OMNIA_SESSION_BROWSER_TEST=1 npx vitest run --config apps/sync-gateway/vitest.config.ts apps/sync-gateway/src/session-browser.spec.ts`:
  3 passed (Chromium, Firefox, WebKit persistent-profile restart, encrypted-store
  recreation after simulated overnight time, cookie identity and HttpOnly checks).
- `npx nx lint sync-gateway`: passed.
- `npx nx build sync-gateway --configuration production`: passed.
- Review: default and explicit TTL wiring cover memory/file/Redis construction;
  existing refresh, disconnect, revocation, and key-rotation tests pass. Cookie
  renewal does not rewrite server state or restore revoked authorization.
- Live GitHub, deployed Redis restart/HA, packaged native, and physical PC reboot
  remain unverified. No deployment or GitHub App configuration was changed.

Additional test type-check limitation: `npx tsc --noEmit -p
apps/sync-gateway/tsconfig.spec.json` finds no inputs because the existing app
configuration excludes the same spec files it includes. A temporary configuration
with that exclusion removed exposed existing test-fixture type errors (including
`MemoryGatewayAdapter`, generic Vitest assertions, and the revocation Redis fake).
This optional check is not green; executable Vitest, lint, and production build
results above are separate evidence.

### Compact provider status in the toolbar (2026-09-14)

Replace the toolbar's visible status/maturity text with the selected provider's
GitHub or MEGA icon and a distinct status badge. Preserve a 44px keyboard/touch
target linking to sync details, a provider-specific accessible label, a tooltip
with current status and last successful synchronization/recovery details, and
polite status announcements. Busy animation respects reduced motion. Retain the
experimental notice in provider settings. Local-only mode keeps a generic icon.
The existing single-selected-provider contract remains unchanged; simultaneous
provider statuses require independent scheduler state in a future feature.

Verify readiness, progress, success, errors, offline, disconnected and MEGA states
with component tests; verify toolbar navigation, focus, narrow layout and provider
identity in Playwright. Run application lint and production bundle checks.

Toolbar validation (Node v26.5.0):

- `npx nx test omnia-reader --include='**/navigation.component.spec.ts'`:
  10 passed (four new expectations failed before implementation).
- `npx nx test omnia-reader --include='**/sync-settings-page.component.spec.ts'`:
  35 passed.
- `npx nx run-many -t lint -p omnia-reader omnia-reader-e2e`: passed.
- `npx nx build omnia-reader --configuration production`: passed; initial
  bundle 434.19 kB, within budgets.
- `FIREFOX_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts sync-accessibility.spec.ts --workers=2`:
  3 passed, Chromium/Firefox/WebKit, including Axe, touch/keyboard navigation,
  provider switching and the 44px target. Chromium screenshot visually inspected.
- Focused Chromium `sync.spec.ts` toolbar setup and automatic-upload cancellation
  journeys passed; the cancellation assertion was updated for its MEGA fixture
  and rerun with `--grep='cancels an automatic publication' --workers=1`.
- `git diff --check`: passed. No live-provider or native behavior is changed or
  claimed by this UI validation.

### Reading bursts do not restart an elapsed sync delay (2026-09-14)

Keep the 750ms trailing debounce for reading progress and the 50ms debounce for
annotations/bookmarks. When local changes arrive during an active synchronization,
measure the trailing deadline from the latest activity, rather than waiting a new
750ms after the network request completes. Start one coalesced follow-up once both
the active request and remaining quiet period have finished. Provider Retry-After,
offline, cancellation, and stop remain authoritative. A reading event must not
postpone an already scheduled immediate startup/book/lifecycle synchronization.
No progress records or journal entries are dropped by scheduling.

Verification: deterministic clock tests for elapsed/partially elapsed quiet periods,
interactive changes, repeated paging, immediate work and existing cancellation,
offline and provider backoff coverage. Actual provider network latency is a separate
measurement and is not claimed to be eliminated by this scheduling fix.

Reading-burst validation (Node v26.5.0):

- `npx nx test sync-core --include='**/auto-sync-scheduler.spec.ts'` before
  implementation: five new timing/priority tests failed, 21 existing tests passed.
- `npx nx test sync-core` after implementation: 228 tests passed in 25 files.
- `npx nx lint sync-core`: passed.
- `npx nx build omnia-reader --configuration production`: passed, initial
  bundle 434.51 kB within budgets.
- `npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts sync.spec.ts --project=chromium --grep='stable repeated Git sync|backs off safely|cancels an automatic publication' --workers=1`:
  three passed against the simulated gateway.
- `git diff --check`: passed. Review confirmed serialization, cancellation,
  offline recovery and provider backoff remain intact. Firefox/WebKit, live
  GitHub timing and native/device scheduling were not exercised for this change.

### Automatic orphan backup reconciliation (2026-09-14)

The synchronized library owns publication membership. Remote backup files alone
must never recreate missing library entries. Recorded library deletions remove
all matching remote manifests and publication files during synchronization,
including duplicate filename directories for one exact-edition identity. Preserve
deletion markers and retry interrupted cleanup without losing discoverability.

For old backups with no retained deletion marker, automatically clean up only
after their complete manifest path/revision set remains unreferenced and unchanged
for five minutes while the app is open. Recheck canonical membership, pending
imports/association changes, and manifest revisions immediately before deletion.
Never classify backups as orphans before valid canonical state exists. Reset the
observation period on destination changes, changed manifests, pending membership,
clock rollback, or application restart. This stability window is conservative;
it is not a distributed lease proving that an arbitrarily suspended older client
has no unfinished work. Downloaded copies remain untouched by remote cleanup.

The earlier attempted recovery could promote deleted legacy backups. Retract only
untouched book/variant entries bearing its exact synthetic backup-recovery clocks;
preserve later user-authored membership. Then apply the same automatic orphan
cleanup policy. Active canonical publications continue to download normally.

Expose maintenancePending through the sync coordinator so Git performance
checkpoints cannot skip deferred cleanup. MEGA schedules periodic checks only
while maintenance is pending and stops afterward. Preserve offline/background,
cancellation, and provider-backoff behavior. Version-6 performance checkpoints
force one complete reconciliation after upgrade; this changes no authoritative
library schema or authorization. Explicit manual sync bypasses both no-change
and reading-only shortcuts; automatic reading sync remains fast after cleanup.

Remove the entire Remote book backups settings section, manual cleanup controls,
and the publication-delete dialog. Remove settings-only backup inventory calls.
Provider setup/status, manual full sync, retries, and cancellation remain. MEGA
need not be configured for GitHub to work; do not configure the user's MEGA
account as part of this fix.

Acceptance: automatic remote manifest/object removal on both GitHub and MEGA,
untouched recovery-entry repair, no resurrection on later sync, grace reset on
changed destination/manifests/imports, retry after interrupted deletion, and no
manual backup UI. Tests inspect remote files and deletion markers directly so UI
removal cannot hide incomplete cleanup. Live-provider and native results remain
separate from the simulated browser/provider tests.

Final validation (Node v26.5.0):

- `npx nx test sync-core`: 249 passed. Coverage includes grace periods, changed
  destinations/manifests/imports, tombstone and interruption handling, pending
  maintenance bypassing Git checkpoints, and MEGA polling only until completion.
- `npx nx test omnia-reader --include='**/sync-settings-page.component.spec.ts' --include='**/app.config.spec.ts'`:
  40 passed, including absence of remote backup management UI.
- `npx nx lint sync-core`, `npx nx lint omnia-reader`, and
  `npx nx lint omnia-reader-e2e`: passed.
- `npx nx build omnia-reader --configuration production`: passed; initial
  bundle 437.75 kB within budgets.
- After rebuilding the served production bundle,
  `npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts sync.spec.ts --project=chromium --grep='runs full manual Git|does not resurrect a backup|deletes a synchronized publication' --workers=1`:
  six passed. Four orphan cases cover GitHub/MEGA with and without preexisting
  synthetic membership, advance the browser clock while remaining in the same
  app session, and assert automatic manifest/object deletion, exclusion markers,
  no backup-management section, and no resurrection after another sync. The other
  cases verify upgraded checkpoints/manual full sync and normal library deletion.
- `git diff --check`: passed. Chromium uses simulated providers; live account
  cleanup, Firefox/WebKit, and native runtime are not claimed. The user's MEGA
  backend remains intentionally unconfigured.

### Minimal sync settings (2026-09-14)

Connected users see the destination, automatic sync status, last sync time, and
manual sync action. Hide provider selection and destination/account management
behind an explicitly expanded Connection settings control; show setup immediately
when no destination exists. Keep errors, retry, cancellation, transfer progress,
and membership conflicts visible independently of that control. Put previous
transfer counters in a native Sync details disclosure. Remove zero-change clutter
and developer-oriented introductory copy. Preserve provider behavior and sessions.

Implementation plan: presentation-only changes in the settings component, with
colocated disclosure tests and Chromium keyboard/setup coverage. No storage,
network, dependency, or sync algorithm changes. Reuse this feature amendment for
this bounded follow-up rather than introducing a separate sync feature.

Acceptance: connected setup is collapsed initially, keyboard activation reveals
and hides configuration, unconfigured setup remains accessible, and diagnostics
are optional. Validate settings unit tests, app/e2e lint, production build, and
focused browser journeys.

Validation: settings Vitest suite 34 passed; `npx nx lint omnia-reader` and
`npx nx lint omnia-reader-e2e` passed; production build passed (437.79 kB initial).
Focused Chromium runs passed eight sync/setup/reload/orphan cases and four
keyboard/mobile/provider-accessibility/repository-setup cases (one overlapping
minimal-view case). Desktop and 360px mobile screenshots were inspected. Commands:

- `npx nx test omnia-reader --include='**/sync-settings-page.component.spec.ts'`
- `npx nx build omnia-reader --configuration production`
- `npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts sync.spec.ts --project=chromium --grep='keeps connected sync|offers GitHub App|preserves successful Git|runs full manual Git|does not resurrect a backup' --workers=1`
- `npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts sync.spec.ts sync-accessibility.spec.ts --project=chromium --grep='keeps connected sync|creates and selects|restores GitHub setup|keeps provider maturity' --workers=1`

Provider browser tests use simulated accounts; live provider, full convergence,
Firefox/WebKit, and native checks were not run for this presentation change.

## Sprint T018 clean-profile backup rehearsal

Exercise the production archive exporter and restorer with one logical book
containing exact EPUB and PDF editions, PDF reading progress and an annotation,
and non-default reader preferences. Download the real exported archive, close
the source context, and restore into a newly created empty browser context.
Assert independent byte hashes/sizes, logical association, exact reading records,
and restored preference controls. Retain the archive and inventory as test
artifacts. No direct storage writes or hand-built backup may substitute for this
journey; storage reads are permitted for independent integrity assertions.

## Sprint T013: packaged Linux replacement-profile acceptance

A Debian-packaged debug application must synchronize a PDF and nonempty progress
and annotation state through its real native broker to an isolated loopback
simulated GitHub gateway. After the original application closes, a fresh XDG
profile must recover the same publication digest, page, and note without reading
any original-profile storage. The test must retain useful failure diagnostics
and clean up only its own server, processes, and profile directories.

This is deterministic Linux transport and recovery coverage. Simulated sessions
are fixture state, not evidence for live authorization or credential persistence.
It does not complete the Windows, macOS, Android, protected-session, bounded
large-transfer, or live-provider portions of T038/T090.

The packaged Linux test exposed an additional acceptance requirement: native
application HTML must permit Tauri's raw IPC transport while web/PWA HTML keeps
its existing network policy. A publication upload must reach the native broker
as bounded binary bytes, without enabling JSON/base64 fallback in the broker.

## Sprint T077–T078: installed PWA update recovery

With an actual production service worker controlling the reader, publish an
updated app-shell marker and matching manifest while PDF progress is durably
queued for synchronization. Observe the worker's VERSION_READY event and both
version hashes. Reload into the new shell and retain the exact queued operation
identities, publication bytes, and page. Close the browser, restart the same
profile offline before navigation, and open the existing EPUB and resumed PDF
with non-default PDF preferences intact. The update fixture changes shell HTML
and manifest identity; compiled application assets remain immutable. This is
Linux Chromium browser acceptance, not live-provider or mobile acceptance.

## Sprint T080: composite replacement-device recovery

Recover a remote library containing associated and reconciled formats, a
publication whose bytes are unavailable, and a removed edition with a device
exclusion. Use a fresh profile without copying any original storage. Healthy
formats must remain readable with exact bytes, unavailable membership must
remain recoverable, resolved grouping must not prompt again, and the removed
edition must not resurrect on repeat synchronization or reload. Deterministic
provider fixtures establish this state without qualifying live providers.

When a validated canonical remote state already references an edition whose
object is absent, recover its metadata and grouping as unavailable, count it
as a rejected transfer, and continue recovering healthy editions. Do not invent
bytes, weaken digest checks, or publish a new local edition without its source.
A local source replacement must repair the edition and allow later upload.

A membership reconciliation must record the conflicting change IDs as causal
parents of its resolution. A decision made after observing the conflict must
win over that conflict's clock on later sync and on replacement devices,
regardless of lexical ordering between device change IDs.

Reconciliation must leave unrelated logical books unchanged and include only
changed groupings in its bounded mutation and outbox record. The number of
unrelated library books must not make a valid resolution unsynchronizable.

## Sprint T064: actual browser-process termination

Complement service failure injections with Linux Chromium process termination
through both deterministic providers. Stop the test-owned browser after remote
object commit, after remote book-manifest commit, and immediately before local
journal acknowledgement. Retain the same persistent profile and remote fixture
state, restart in a new browser process, and verify exact publication bytes,
resume progress, journal recovery, and absence of duplicate object/manifest
publication. Record the observed boundary and actual signal/process identities.

Use the browser-scoped CDP process inventory to identify only the Chromium
instance launched by the test. Verify through a PID-scoped process-group query
that its process group equals its own positive PID before sending SIGKILL to
that isolated group. Refuse termination if ownership/isolation cannot be
established. Never search for or signal arbitrary browser/user processes.
Service-worker upgrade, whole-host power loss, native packages, and other
platforms remain separate acceptance boundaries.

## Sprint #67 desktop credential lifetime

A packaged desktop restart must never extend an individual gateway cookie
past its server deadline. Max-Age takes precedence over Expires. Retain the
existing twelve-hour protected-record ceiling and exact gateway origin.
Keep cookies with no persistent lifetime in memory only. Restore unexpired
siblings independently, respect rotations and deletions, and discard legacy
or malformed records whose deadlines cannot be proved. Users with an old
protected record may need to reconnect once. A missing protected store
continues to require authentication on restart.

Keep each original gateway path on restore. In particular, GitHub cookies
must never be widened to the root or sent to MEGA, and vice versa.

Disconnect must invalidate the provider in memory and protected storage
before the remote DELETE. Preserve the sibling provider even if the DELETE
fails, is cancelled or returns no deletion header. Report the remote failure
to the caller and do not accept new credentials from the DELETE response.

## Keyboard recovery after automatic sync interruption (#9)

When a user cancels or resumes a transfer, keep focus on the automatic
sync status as the corresponding button disappears. A single Tab after
cancellation should reach Resume sync. Background updates must not take
focus from another control.

## Manual provider backoff (#70)

A provider rate limit returned during a manual sync or repository refresh
must protect queued changes across restart and reconnect. Respect the same
provider-specific retry deadline used by automatic sync. Another provider
must remain usable. A shorter concurrent response cannot shorten a deadline.

Apply the active provider's deadline to remote availability checks when
opening the library. Keep local recovery available. Honor a longer deadline
already recorded by a different open tab.
