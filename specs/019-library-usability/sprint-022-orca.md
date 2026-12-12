# Desktop screen reader observations for #9

On 2026-12-12, a keyboard-driven check on Ubuntu 26.04 x86_64 used
headed Chromium 160.0.8195.19, Orca 50.3, AT-SPI and Speech Dispatcher.
The session used Openbox on a private Xvfb display (1440 × 960), a new
home and session bus, US keys and default zoom. The isolation namespace
had only loopback networking. X11 key events came from xdotool on that
display. The speech observations below are Orca's speech output strings
sent to a dummy synthesizer. Human listening, braille and TalkBack remain
unverified.

## Import and local recovery

1. Serve the production build and open /library in a fresh profile with
   renderer accessibility enabled. Save the synthetic createPdfFixture()
   bytes as book.pdf. Tab to Import books, press Enter, then Escape in
   the native chooser. Repeat, using Ctrl+L to enter the fixture path
   and Enter to confirm.
2. Before the change the cancelled chooser restored Import books, but
   a successful import left focus on the document body. Orca did not
   announce completion. The baseline was the production build of
   433999eb918a711c06deb82f67dbe45649ddd224. Its application and library
   sources match baad5ff.
3. With the change, focus moved to the level-two Import results heading.
   Orca reported “Import results” and “Omnia PDF Fixture” added to your
   library. The candidate production build in this change had ngsw.json
   SHA-256 d8c84a3a4050063643a5da51a65abb37ec26d2d195293685a04aa3c983a1036d.
4. In that disposable single-PDF profile, run clearStoredPublicationBinaries
   from the canonical recovery inventory and reload. Tab to PDF actions,
   press Enter twice and cancel the chooser. Orca reported “PDF
   (Unavailable: missing)” and the instruction to restore the exact edition.
   Repeat the replacement action with the original file. Orca identified
   “Read PDF”. Enter opened the expected first page of two. This check
   did not include a second format on the same card.

## Reader panels and GitHub recovery

In a fresh profile, repeat import with createEpubFixture(). Orca identified
the added EPUB. Tab to Read EPUB and press Enter. Tab to Toggle table of
contents, press Enter, then Escape. Repeat with Toggle highlights and notes.
Orca announced “Table of contents” and “Highlights and notes” as complementary
content. After Escape it identified the corresponding collapsed toggle.

In another fresh profile, use the simulated Git gateway from the revoked
authorization case in sync.spec.ts. From /settings/sync, Tab to Git + LFS
and press Enter. Orca announced “Your provider session expired. Connect
again to sync.” Three Tabs reached “2. Authorize GitHub account”. Without
activating it, five Shift+Tabs reached the global status link. Orca reported
that pending book and reading changes remain queued. No account was used.

## Reproduce the browser checks

Use the repository Node version and locked dependencies. Serve the built
app in a separate terminal while running the last command.

```bash
node node_modules/.bin/nx build omnia-reader --outputPath=dist/apps/omnia-9-a11y --skip-nx-cache --outputStyle=static
node node_modules/.bin/nx test omnia-reader --skip-nx-cache --outputStyle=static
node node_modules/.bin/nx run-many -t lint -p omnia-reader omnia-reader-e2e --skip-nx-cache --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-9-a11y/browser 4505
FIREFOX_E2E=1 BASE_URL=http://localhost:4505 node node_modules/.bin/playwright test -c apps/omnia-reader-e2e/playwright.config.ts library-navigation.spec.ts library-picker-cancellation.spec.ts --project=chromium --project=firefox --project=webkit --workers=1 --retries=0 --trace=retain-on-failure --output=dist/omnia9-results --reporter=line,json
```

All 226 app tests and 27 browser cases passed, including mixed success
and failure, Tab from the summary to replacement, and picker cancellation.
Build and both lint targets passed. The focused component test first
reproduced the document body retaining focus. The second case preserved
navigation during processing.
