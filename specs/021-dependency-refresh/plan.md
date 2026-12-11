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
