# Recovery diagnostics preview and save

Issue [#34](https://github.com/Omnia-Reader/Omnia-Reader/issues/34). On the
production build of `c9a9aac15509e9058d2f8eecc2152699591f084e`, the browser
regression could not invoke diagnostics from the failed-format menu.

The Actions menu now opens a preview of the edition's format, canonical
availability status, cause, and availability of a verified synchronized copy.
The report is constructed from these fields and its schema and application
identifiers. The same serialized snapshot is used for preview and save. No
publication titles, filenames, edition identifiers, reading data, or connection
information are included. Closing the dialog returns focus to Actions.

Node 26.15.0 and Playwright 1.66.0. All 221 app tests, 24 platform tests, lint,
and the production build passed. Chromium, Firefox, and WebKit each passed the
failed-card preview, exact JSON download, and keyboard focus case with zero
retries. The platform test verifies the native JSON save request and legacy
backup behavior. Rust formatting and 28 locked native unit tests passed.
The packaged operating-system save dialog was not exercised in this run.

```sh
npx nx run-many -t test lint -p platform omnia-reader omnia-reader-e2e --parallel=2 --skip-nx-cache --outputStyle=static
npx nx build omnia-reader --configuration production --outputPath=dist/apps/omnia-recovery-diagnostics --skip-nx-cache --outputStyle=static
cargo fmt --manifest-path src-tauri/Cargo.toml --check
CARGO_NET_OFFLINE=true cargo test --locked --manifest-path src-tauri/Cargo.toml --lib
node tools/serve-built-app.mjs dist/apps/omnia-recovery-diagnostics/browser 4416
```

Run against the production preview with each of `chromium`, `firefox`, and
`webkit` as `BROWSER`.

```sh
BASE_URL=http://localhost:4416 FIREFOX_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$BROWSER" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line recovery-diagnostics.spec.ts
```
