# Dependency refresh assessment

Snapshot taken on 2026-12-11. The product sprint uses the existing lockfiles.
Apply upgrades as independently reviewable changes so their verification can
distinguish dependency changes from the library and navigation work.

## Start with the production audit

`npm audit --omit=dev --json` reported 11 package entries (4 high and 7
moderate). The entries include transitive dependents of the same advisories.
The current production audit gate remains a release blocker.

- Resolve the Angular Forms dependency on Zod to at least 4.6.6 and move the
  Angular router past 22.2.0. The installed Zod 4.4.3 is shared by the Angular
  CLI, Angular Forms and schema tooling. The router notices concern SSR
  and should not be treated as proof of impact in the client-rendered reader.
  Verify the lockfile with the production and full npm audits.
  [Zod advisory](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5) ·
  [Angular router advisory](https://github.com/advisories/GHSA-62vg-58rm-qff7)
- Move Fastify from 5.12.4 to 5.12.9 with @fastify/cookie 11.1.5. Refresh AJV,
  fast-json-stringify and fast-uri together within their supported ranges.
  Verify fast-uri is at least 3.1.9 on the 3.x line and 4.2.3 on the 4.x line.
  Run gateway and sync tests, simulated convergence, and the container smoke.
  [Fastify advisory](https://github.com/advisories/GHSA-389g-gv7q-r4x8) ·
  [Fast-uri advisory](https://github.com/advisories/GHSA-w74x-v6f9-j3xg)

## Upgrade groups and evidence

| Group                                  | Proposed target                                                                                                                                                                                                                                                                       | Required evidence                                                                                                                                           |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Angular, Nx, ESLint                    | Angular core, Material and CDK 22.3.3, CLI/build/schematics 22.3.1, Nx packages in lockstep. Nx 24.1.1 is the npm candidate. Check the upstream 22.3 support and migration path before promoting the tuple. Keep TypeScript on 6.0.x as required by Angular 22.                       | Reviewed Nx migrations, clean npm ci, verify:local, verify:smoke, Chromium/Firefox/WebKit and installed PWA.                                                |
| Node and containers                    | Node 26.15.0 LTS candidate. Update .nvmrc, docs and both digest-pinned Node image references together after verifying image manifests for the deployed architectures. Review Nginx and Ubuntu image pins separately.                                                                  | Locked install, app/gateway builds and container smoke with the exact image digests.                                                                        |
| Rust toolchain                         | Rust 1.100.1 candidate. The repo pins 1.89.0 and Verify repeats that pin for desktop and Android. The Tauri 2.13 core declares 1.92 minimum and the latest dialog/FS plugins declare 1.94. Align the toolchain, CI and declared minimum with what the complete locked graph supports. | Locked Rust checks, Linux/Windows/macOS bundles, and Android build against the pinned SDK and NDK.                                                          |
| Tauri and native crates                | Tauri runtime/API/CLI 2.13.0 with tauri-build 2.8.0. Update the plugins with their corresponding JS packages. Review reqwest, tokio and the optional WebDriver crate independently from keyring 4.2.0.                                                                                | Installed desktop and Android smoke tests for import, deep links, dialogs, file IO, credentials and delayed resume. Run a RustSec audit against Cargo.lock. |
| EPUB/PDF and archives                  | EPUB 0.7.4, PDF.js 6.5.438, zip.js 2.25.1 and JSZip 3.10.2 each get separate review.                                                                                                                                                                                                  | Exact locators, bookmarks and annotations, worker/bundle budgets, sandboxing, malformed inputs, portable backups and offline recovery.                      |
| Browser tooling and other npm packages | Playwright 1.66.0 and axe 4.14.1 together with refreshed browser binaries. Review ESLint 10, Vitest 5, jsdom 31, SWC and smaller packages by compatibility group.                                                                                                                     | Browser matrix, test discovery, lint rule behavior, fresh browser install and retained CI artifacts.                                                        |
| Native bridge and provisioning         | Review the immutable MEGA SDK, cpp-httplib and nlohmann/json commits, Linux system packages, Android SDK/NDK/JDK, and GitHub Actions SHAs as distinct inputs. Preserve digest and commit pinning.                                                                                     | Bridge core, full SDK build and container smoke, packaged hosts and authenticated provider acceptance where available.                                      |

The npm `latest` tag for @angular/animations reported 20.1.8 even though
22.3.3 is published. Resolve exact framework peers rather than using registry
tags as an instruction to downgrade. Avoid a TypeScript 7 upgrade while using
the current Angular compatibility range.

- [Angular compatibility](https://angular.dev/reference/versions)
- [Nx compatibility](https://nx.dev/docs/kb/angular-nx-version-matrix) and [migration workflow](https://nx.dev/docs/features/automate-updating-dependencies)
- [Node 26 release artifacts](https://nodejs.org/download/release/v26.15.0/)
- [Rust release announcements](https://blog.rust-lang.org/releases/)
- [Tauri release inventory](https://v2.tauri.app/release/)

## Resolution checks

- The isolated gateway update resolved against a copy of the current
  package-lock.json. After refreshing the affected transitives, the production
  audit fell from 11 entries to 2, both high. The remaining entries were
  Angular Router and Zod. This is resolver and audit evidence only.
- Attempting to move Angular, Nx and Fastify in a single transaction against
  the existing lockfile returned npm ERESOLVE on Angular Forms/platform-browser
  peers. Resolving the same candidate from a fresh temporary manifest without
  the old lockfile succeeded with peer checks enabled. It selected Angular
  22.3.3, CLI 22.3.1, Nx 24.1.1, Fastify 5.12.9 and Zod 4.6.7. Its production
  audit reported zero vulnerabilities. The resolution used
  `npm install --package-lock-only --ignore-scripts --no-audit --no-fund`.
  Review the resulting transitive changes and run Nx migrations and the full
  compatibility gates before updating the workspace.
- No dependency or toolchain pins in the checkout were changed by the audit.
