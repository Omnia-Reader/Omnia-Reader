# Contributor verification

Start here from the repository root. These commands use the locked dependency
set and existing Nx targets. No provider credentials are needed for local
reading, unit tests, or deterministic browser tests.

## Clean-checkout preflight

Use the exact Node version in `.nvmrc`, including its patch version:

```sh
nvm install
nvm use
test "$(node --version)" = "$(cat .nvmrc)"
npm ci
npx playwright install --with-deps chromium firefox webkit
npx nx build omnia-reader --configuration production
npm run verify:smoke
```

Stop if any command fails. Browser installation installs the revisions required
by the lockfile; system packages may require administrator access on Linux.
`verify:smoke` launches Chromium and verifies import, reading, bookmarks, and
resume. It builds and serves its own production output on port 4301. The
production build above supplies the general browser and PWA suites on 4200.
Installing browser files alone does not establish that a browser can launch.

For a custom browser cache, set `PLAYWRIGHT_BROWSERS_PATH` to the same path for
both installation and every test command. After a Playwright upgrade, repeat
installation; an older populated cache is insufficient. A system Chrome can
be selected with `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`, and a custom WebKit
launcher with `PLAYWRIGHT_WEBKIT_EXECUTABLE_PATH`.

## Choose the shortest relevant command

| Goal                             | Command                  | Scope                                                                                      |
| -------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------ |
| Local-only development           | `npm start`              | Port 4300; browser storage; remote sync disabled                                           |
| Full-stack development           | `npm run start:full`     | Angular plus same-origin gateway; configure the local gateway file below first             |
| Default contributor verification | `npm run verify:local`   | App, reader, library and platform tests/lint/build; critical Firefox when installed        |
| Credential-free Chromium smoke   | `npm run verify:smoke`   | Separate production output and port 4301                                                   |
| Desktop native smoke             | `npm run native:e2e`     | Builds the debug host with embedded WebDriver; requires native prerequisites               |
| Release tooling tests            | `npm run release:test`   | Release verifier contracts                                                                 |
| Source release artifacts         | `npm run release:verify` | Rebuilds web/gateway and checks versions, audit, licenses, SBOMs and hashes; requires Rust |

For full-stack development, copy
`apps/sync-gateway/.env.local.example` to `apps/sync-gateway/.env.local` and
fill its documented provider values and session key. Keep this file untracked.
The gateway listens on `127.0.0.1:3333`; Angular proxies `/api/sync`. Startup
waits up to 60 seconds for readiness. See [the gateway contract](sync-gateway-api.md)
and [MEGA bridge contract](mega-sdk-bridge.md) for provider prerequisites.

## Browser and PWA checks

`npm run verify:local` runs the critical Firefox reader/library subset after its
production build when the matching Playwright Firefox binary is installed. It
honors `PLAYWRIGHT_BROWSERS_PATH`, enables the Firefox project automatically,
uses one worker and zero retries, and retains traces on failure. A missing
binary prints installation guidance and leaves the unit/lint/build result
usable. An installed browser that cannot launch or fails a test fails the
command; it is not silently skipped. Install with
`npx playwright install --with-deps firefox`. No download occurs during verification.
The separate `verify:smoke` command continues to provide Chromium smoke.

Repeat the production build after application source changes. After that
preflight, run the critical desktop journeys in
all three engines, including Firefox:

```sh
FIREFOX_E2E=1 npx playwright test \
  --config apps/omnia-reader-e2e/playwright.config.ts \
  --project=chromium --project=firefox --project=webkit \
  --workers=1 --retries=0 --trace=retain-on-failure \
  reader-smoke.spec.ts library-navigation.spec.ts
```

Run the installed-PWA/offline cases against the production service worker:

```sh
PWA_E2E=1 npx playwright test \
  --config apps/omnia-reader-e2e/playwright.config.ts \
  --project=chromium --workers=1 --retries=0 \
  --trace=retain-on-failure offline.spec.ts
```

For the broader browser suite, `npx nx run omnia-reader-e2e:e2e --
--project=chromium` also builds its dependency. Add `FIREFOX_E2E=1` and the
desired projects for Firefox/WebKit. Deterministic remote-sync cases use
`REMOTE_SYNC_E2E=1`; these use simulated providers, not live accounts. Run
`npx nx run omnia-reader-e2e:sync-convergence` for the focused convergence suite.
Mobile browser emulation is separate from native Android runtime acceptance.
Android target work is currently deferred in the sprint backlog.

Playwright starts the preview server automatically. Do not reuse a server
serving a different commit, or rebuild its output while tests are running.
Local development uses 4300, general browser/PWA tests use 4200, and isolated
smoke uses 4301. Retained traces/reports are under
`dist/.playwright/apps/omnia-reader-e2e/`. Open a failing trace with
`npx playwright show-trace <trace.zip>` and rerun the same file, project, commit,
and environment with one worker and zero retries.

## Linux native and additional gates

Install the pinned Rust toolchain from `rust-toolchain.toml` and the Linux
packages listed in `.github/workflows/verify.yml` under the desktop job,
including `desktop-file-utils`, D-Bus, Xvfb, and WebKitGTK development libraries.
The package lifecycle gate needs `update-desktop-database`; a missing command
is a host prerequisite failure.

```sh
dbus-run-session -- xvfb-run -a npm run native:e2e
dbus-run-session -- xvfb-run -a npx nx run omnia-reader-e2e:native-linux-package
```

The second command builds a Debian debug package, extracts its executable and
desktop entry, and exercises MIME/protocol registration and hard-restart resume
in a fresh XDG profile. It is not a system-wide package installation or a signed
release test. Windows/macOS installed runtime and Android-device gates require
their real hosts and are deferred; Linux or browser evidence cannot replace them.

Gateway/sync, native bridge, performance, containers, and live providers have
separate gates. The workflow is the authoritative hosted matrix. For bridge
core checks, install CMake and a C++ compiler, then run
`npx nx run mega-sdk-bridge:test --skip-nx-cache`. If its generated build points
to another checkout, move `dist/tools/mega-sdk-bridge-core` aside and rerun.
Use `npm run container:smoke` for the deterministic container scenario and
`npm run performance:e2e` for performance checks with their documented inputs.

`release:verify` without accepted sync evidence verifies source artifacts only.
Promotion requires a clean checkout and `--sync-evidence <accepted-manifest.json>`
bound to the candidate commit. See [release and rollback](release-and-rollback.md).

Record the commit, Node/browser versions, exact commands, counts and first
failure before rerunning. Report unavailable hardware, screen readers,
credentials, and live services explicitly. Optional whole-E2E TypeScript
checking currently has baseline diagnostics recorded in
[the recovery evidence](../specs/019-library-usability/evidence.md); passing lint
does not mean that extra check passed.

For exact-commit downloads, trace inspection and an isolated local replay, see
[Reproduce a hosted browser failure](reproduce-hosted-browser-failure.md).

## Browser shard timings

The broad Chromium/WebKit CI jobs discover the full current corpus, then assign
whole files to two shards using `tools/ci/browser-file-weights.json`. The longest
estimated files go first to the least-loaded shard. New files get the median
known weight and remain included; stale weights do not add deleted tests. File
hooks, assertions, the single worker, retry policy and traces are preserved.

Every run retains `browser-timings-<browser>-<job-index>-attempt-<attempt>` for 14 days, including
on failure. It contains the native Playwright JSON results, a compact
`summary.json` with exact commit, shard wall time, file attempt durations,
retries, failures and skips, discovery, and the complete allocation plan.
Failed runs may have incomplete results; use their reports for diagnosis and
prefer a green run with no retries for scheduling weights. Whole test-file duration includes
all attempts; shard wall time also includes runner/setup overhead. These are
scheduling observations, not renderer or release performance measurements.

To reproduce a selected allocation after building the production app:

```bash
PLAYWRIGHT_JSON_OUTPUT_NAME="$PWD/dist/browser-discovery.json" \
  npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts \
  --project=chromium --list --reporter=json
node tools/ci/browser-shards.mjs plan chromium 1/2 \
  dist/browser-discovery.json tools/ci/browser-file-weights.json dist/browser-shards
npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts \
  --project=chromium --workers=1 \
  --test-list=dist/browser-shards/shard-1-of-2.txt --trace=retain-on-failure
```

Use the retained exact commit and allocation lists to reproduce an older run;
new discovery or refreshed weights can move a file. Refresh browser-specific
weights from both green shard summaries' `files[].durationMs` and record their
run/commit provenance in `source`. Sum a file's rows if it appears in more than
one input; do not combine browsers or silently drop failed/retried attempts.
Rerun `node --test tools/ci/browser-shards.spec.mjs` and inspect new allocation
lists before committing a refresh.

For initial JS/CSS, engine chunks, worker sizes and exact build identities, see
[Compare production build sizes](build-size-reports.md).

For the fixed reference EPUB/PDF cold-open, warm-reopen and format-switch
observations, see [Reference reader lifecycle timings](reader-lifecycle-benchmarks.md).
