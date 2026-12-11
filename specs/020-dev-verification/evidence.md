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
