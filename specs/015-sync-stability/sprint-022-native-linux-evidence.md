# Sprint 022 packaged Linux synchronization

The deterministic Linux slice of issue #13 passed locally. Shared-branch
integration and hosted verification remain pending. T038/T090 remain open for
other platforms and protected live-provider conformance; Android is deferred.

Committed candidate: `b59bd44ede8a29a859fc2c301a20c7b66512373b`.
The complete package journey was repeated successfully with this committed
harness; `/tmp/omnia-native-sync-committed.log`. The package SHA-256 remained
identical to the accepted artifact below. Its application/native source matches
this candidate; the package was built before committing the final harness and
evidence changes.

## Defect and correction

The first real packaged upload failed with `invalid-response` at
`sync_upload_chunk`. The web HTML CSP excluded `ipc:` even though the Tauri
configuration allowed it. Tauri's fallback serialized the raw chunk as JSON,
which the strict Rust raw-body boundary correctly rejected. The native HTML
entrypoint now permits only `ipc:` and `http://ipc.localhost` in addition to the
existing connect sources. Web HTML remains unchanged. Separate native build
output and development targets prevent cross-contamination with the PWA.
A regression test enforces policy and production/development configuration parity.

The packaged harness uses production IPC, TLS verification, synchronization,
and storage against a bounded loopback fixture. The fixture has synthetic
session responses and an ephemeral test CA trusted only by the spawned process.
It does not prove live authentication or protected credential persistence.

## Validation

Node 26.15.0; Linux x64; debug Debian package built with `native-e2e` enabled.

- `node node_modules/.bin/tauri build --debug --bundles deb --features native-e2e`
  passed with the native frontend target. Log: `/tmp/omnia-native-sync-build3.log`.
- `npm run native:sync:test`: 10 passed, including binary digest/length, malformed
  and oversized requests, route confinement, shutdown, and TLS trust rejection.
  Log: `/tmp/omnia-native-sync-unit-final2.log`.
- `npm run release:test`: 68 passed; `/tmp/omnia-native-sync-release-final.log`.
- `nx lint omnia-reader-e2e`: passed; `/tmp/omnia-native-sync-lint-final2.log`.
- Shared-fixture setup/expired-auth browser regression: six cases passed across
  Chromium, Firefox, WebKit; `/tmp/omnia-native-fixture-browser.log`.
- `GDK_BACKEND=x11 dbus-run-session --config-file=/tmp/omnia-native-test-bus.conf --
node apps/omnia-reader-e2e/src/native/run-linux-package-e2e.mjs`: passed,
  `/tmp/omnia-native-sync-runtime12.log` (2026-12-11 UTC).

The last command used an isolated D-Bus without service activation to avoid the
host's unavailable keyring service. It exercised the production session-only
fallback. No machine trust or user credential store was modified. The package
was extracted, not installed over the user's application.

Package SHA-256:
`0e87778e831634c4a435339707a2fd2806cd7ecd0bd0899928181a291964827a`.
Artifact: `src-tauri/target/debug/bundle/deb/Omnia Reader_0.1.0_amd64.deb`.

The journey asserts desktop MIME/protocol activation, EPUB/PDF rendering,
keyboard navigation, deep-link reopening, durable page-two progress after a
hard kill, source synchronization, and exact PDF SHA-256/size plus equal progress
and annotation records in a previously empty replacement profile. It then opens
the replacement PDF at page two and verifies the displayed synchronized note.
The final run completed profile, fixture-server, and package cleanup.

## Retained failures and review

Logs `/tmp/omnia-native-sync-runtime-first.log` through
`/tmp/omnia-native-sync-runtime11.log` retain the first IPC failure and subsequent
harness failures. Corrections include avoiding creation of an empty IndexedDB
schema during inspection, using public navigation links instead of reloading the
webview during broker startup, matching the note container including its label,
and bounded cleanup retries for a late WebKit shader-cache write. None of these
failures were counted as accepted runs. Temporary IPC instrumentation was removed.

Review covered raw IPC and CSP confinement, test-CA isolation, body limits,
fixture compatibility, exact identity and record assertions, and cleanup.
No remaining actionable finding was identified in this scope. Windows/macOS,
Android, live providers, protected credentials, and HTTPS staging remain
unverified. The Node type-stripping module warning is retained in the log.

## Integration

The integrated [Linux lifecycle job](https://github.com/Omnia-Reader/Omnia-Reader/actions/runs/48900475826/job/150391184664) passed on `01cb0c1`, which is now on `main`. Other native platforms and credentialed live-provider acceptance remain separate.
