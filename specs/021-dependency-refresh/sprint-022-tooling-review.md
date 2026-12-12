# Independent tooling evaluation for #94

The source for all runs was `d11b397da33614369e9b0663e22f272374c53704`.
Local Linux x64, Node 26.15.0, npm 11.21.3, Nx 24.1.1, Angular core 22.3.3,
Angular builder 22.3.1 and TypeScript 6.0.3 were fixed. This extends the
[peer compatibility review](compatibility-review.md) with runtime checks.
No candidate manifest or lockfile was applied to the shared checkout.

## Isolation and inputs

Prepare a distinct empty directory for each row and set `row` to its absolute
path. For the SWC and ESLint rows only, seed the private workspace with
`cp -a --reflink=auto "$repo/node_modules" "$row/workspace/node_modules"`
after extracting the source. The other three rows started without modules.
Use Node from the repository's `.nvmrc` and a separate npm cache
(`npm_config_cache=/tmp/omnia-sprint-npm-cache` here).

```bash
repo=$PWD
mkdir -p "$row/workspace"
git archive d11b397da33614369e9b0663e22f272374c53704 | tar -x -C "$row/workspace"
# Seed modules here only for SWC and ESLint.
cd "$row/workspace"
export NX_DAEMON=false NX_ISOLATE_PLUGINS=false NX_TUI=false
export NX_WORKSPACE_DATA_DIRECTORY="$PWD/.nx/workspace-data"
# For Vitest, jsdom and the control only, also run the following two lines.
mkdir -p "$row/tmp"
export TMPDIR="$row/tmp"
```

Run only the matching install command in each workspace. The strict peer
resolver accepted all four independent candidates. Each workspace resolved
`nx`, `@nx/playwright`, `@angular/build`, `eslint`, `vitest`, `jsdom`, `@swc/core`
and `@swc-node/register` from its own `node_modules` using `require.resolve`.

```bash
npm install --ignore-scripts --strict-peer-deps --no-audit --no-fund --save-exact --save-dev @swc/core@1.16.30 @swc/helpers@0.5.24
npm install --ignore-scripts --strict-peer-deps --no-audit --no-fund --save-exact --save-dev eslint@10.17.0 @eslint/js@10.0.1 typescript-eslint@8.75.0 @typescript-eslint/utils@8.75.0 eslint-plugin-playwright@2.12.2
npm install --ignore-scripts --strict-peer-deps --no-audit --no-fund --save-exact --save-dev --prefer-offline vitest@5.1.2
npm install --ignore-scripts --strict-peer-deps --no-audit --no-fund --save-exact --save-dev --prefer-offline jsdom@31.2.0
npm ci --ignore-scripts --strict-peer-deps --no-audit --no-fund --prefer-offline
```

| Row            | Observed package-lock.json SHA-256                                 |
| -------------- | ------------------------------------------------------------------ |
| Locked control | `355ec552e03a7b0592b499aeca7e5ee3495d4ab4c25e6c47adf0636305d6d67c` |
| SWC            | `d6f791132a407b529c1373c88dc45427db859898c3cbefd7f00e79ca83666f43` |
| ESLint         | `a7adc746df06beb64cf71ba32a5c128e3acf33e916703891726d925ea4cf3ceb` |
| Vitest         | `27f3822292c34b1664aaa1f9ce4b54a6066c204c71b334cf23530d6b114002de` |
| jsdom          | `dc1d09a3b71cac97edea23d2db37bc9fd2a704e4d919e13932dcb9cf64e8761a` |

## SWC

The locked `@swc/core` 1.15.8 and `@swc/helpers` 0.5.23 were replaced together.
Nx discovered 14 projects, the TypeScript Playwright configuration loaded
with a Chromium project, and E2E lint passed. All three commands exited zero.

```bash
node node_modules/.bin/nx show projects --json
node -r @swc-node/register -e 'const config = require("./apps/omnia-reader-e2e/playwright.config.ts"); if (!config.default.projects.some(project => project.name === "chromium")) process.exit(2); console.log("Playwright TypeScript config loaded with Chromium project"); process.exit(0)'
node node_modules/.bin/nx lint omnia-reader-e2e --skip-nx-cache --outputStyle=static
```

## ESLint

The locked versions in install argument order were 9.39.5, 9.39.5, 8.65.0,
8.65.0 and 1.8.3. The command below discovered 13 lint targets and exited
one. Three targets each reported one
[`preserve-caught-error`](https://eslint.org/docs/latest/rules/preserve-caught-error)
error.

```bash
node node_modules/.bin/nx run-many -t lint --all --skip-nx-cache --parallel=2 --outputStyle=static
```

- `libs/library/data-access/src/lib/library-backup.service.ts:844:7`
- `apps/omnia-reader-e2e/performance/mobile-web-live-session.mjs:190:5`
- `apps/omnia-reader/src/app/features/library/publication-enrichment.service.ts:47:9`

Hold this upgrade until each handler has a reviewed error policy. The backup
wrapper already forwards an error message. The launch cleanup path already
stores the original error in an `AggregateError` alongside cleanup failures.
The metadata path deliberately translates a password challenge into reader
instructions. Check what callers display and log before attaching causes or
duplicating existing diagnostics.

## Vitest and jsdom

Compare Vitest 5.1.2 with jsdom held at 27.4.0, then jsdom 31.2.0 with
Vitest held at 4.1.10. The control uses 4.1.10 and 27.4.0. The Nx targets
exercise Angular's unit-test builder and the gateway's Vitest configuration.

```bash
node node_modules/.bin/nx run-many -t test -p omnia-reader reader-epub reader-pdf library-data-access sync-gateway --skip-nx-cache --parallel=1 --outputStyle=static
node node_modules/.bin/nx run-many -t test -p platform reader-core reader-domain sync-core sync-git sync-mega sync-native --skip-nx-cache --parallel=2 --outputStyle=static
```

The [hosted control at the source revision](https://github.com/Omnia-Reader/Omnia-Reader/actions/runs/49012194153/job/150753960384)
passed the same 12 test targets in groups of seven and five. The hosted
summary gives target results without per-file counts. In the clean local
control, all 12 targets discovered the same 900 tests in 85 files.
The five-project command had 483 passes, five gated skips and one
five-second timeout sorting 10,000 cards at
`apps/omnia-reader/src/app/features/library/library-view.spec.ts:309`.
The other seven targets passed 411/411. This baseline timeout under
load is distinct from the failures below.

The table gives the first results across both commands for each candidate.

| Environment                     | Projects | Files | Tests discovered | Passed | Failed | Skipped |
| ------------------------------- | -------: | ----: | ---------------: | -----: | -----: | ------: |
| Vitest 5.1.2 with jsdom 27.4.0  |       12 |    85 |              900 |    894 |      1 |       5 |
| Vitest 4.1.10 with jsdom 31.2.0 |       12 |    85 |              900 |    893 |      2 |       5 |

Both candidates found the same counts per target. The five-project command
found 489 tests in 44 files and failed in both environments. All seven
remaining targets passed, with 411 tests in 41 files.

The first Vitest 5 command exited one. EPUB (27), PDF (7), data access (85)
and the application (224) passed. The gateway discovered 146 tests in 11
files. It passed 140, skipped five and timed out after 5,000 ms on
`apps/sync-gateway/src/session-store.spec.ts:138` while restoring encrypted
sessions after store recreation. Repeating only that target with the same
timeout passed 141 and skipped five. The retry leaves the original failure
unexplained.

```bash
node node_modules/.bin/nx test sync-gateway --skip-nx-cache --outputStyle=static
```

### Isolating the PDF assertion

With jsdom 31, `libs/reader/pdf/src/lib/pdf-reader-engine.spec.ts:359`
expected the underline's inline `style.background` to equal `transparent`
but received `none`. Run this probe in the jsdom and Vitest workspaces
independently to remove Angular, Vitest and the PDF renderer from the check.

```bash
node -e 'const {JSDOM}=require("jsdom"); const {window}=new JSDOM("<div></div>"); const element=window.document.querySelector("div"); element.style.background="transparent"; console.log(require("jsdom/package.json").version, element.style.background, element.style.backgroundColor, window.getComputedStyle(element).backgroundColor); window.close()'
```

| jsdom  | Inline background | Inline backgroundColor | Computed backgroundColor |
| ------ | ----------------- | ---------------------- | ------------------------ |
| 27.4.0 | transparent       | transparent            | rgba(0, 0, 0, 0)         |
| 31.2.0 | none              | transparent            | rgba(0, 0, 0, 0)         |

The shorthand serialization differs while both computed colors remain
transparent. Hold jsdom until the assertion checks the intended color and
preserves the separate border and gradient checks. The probe does not
establish visual behavior in a browser.

### Isolating the navigation assertion

With jsdom 31, the mobile menu remained closed at
`apps/omnia-reader/src/app/navigation/navigation.component.spec.ts:107`.
The component checks a media query when it is created. This probe in each
of the same two workspaces exercises the default environment.

```bash
node -e 'const {JSDOM}=require("jsdom"); const {window}=new JSDOM(""); console.log(require("jsdom/package.json").version, window.innerWidth, typeof window.matchMedia, window.matchMedia?.("(min-width: 48rem)").matches); window.close()'
```

Both reported a 1024-pixel viewport. Version 27.4.0 had no `matchMedia`.
Version 31.2.0 returned a matching desktop query. The component then toggles
the desktop sidebar instead of opening the mobile drawer. Pin the mobile
query outcome before creating the test fixture, restore the environment
afterwards and cover desktop toggling separately.

### Scope

The five skipped gateway cases require a real Redis URL
(`OMNIA_SYNC_REDIS_TEST_URL`) or the explicit browser-session gate
(`OMNIA_SESSION_BROWSER_TEST=1`). These runs did not enable either.
The candidate installs skipped lifecycle scripts. Neither hosted verification
nor a production build, browser journey, packaged runtime or live provider
was exercised with these proposed versions. The SWC smoke result supports a
separate clean-install trial. Keep the existing toolchain pins pending that
work, the ESLint and jsdom migrations and a clean Vitest gateway run.
