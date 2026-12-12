# Keyboard operation on a multi-format card

Sprint issue [#39](https://github.com/Omnia-Reader/Omnia-Reader/issues/39).
The test opens the PDF via Enter on the format badge, verifies the PDF
reader and focus return, activates the PDF menu's focused export action,
and checks the original name and exact bytes. It then removes only the
PDF's binary registry entry. The EPUB remains available while the PDF is
unavailable and after keyboard-driven exact-file recovery. Recovery
returns focus to the PDF badge, which can reopen the edition.

The targeted case passed in Chromium, Firefox, and WebKit with zero
retries on Linux x86_64, Node 26.15.0, and the locked Playwright 1.66
browser set. The production preview was built from `0d83ab0`. The commit
containing this record updates only tests and specifications. The preview
`browser/ngsw.json` SHA-256 was
`c6f4f273a93e745df55b75e9f9d525c752695d8111e86ed70d141dff4a31a91e`.
Automation intercepts the file picker and saves through the browser's
download flow. Packaged OS dialogs and assistive technology remain
unverified by this scenario.

```bash
node tools/serve-built-app.mjs dist/apps/omnia-picker-cancel/browser 4421
```

With the preview running:

```bash
for browser in chromium firefox webkit; do
  BASE_URL=http://localhost:4421 FIREFOX_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$browser" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line storage.spec.ts -g 'uses the keyboard to open, export, and recover the PDF'
done
NX_DAEMON=false NX_ISOLATE_PLUGINS=false NX_TUI=false npx nx lint omnia-reader-e2e
```
