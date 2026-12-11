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
