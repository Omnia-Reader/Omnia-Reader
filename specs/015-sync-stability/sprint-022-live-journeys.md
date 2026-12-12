# Protected GitHub journey readiness for #16 and #70

The protected GitHub conformance test must reach the intended public
controls after reading locally. A one-shot throttle must exercise the
manual synchronization boundary, preserve local mutations and the
provider deadline across reload and reconnection, and permit recovery
only after that deadline. Staging and live acceptance remain pending.

## Plan

1. Trace the reader helper, connection settings visibility and automatic
   startup requests. Reproduce failures with local fixtures where practical.
2. Return to sync settings before inspecting its queue or permission
   controls. Expand connection settings when configured. Wait for the
   actual destination and scope manual results independently from
   automatic status updates.
3. Arm one-shot errors after navigation and readiness. Verify the gateway
   delay, persisted deadline, disabled manual action and queued local work.
   Monitor sync data requests through reload and offline/online recovery.
4. Exercise the corrected paths locally without credentials. Preserve
   protected setup, artifact identity, cleanup and the unavailable marker.
   Keep the real execution subject to the
   [staging contract](contracts/live-github-conformance.md).

## Local evidence on 2026-12-12

The original helpers failed three isolated Chromium checks. An authenticated
destination hid the connection details and the test waited for a nonexistent
authorization button. A local bookmark edit left the reader open. Creation
matched both automatic progress and the repository success message. After
the changes, each helper reached its intended result.

For the additional throttle rehearsal, the first production build with
manual backoff still requested LFS metadata while entering the library.
For a 22-second delay the request arrived about 0.23 seconds after the
throttled revision check. A local browser stack traced it to
`probeSynchronizedRecovery`. Keep the request monitor active across the
reader visit, reload and offline/online transition. Only the gateway's
session endpoint is exempt from this check.

### Rehearsal steps

1. Serve the production build on loopback. Use a fresh Chromium context,
   blocked service workers and `SimulatedSyncGateway('git')` from the E2E
   fixtures. Exercise the live spec's helpers locally without loading
   protected state or invoking a control operation.
2. With the default selected destination, connect, select the existing
   `e2e-library` and synchronize. In a separate context set
   `existingGitRepository: false`, choose Git and create `e2e-library`.
   Confirm the manual result is distinct from automatic progress.
3. Import the generated large EPUB and wait for automatic synchronization
   to complete. Toggle a bookmark in the reader and check that the helper
   returns to sync settings. Repeat in a fresh profile with the first
   manual revision response replaced by HTTP 429 and a 22-second
   `Retry-After`. Invoke the throttle checks and then manual recovery.
4. Separately import both the PDF and large EPUB before selecting a provider.
   With `existingGitRepository: false` and `interruptFirstObjectUpload: true`,
   verify the saved page-two progress operation, both publications' reading
   state, repository creation, visible interruption, local bookmark edit,
   pending queue and explicit retry.

### Results and limits

Node 26.15.0, Playwright 1.66.0 and local Chromium 160.0.8195.19
ran the first four cases in steps 2 and 3 with one worker and zero retries.
All four passed in 37.3 seconds on the production build whose `ngsw.json`
SHA-256 was
`1ca5ee176a48aa745a7d8ffc47fdbeb846ba6e5f355283abb3a9c4c505f639e6`.
The two revision requests were 22.008 seconds apart. Only session requests
occurred in between. The manual button stayed disabled, the retry deadline
survived reload and reconnect, and the automatic retry cleared the queue
and deadline before the explicit recovery sample. The separate interruption
case in step 4 passed on the earlier production build with manifest SHA-256
`f71e02797d449c36116b1628cdc60646fa992b7e9db38fc3361e6d8ebb7e86e4`.
These local probes used a disposable harness with copies of the helper
functions, synthetic bytes and simulated HTTP responses.

```bash
export LIVE_GITHUB_SYNC_E2E=0
node node_modules/.bin/playwright test -c apps/omnia-reader-e2e/playwright.config.ts --list --project=chromium sync-live-github.spec.ts
node --test apps/omnia-reader-e2e/src/live-github-control.spec.mjs tools/release/write-live-github-evidence.spec.mjs tools/release/sync-live-github-workflow.spec.mjs
node node_modules/.bin/nx lint omnia-reader-e2e --skip-nx-cache --outputStyle=static
node node_modules/.bin/tsc --noEmit -p apps/omnia-reader-e2e/tsconfig.json
```

Discovery listed exactly one protected Chromium test. All 15 control,
evidence and workflow tests passed, as did E2E lint. The standalone
TypeScript check reported 40 diagnostics in other E2E files, including
existing target and array buffer type errors. None referenced the changed
live spec.

The protected journey has not run. Authentication, real repository changes,
replica restart, device convergence, live provider throttling, permission
recovery and protected cleanup all require disposable staging. The safe
throttle must last through local mutation, reload and offline/online checks,
with time remaining for recovery and cleanup. An unavailable throttle still
produces the explicit unavailable annotation.
