# Filename-derived title verification

Sprint issue [#36](https://github.com/Omnia-Reader/Omnia-Reader/issues/36).
Baseline `b9fe8d7993cd1760e373ac72a7da203b158f59a6` displayed
`Field_Guide--Second_Edition` for the protected PDF. The new Playwright case
failed on the expected display title in Chromium before implementation.

The production build from the commit containing this record showed
“Field Guide Second Edition” and exported `Field_Guide--Second_Edition.PDF`
with byte-for-byte identical contents. Existing exact PDF and EPUB exports
and the password retry also passed in Chromium, Firefox, and WebKit
(three cases per engine, zero retries). The browser-generated suggested
filename and bytes were independently asserted; native save dialogs were
not exercised.

Linux x86_64, Node 26.15.0, locked Playwright 1.66 browsers. The built
`browser/ngsw.json` SHA-256 was
`dd40fdea1e8d5ada06936c6ba54245d25faf9901828f169ffca3cf6c4017556e`.

```bash
NX_DAEMON=false NX_ISOLATE_PLUGINS=false NX_TUI=false npx nx run-many -t test,lint -p reader-domain,library-data-access,omnia-reader,omnia-reader-e2e --parallel=2 --outputStyle=static
npx nx build omnia-reader --configuration production --outputPath=dist/apps/omnia-fallback-title --skip-nx-cache --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-fallback-title/browser 4418
```

With the preview running:

```bash
for browser in chromium firefox webkit; do
  BASE_URL=http://localhost:4418 FIREFOX_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$browser" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line example.spec.ts -g 'normalizes a fallback title|opens an encrypted PDF|exports exact'
done
```

The three unit targets passed 53, 81, and 222 tests respectively. All four
lint targets passed with the existing settings non-null assertion warning.
The production build passed with a 631.10 kB initial bundle warning.
