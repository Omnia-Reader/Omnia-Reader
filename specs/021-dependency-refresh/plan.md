# Web and gateway dependency upgrade

Refresh the Angular, Nx, Angular ESLint, Fastify and Fastify Cookie package
groups. Keep the pinned Node and TypeScript versions and preserve the browser
test engine versions. Apply the relevant upstream workspace migrations.

The new locked npm graph must install cleanly with peer checks enabled. The
production audit must pass. Preserve the existing reader, storage and sync
contracts and verify lazy production bundles, browser reading and offline PWA
behavior, gateway and sync tests, simulated convergence, and container startup.
Native toolchains, renderer upgrades and live provider acceptance remain
separate verification scopes.

## Selected versions

| Group                               | Locked version |
| ----------------------------------- | -------------- |
| Angular framework, CDK and Material | 22.3.3         |
| Angular CLI, build and schematics   | 22.3.1         |
| Nx and Nx plugins                   | 24.1.1         |
| Angular ESLint                      | 22.8.0         |
| Fastify                             | 5.12.9         |
| Fastify Cookie                      | 11.1.5         |

Keep the existing Playwright 1.61.1 and Vitest 4.1.10 resolutions while
refreshing transitive dependencies. Evaluate their upgrades alongside the
browser and test tooling. Evaluate ESLint 10 in a separate change.

## Workspace migrations

The Nx 24 migrations preserve project-level affected selection, move lint
configuration to inferred targets, and add readiness signals to the Angular
and static development servers. Inspect the resolved lint target to confirm
that changes to the shared custom rules still invalidate its cache.

## Verification

- `npm ci --no-fund --no-audit` succeeded with Node 26.5.0 and npm 11.17.0.
  Nx applied 21 migrations. The resolved reader lint target still tracks
  `tools/eslint-rules/**/*`.
- `npm audit --omit=dev --json` reported zero affected package entries,
  down from 11. `npm audit --json` reported 34 development-only entries,
  down from 70 total. The remaining entries were 13 low and 21 moderate.
- `npm run verify:local` and `npm run verify:smoke` passed. The
  `npm run start:full` development shell and gateway readiness endpoint
  both returned HTTP 200.
- `nx run-many -t test,lint,build -p sync-gateway --skip-nx-cache` passed.
  `nx run sync-gateway:test-redis --skip-nx-cache` passed 143 tests with
  three skipped. Tests and lint passed for the four sync libraries.
- The Chromium offline suite ran with `PWA_E2E=1` against the production
  service worker. Seven tests passed.
- Focused reader and accessibility checks ran in Chromium, Firefox and WebKit.
  Playwright reported 33 passed and 15 skipped by the existing suite.
- A convergence trace showed the test checking for collapsed provider
  settings while the connection was still loading. The Playwright helper now
  waits for loading to finish. The legacy corpus and active-transfer cases
  passed when rerun together against both retained pre-upgrade and upgraded
  Chromium builds. A subsequent one-worker Chromium run passed all nine
  corpus and convergence cases without retries.
- The one-worker Firefox run passed all nine cases. WebKit passed the three
  corpus cases and two setup and destination-scope cases. Its four two-device
  cases failed on a one-worker rerun with tracing disabled. Three hit the
  120-second deadline and the MEGA PDF case could not find Reader settings.
  The Git/PDF timeout also reproduced with tracing disabled against the
  retained pre-upgrade build.
- `npm run container:smoke` rebuilt both images and passed the local health,
  request and shutdown checks. The gateway image installed 120 production
  packages with zero audit findings.
- The production build kept the EPUB and PDF engines in lazy chunks. The
  initial bundle measured 650.15 kB raw and 154.12 kB estimated transfer. It
  exceeded the 500 kB warning threshold and passed the 1 MB error threshold.
  The retained pre-upgrade build loaded 635.83 kB of initial files, including
  their static imports. The upgrade added 14.32 kB to that total.
- All 67 `npm run release:test` cases passed.
  `npm run release:verify -- --skip-build` verified the source metadata
  and manifests.

## Node runtime refresh

The [Node 26.15.0 LTS release](https://nodejs.org/en/blog/release/v26.15.0/)
sets the development and CI runtime through `.nvmrc`. Both Dockerfiles pin
the same official Bookworm Slim image index. Its registry manifest includes
Linux AMD64 and ARM64.

- Verified the Linux AMD64 Node distribution against its published SHA-256
  checksum. It reported Node 26.15.0 and npm 11.21.3.
- `npm ci --no-fund --no-audit` succeeded and the npm lockfile stayed
  unchanged. `npm audit --omit=dev --json` reported zero affected entries.
- `npm run verify:local` passed the reader tests, lint, and production build
  with the Nx cache bypassed. Gateway test, lint, and production build passed.
  The gateway unit suite reported 141 passed and five skipped.
- Chromium passed 11 reader, navigation, and offline PWA checks against the
  production build with `PWA_E2E=1`.
- `node --test deployment/smoke.spec.mjs` passed all 11 contract tests.
- `npm run container:smoke` rebuilt both images and passed local startup,
  health and shutdown on Linux AMD64. The final gateway image reported
  Node 26.15.0 and zero production dependency audit findings during its
  build. The ARM64 image index entry was verified at the registry.

## Rust toolchain refresh

Pin Rust 1.100.1 in `rust-toolchain.toml` for local, desktop CI, and Android CI
builds. Both CI jobs select the workspace toolchain before building. The
Android job adds the ARM64 target to that toolchain.

The existing native dependency lock resolves and passes a locked Linux
`cargo check` with Rust 1.100.1. The check reports two deprecation warnings
for atomic `fetch_update` calls in the sync broker.

- `npm run native:build -- --bundles deb,appimage --ci --no-sign -- --locked`
  produced both Linux AMD64 release packages. The executable extracted from
  the Debian package opened the reader window on an isolated Xvfb display.
- `npm run android:build -- --debug --apk --aab --target aarch64 --ci -- --locked`
  produced both debug packages with Java 21 and NDK 29.0.14206865. Android
  build tools verified the APK signature, application ID, and native library
  for the `arm64-v8a` ABI.

## Stable Tauri compatibility

The latest stable WebDriver test plugin uses GTK 0.18. Tauri 2.13 needs GTK
0.19, and Cargo rejects the two `gtk-sys` versions in one lockfile. Upstream
ships support for the new GTK stack in a WebDriver prerelease. The workspace
uses Tauri 2.12.7 and WebDriver 1.5.1 to preserve the native
end-to-end gate with stable dependencies.
[Upstream WebDriver compatibility issue](https://github.com/webdriverio/desktop-mobile/issues/1182)

The locked runtime uses Tauri 2.12.7, `tauri-build` 2.7.6, JavaScript API
2.12.5, and CLI 2.12.6. The native plugins use their latest stable versions
that resolve on this stack. Cargo metadata for Linux, Android, Windows, and
macOS reports a minimum Rust version of 1.90.

The native startup test exposed missing permissions for the publication
queue. Grant the eight existing publication and backup commands to the
local main window through `allow-native-reader`. The two application
permission files cover all 38 registered commands, and the capability
restricts them to the main window.

- Locked npm install and test and lint targets for `platform` and
  `sync-native` passed. The two suites passed 36 tests in total.
- `npm run release:verify` rebuilt the production web and gateway artifacts,
  verified the source release manifest, and reported zero production npm
  audit findings.
- The Linux native WebDriver journey passed startup PDF import, EPUB
  single-instance forwarding, exact-edition deep links, and progress
  restoration after a hard process restart. It ran using a private Xvfb
  display and D-Bus session on the host. The sandbox denied D-Bus access on
  the earlier run.
- The final Linux AMD64 release build produced the Debian package and
  AppImage. The Android ARM64 debug build produced the APK and AAB.
  Android build tools verified the APK signature and ABI, and
  `jarsigner -verify` validated the AAB signature.
- OSV-Scanner 2.7.1 reported 34 package and advisory matches in the Rust
  lockfile, down from 39 in the Rust-only commit. It reported no new
  package and advisory matches.

## Browser tooling and sync reliability

Refresh Playwright and its Chromium, Firefox, and WebKit binaries together.
Refresh the axe Playwright integration and run the accessibility suite on all
three engines. Keep every two-device Git and MEGA journey for EPUB and PDF,
including an interrupted Git upload, a conflicting manifest write, tombstone
propagation, and clean replacement-device recovery.

Reproduce the WebKit failure against the refreshed browser before changing the
app or harness. Use failure traces to distinguish browser interaction time
from gateway and reader failures. Acceptance requires all four WebKit journeys
with one worker, zero retries, and the existing 120-second deadline. Rerun the
convergence matrix on Chromium and Firefox and the production PWA offline
suite on Chromium.

Playwright 1.66.0's WebKit applies the application shell's frame-ancestor
policy to blob-backed EPUB chapters. A local comparison reproduced that
failure with the same headers and showed that a sandboxed inline frame could
load the chapter. Verify the inline frame through the existing EPUB security,
embedded resources, navigation, and exact-resume journeys. Keep scripts and
popups disabled and retain the application's frame-ancestor policy.

Axe 4.14.1 also reports a mismatch between visible text and the accessible
names of library format actions, the repository link, and an annotation
control. Verify that voice-control labels match visible text while preserving
format context, progress, and keyboard focus.

The convergence test foregrounds the device receiving input and drives
repeated native buttons with the keyboard. Earlier WebKit traces spent up to
18 seconds waiting for a visible control to become stable before dispatching
a click. Retain the pointer-driven transfer, selection and annotation checks,
the gateway assertions, and the 120-second convergence deadline.
After a chapter change, the EPUB scenario waits for the table of contents to
close before opening reader settings. The engine can persist the relocated
chapter before the navigation action finishes closing the panel. Configured
devices open sync through the toolbar link and keep their selected providers.
New devices still establish their connection and replacement devices still
verify exact bytes, annotations, and progress from a clean profile.

The management benchmarks reopen the library schema that the application
initialized and continue to validate required stores and an empty database
before seeding. The old tooling requested schema version 10 after the
application had already opened version 11.

### Browser refresh verification

- On Node 26.15.0, an isolated `npm ci --no-audit --no-fund` passed. The
  lockfile resolves Playwright Test and Playwright core to 1.66.0 and axe to
  4.14.1. `npm audit --omit=dev --json` reported zero affected entries.
- `nx build omnia-reader --configuration production --outputPath=dist/apps/omnia-reader-pw166 --skip-nx-cache`
  passed. `nx run-many -t test -p omnia-reader reader-epub --skip-nx-cache --parallel=1`
  passed 228 tests. Lint passed for the app, EPUB engine, and E2E project.
- Playwright ran the production build with one worker and zero retries.
  The corpus, convergence, and accessibility files passed 15 cases each in
  Chromium and Firefox. Chromium also ran the offline inventory check.
- With `PWA_E2E=1`, all seven Chromium offline cases passed against the
  production service worker. WebKit passed the EPUB script-blocking and
  production-header checks, plus the fixed-layout EPUB RTL and navigation case.
- With both management smoke flags enabled, four Chromium cases passed,
  including library focus, timing instrumentation, and all labelled management
  branches. The Chromium-backed dataset test passed three cases, including
  seeding the version 10 and version 11 fixture databases.
- The final corpus and convergence run passed all nine cases on each of
  Chromium, Firefox, and WebKit, including all four two-device journeys on
  every engine. WebKit took six minutes. Each run used the Playwright 1.66.0
  binaries and the original 120-second deadline for each two-device test:

  ```sh
  FIREFOX_E2E=1 REMOTE_SYNC_E2E=1 npx playwright test \
    -c apps/omnia-reader-e2e/playwright.config.ts --project=webkit \
    --workers=1 --retries=0 --trace=retain-on-failure \
    sync-convergence.spec.ts sync-compatibility-corpus.spec.ts
  ```

- `npm run tauri -- build --debug --no-bundle --features native-e2e -- --locked`
  rebuilt the Linux desktop test binary against the production frontend using
  the pinned Rust toolchain. Running
  `dbus-run-session -- node apps/omnia-reader-e2e/src/native/run-native-e2e.mjs`
  on a private Xvfb display passed PDF startup, single-instance EPUB
  forwarding, exact-edition deep links, and exact PDF resume after a hard
  process restart. Windows and macOS packaging, Android runtime, and live
  providers remain unverified for this refresh.

## Branch alignment verification (2026-12-11)

Before aligning `dev` and `main`, review the complete pending browser refresh
and preserve it in scoped commits. The browser tooling is in `ffbc856`; the
reader, accessibility, and harness changes are in `964ab54`. Review also found
that the native provenance test expected the obsolete Node 26.5.0 runtime;
`cabfe17` asserts the actual running Node version instead. Its existing test
failed on Node 26.15.0 before the correction and passed afterward.

Fresh local validation used Node 26.15.0, `NX_DAEMON=false`,
`NX_ISOLATE_PLUGINS=false`, `NX_TUI=false`, and disabled Nx cache:

- `node node_modules/.bin/nx run-many -t test lint -p omnia-reader omnia-reader-e2e reader-domain reader-core reader-epub reader-pdf library-data-access platform sync-gateway sync-core sync-git sync-mega sync-native --parallel=2 --outputStyle=static`
  passed the available test/lint targets for all 13 selected projects. The app
  lint retained one existing non-null-assertion warning in the sync settings
  spec; there were no lint errors.
- `node node_modules/.bin/nx build omnia-reader --configuration production --skip-nx-cache --outputStyle=static`
  and the equivalent `sync-gateway` production build passed. The existing
  initial bundle warning remains; the configured error budget passed.
- `npm audit --omit=dev` reported zero vulnerabilities.
- `npm run release:test` passed all 67 tests after the provenance correction.
- `npm run release:verify -- --skip-build` passed: 127 files, 70 npm components,
  573 Rust components, four bridge inputs, and 12 pinned CI actions. This is
  source-artifact verification, not provider promotion or packaged acceptance.

Local logs are `/tmp/omnia-align-checks.log`, `/tmp/omnia-align-build.log`,
`/tmp/omnia-align-audit.log`, `/tmp/omnia-align-release2.log`, and
`/tmp/omnia-align-release-verify.log`. The sandbox initially prevented Cargo
cache extraction; the release verifier passed with cache access. The initial
browser launch selected an older default browser cache and could not launch
the required binaries. Fresh browser validation uses the installed matching
binaries at `/tmp/omnia-playwright-166`, a dedicated preview server, one worker,
and zero retries. Its result and the exact candidate's hosted Verify result
must be checked before branch alignment. These local checks do not establish
Windows/macOS runtime, Android-device, or live-provider acceptance.

### Hosted candidate findings

Candidate `8f2e0963a836830eb99c02cbd74dfe72df97afff` was published with a clean
working tree. Its fresh local focused browser matrix passed 48 cases across
Chromium, Firefox, and WebKit, followed by all seven Chromium PWA offline
cases, with one worker and zero retries (`/tmp/omnia-align-browsers3.log`).

[Verify run 48865881958](https://github.com/Omnia-Reader/Omnia-Reader/actions/runs/48865881958)
passed the web/gateway/release job, both Chromium shards, both WebKit shards,
Firefox/mobile Chromium/mobile WebKit smoke, PWA/performance, and Windows and
macOS bundle jobs. Linux built its bundles, but the packaged lifecycle runner
failed with `spawn update-desktop-database ENOENT`. Add `desktop-file-utils`
to the existing Linux dependency installation; do not skip the lifecycle
journey. The local package database confirms that package owns the command.

Android compiled its native library but Gradle received Maven Central HTTP
429 responses while fetching Kotlin 2.0.21 dependencies. The failed job log
is retained at `/tmp/omnia-align-android-hosted.log`; a same-commit Android
job rerun was requested after the workflow completed. Linux's first failure
is retained at `/tmp/omnia-align-linux-hosted.log`. Neither initial failure
is counted as a passing gate. Shared branches remain unchanged until the
corrected candidate's required verification passes.

## Sprint T019 measured initial-bundle reduction

Baseline production attribution on the dependency/container application source
reports a 650.65 kB initial bundle (593,766 bytes JavaScript plus global CSS).
The settings-only backup module contributes 26,105 bytes to the initial main
chunk because it shares the eagerly imported data-access barrel.

Keep the backup implementation and ownership in library/data-access, but expose
it through a dedicated public `@omnia-reader/library/data-access/backup`
entrypoint and remove its runtime re-export from the eager repository entrypoint.
Update both Settings consumers (component and test); do not change backup
schemas, validation, injection lifetime, or archive behavior. Measure the same
production configuration again and retain compiler attribution, not just output
file size. Keep the existing warning/error budgets unchanged. Validate app and
data-access tests/lint, EPUB/PDF startup, the real clean-profile backup rehearsal,
and PWA offline behavior. The backup rehearsal from #18 is the base of this
change. Native/provider/runtime gates remain separate.

## Sprint T081: browser fixture schema ownership

Audit remaining IndexedDB version arguments after the dependency-refresh
removal of application-owned library pins. Keep fixture-owned sync-journal
initialization and historical-schema tests explicit. Verify the management
seeder accepts newer preinitialized library and sync databases without
downgrading them and rejects a missing application library without creating one. Record the
bounded evidence in [the schema-ownership audit](sprint-022-schema-ownership.md).

## Sprint T092–T097: separate evaluation method

Use immutable source snapshots and isolated package replacements for each
renderer/archive/tooling candidate. Verify resolved artifact versions rather
than trusting install intent or symlink paths. Run relevant baseline/candidate
contracts independently; use matched private builds before attributing bundle
deltas. Retain small machine-readable measurements with exact commands and
limits. Archive evaluation adds hostile ZIP cases to existing backup-service
tests without changing production parsing semantics, plus a bounded Node stream
probe whose memory observations do not claim browser behavior.

Keep Tauri/WebDriver stable compatibility a separate resolver gate. Review SDK
and bridge pins separately, rebuild the actual SDK-linked executable and run
container smoke when available. Scope SBOM/scanning to exact identified packaged
bytes; never mark unavailable signing or promotion gates passed. Record decisions
in separate sprint evidence files and reconcile canonical tasks after delivery.

### SDK compilation regression (#96)

The full Release target failed at mega_client.cpp:941. During empty-parent
cleanup after removing a file, the SDK already supplies a numeric handle.
Separate decoding of external handles from validated numeric lookup. Keep
the invalid/missing node errors, ownership checks and cleanup boundaries.
Use the same pinned SDK service build as the regression gate, then CTest
and the loopback smoke. Live file removal requires separate private fixtures.

Automate this regression for bridge changes in a path-filtered workflow.
Use the repository Dockerfile, read-only checkout and existing credential-free
smoke. Keep the independent fast core tests in Verify.

### Bridge runtime package remediation (#97)

The first exact image scan failed the high-severity threshold for inherited
APT and glibc packages. Keep the Ubuntu base digest and SDK source revisions
pinned. Refresh installed runtime packages from the already configured
Ubuntu repositories before installing bridge runtime libraries. Retain the
non-root identity, temporary storage and entrypoint. Repeat the linked build,
CTest, loopback smoke and exact-image inventory and scan. Record both image
IDs and all remaining severities. Signing stays pending.
