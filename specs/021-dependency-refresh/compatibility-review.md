# Stable dependency compatibility review

Issue [#20](https://github.com/Omnia-Reader/Omnia-Reader/issues/20). Baseline
`5a573d59b73836bca58efc3be8da576526a9ff3c`, Node 26.15.0, installed
Nx 24.1.1 and Angular builder 22.3.1. The candidates below are the stable npm
registry tags observed during this review. `npm outdated --json` identifies
updates, and `npm view <name>@<version> version peerDependencies engines --json`
shows their declared compatibility. `npm outdated` exits with status 1 when it
finds updates.

Begin with lint and test tooling. For each row marked resolved below, copy the
baseline `package.json` and `package-lock.json` into a fresh temporary directory
and run the following there with only that row's candidate package arguments.
Add `--save-dev` for lint and unit tests.

```sh
npm install --package-lock-only --ignore-scripts --strict-peer-deps --no-audit --no-fund --save-exact <candidate packages>
```

| Group            | Candidates                                                                                                                  | Result and acceptance gate before upgrade                                                                                                                                                                                                                   |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Lint             | `eslint@10.17.0 @eslint/js@10.0.1 typescript-eslint@8.75.0 @typescript-eslint/utils@8.75.0 eslint-plugin-playwright@2.12.2` | Resolved. Nx and angular-eslint declare ESLint 10 support. Run all lint targets and inspect rule changes and config selection. ESLint 10 searches for config from each linted file and removes old rule context methods.                                    |
| Unit tests       | `vitest@5.1.2 jsdom@31.2.0 fake-indexeddb@6.2.9`                                                                            | Resolved. Angular builder declares Vitest 5 support and the installed Node satisfies the proposed engines. Run all unit targets, including DOM component tests and IndexedDB persistence and recovery. If a failure needs isolation, test jsdom separately. |
| EPUB             | `@likecoin/epub-ts@0.7.4`                                                                                                   | Resolved independently. Verify import, navigation, locator restoration, annotations and offline resume with representative EPUBs across Chromium, Firefox and WebKit.                                                                                       |
| PDF              | `pdfjs-dist@6.5.438`                                                                                                        | Resolved independently. Verify matching worker and assets, import, rendering, zoom, navigation, annotations, and offline resume across the three engines.                                                                                                   |
| Archive handling | `@zip.js/zip.js@2.25.1`                                                                                                     | Resolved independently. Verify guarded extraction, EPUB parsing, corrupted archives and clean-profile backup restore. Review the range of changes since 2.8.34.                                                                                             |

Use the [ESLint migration guide](https://eslint.org/docs/latest/use/migrate-to-10.0.0)
and [Vitest migration guide](https://vitest.dev/guide/migration) when applying
those candidates. The temporary lockfiles establish peer resolution only.
This review changed no repository dependencies and did not run the proposed
versions in the app.

- Hold TypeScript 7.0.2 while Angular builder and compiler require `>=6.0 <6.1`.
  The proposed typescript-eslint version also requires `<6.1.0`. Retain Angular
  animations 22.3.3. The observed `latest` tag was 20.1.8.
- Evaluate Prettier 3.10.2 separately to keep formatting churn out of migration
  diffs. Evaluate SWC core 1.16.30 and helpers 0.5.24 with Nx tooling checks.
  Group Tailwind and its PostCSS adapter at 4.3.5 with PostCSS 8.5.35, then rerun
  the build and visual smoke checks. Verify Roboto 5.3.1 with the generated asset
  sizes and text rendering.
- Evaluate hash-wasm 4.13.0 with exact binary identity checks. Before upgrading
  jszip 3.10.2, confirm its test fixture coverage and validate unchanged formats.
- Evaluate Tauri API and CLI 2.13.0 as a native change with compatible Rust
  dependencies and packaged runtime checks. Windows and macOS device
  acceptance and Android work are deferred per sprint priorities.
- Assess octokit 5.0.7 and Redis 6.4.0 with gateway and storage-specific tests.
  Live provider and HTTPS staging gates remain pending because staging is
  unavailable.
