# Verification evidence

Node v26.5.0. The bounded aggregate test invocation
`NX_DAEMON=false npx nx run-many -t test --all --skip-nx-cache --parallel=2`
reached `mega-sdk-bridge:configure-core`. CMake rejected a generated cache
that named the previous checkout path. Overlapping Nx runs also emitted a
recursion diagnostic for `omnia-reader:test`. The bridge target itself invoked
CMake directly. A fresh temporary CMake directory configured and built the
core with `OMNIA_MEGA_BRIDGE_BUILD_SERVICE=OFF` and
`OMNIA_MEGA_BRIDGE_BUILD_TESTS=ON`, and CTest passed 1/1.

CI now invokes the explicit local reader gate and separate gateway, sync, and
bridge checks. The workflow parsed locally and the critical matrix enumerated
Firefox and both touch profiles. Hosted workflow execution remains distinct
from locally exercised commands.

- `NX_DAEMON=false npm run verify:local` passed 393 tests across seven
  projects, lint across eight projects, and the production build. The initial
  bundle was 437.84 kB. Lint reported an existing warning in the sync settings
  spec.
- `NX_DAEMON=false npm run verify:smoke` passed four Chromium tests with
  the build under `dist/apps/omnia-reader-smoke` on port 4301 while the
  general suite used the normal build on port 4200.
- `npm run release:test` passed 67 tests. Ruby parsed the workflow and
  confirmed three critical-matrix rows.
- The critical browser command with `FIREFOX_E2E=1 MOBILE_E2E=1`
  completed 12 checks across Firefox and the two touch profiles.
- The ordinary and critical CI jobs explicitly request
  `--trace=retain-on-failure --reporter=line,html` and upload their own
  report and result directories. The PWA gate keeps its existing trace policy.

## Sprint #10 contributor starting point (2026-12-11)

README now links to `docs/verification.md` as the verification entrypoint.
The guide consolidates existing local-only/full-stack, reader, three-browser,
PWA, and Linux-native commands. Its clean-checkout preflight checks the exact
`.nvmrc` version, installs the lockfile and matching browser revisions, builds
production assets, and launches the isolated Chromium smoke. No runtime target
or dependency was changed.

Validation:

- Resolved every relative guide link and ran `bash -n` on every `sh` code block:
  passed. Compared named scripts/targets against `package.json`, app/E2E project
  definitions, and the Linux workflow dependency list.
- The documented three-browser reader/navigation smoke passed all 12 cases
  (four per engine). The same invocation also ran three sync-accessibility
  cases, for 15 total passes, one worker and zero retries. Exact invocation:
  `FIREFOX_E2E=1 REMOTE_SYNC_E2E=1 BASE_URL=http://localhost:4389
PLAYWRIGHT_BROWSERS_PATH=/tmp/omnia-playwright-166 node
node_modules/.bin/playwright test -c apps/omnia-reader-e2e/playwright.config.ts
--project=chromium --project=firefox --project=webkit --workers=1 --retries=0
--trace=retain-on-failure --reporter=line --max-failures=1
sync-accessibility.spec.ts reader-smoke.spec.ts library-navigation.spec.ts`.
  Log: `/tmp/omnia-sprint-sync-browser.log`.
- The existing production and PWA commands were exercised for the library
  recovery change; exact evidence is in `../019-library-usability/evidence.md`.
  Linux packaged lifecycle evidence is in `../022-first-release-reliability/verification.md`.

This documentation validation is not a new clean-host installation, native
hardware acceptance, or live-provider run. Android target work and unavailable
Windows/macOS hardware acceptance are explicitly deferred.
