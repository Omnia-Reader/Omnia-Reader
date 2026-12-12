# Interrupted synchronization boundaries

Refs #64.

Three simulated termination cases stop the caller immediately after the
provider commits binary transfer, after it commits the manifest, and after
the local journal acknowledges the operation. Each case constructs a fresh
BookSyncService against the retained repository, journal, and remote state.
Recovery finishes without rejection or conflict, leaves no pending journal
entry, and preserves the exact publication and manifest. Each upload and
manifest write occurs once across the interrupted attempt and recovery.

These are service-level failure injections with in-memory durable-state
stand-ins. They model a lost response after a completed operation. They do
not exercise killing an OS process or IndexedDB crash recovery. The existing
interrupted-upload regression covers failure before provider commit.
All 253 sync-core tests passed on Linux x86_64 with Node 26.15.0.

```bash
npx nx test sync-core --outputStyle=static
```

## Actual-process acceptance

The acceptance test uses an explicit test-owned persistent Chromium profile with service workers
blocked, the immutable production app, and the same in-memory remote fixture
across restarts. It uses a fixture callback after remote Map commit but before the
HTTP response, allowing a test to observe the object or book-manifest boundary
without returning success to the client. Acknowledge-boundary coverage uses a
test-only debugger pause on deletion of the exact pending book-operation ID.
It terminates the isolated Chromium process group with SIGKILL, discards the held
response only after disconnection, then reopens the same profile and converges.

Before termination, it obtains the browser PID from browser-target CDP SystemInfo,
checks it is a safe positive integer distinct from the test worker, and queries
only that PID's process group. It requires parent PID == test-worker PID and PGID == SID == browser PID. Failure of any
check blocks termination. It retains the old/new browser PIDs and signal with the
publication/journal/remote-state evidence. Cleanup closes only the test-owned
contexts; fixtures and profiles are under the test output directory.

- [x] Verify the ownership/isolation preflight on an isolated local profile.
- [x] Verify the remote post-commit response-control hooks independently.
- [x] Run all three actual termination boundaries through GitHub and MEGA fixtures.
- [x] Check exact publication bytes, resume page, retained pending work, recovery acknowledgement, and one object/manifest publication across restart.

### Verified candidate and commands

Implemented on `0257e2e` in the commit carrying `Refs #64`. The production
application remains the exact `07f5250` build at
`dist/apps/omnia-composite-replacement-final3/browser`, whose `ngsw.json`
SHA-256 is `63b65b8efd276ce9255e1d076a5aac6dfd1908159baf91a598d20abf2909d408`.
Linux x86_64, Node 26.15.0, Playwright Chromium 160.0.8195.19.
No production code or schema changed, so the immutable production build was
reused. The active browser CI suite discovers the new tests automatically;
actual process-group acceptance skips other browsers/platforms explicitly.

With the locked dependencies, Node from `.nvmrc`, and the installed Playwright
browser cache, run the production preview in one terminal:

```bash
node tools/serve-built-app.mjs dist/apps/omnia-composite-replacement-final3/browser 4476
```

Then run:

```bash
BASE_URL=http://localhost:4476 PLAYWRIGHT_HTML_OPEN=never \
  npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts \
  --project=chromium --workers=1 --retries=0 --reporter=line,json \
  --output=dist/process-termination-full sync-process-termination.spec.ts
BASE_URL=http://localhost:4476 PLAYWRIGHT_HTML_OPEN=never \
  npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts \
  --project=chromium --workers=1 --retries=0 owned-chromium-profile.spec.ts
node --experimental-strip-types --test apps/omnia-reader-e2e/src/native/simulated-http-gateway.spec.mjs
npx nx lint omnia-reader-e2e --skip-nx-cache
```

- Six actual SIGKILL cases passed with zero retries (48.0 seconds), covering
  both simulated providers at each of the three boundaries.
- Ten process ownership guards passed. A separate capability preflight closed
  its owned browser normally before any actual termination was attempted.
- Six route/HTTP/HTTPS fixture tests passed. The two new post-commit hook tests
  first failed before hook implementation, then passed. They independently
  assert committed remote data is visible before response suppression.
- E2E lint passed. Review found no remaining actionable defects in the scoped
  harness, fixture API, or cleanup paths.

Each `actual-process-termination` JSON attachment contains the validated
browser/parent/group/session IDs, browser version, SIGKILL, observed boundary,
new browser PID, publication SHA-256/size, retained journal IDs and page-2
locator, empty journal and logical-change outbox after recovery (captured
before reopening the reader), and committed remote paths. The test checks the
real IndexedDB/OPFS state on a same-origin probe page before application startup,
then converges and renders PDF page 2. Exactly one binary object and book
manifest commit survive across the interrupted attempt and restart.

The first six-case run also passed (29.5 seconds) before strengthening the
assertion from acknowledgement of the original book operation to an entirely
empty pending journal and logical-change outbox. This is Linux Chromium
browser-process acceptance against simulated providers; live-provider,
installed-PWA, native application, other operating systems, and whole-host
power-loss acceptance are separate gates and are not claimed here.
