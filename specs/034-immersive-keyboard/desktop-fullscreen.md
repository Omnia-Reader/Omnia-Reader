# Desktop browser fullscreen with keyboard input

Refs #60. Exercise the production reader with the browser's own Fullscreen
API. The existing browser journey simulates that API. This check uses
headed Chromium on a separate virtual X11 display, with a fresh profile,
and observes native events without replacing browser methods.

## Plan

1. Import the generated two-chapter EPUB. Enter immersive reading with the
   keyboard and verify the actual fullscreen element and focused reader.
2. Tab through the toolbar reveal and table of contents. Check the visible
   focus outline, shortcut hints and focus restoration after dismissal.
3. Exit, re-enter and use the browser's own fullscreen escape key. Compare
   fullscreen state, keyboard event trust, focus and visible controls.
4. Record the browser, build identity and actual results separately from
   mobile assistive technology or physical keyboard acceptance.

## Result

**Desktop Chromium passed** the keyboard and native window check on
2026-12-12. The reader filled the 1440 × 960 X11 display twice. The original
1280 × 800 window at (15, 54) returned to its original position and size on
both exits. The page viewport changed from 1280 × 713 to 1440 × 960 and back.
Four trusted `fullscreenchange` events reported `document.fullscreenElement`
as the reader root, null, the reader root, then null. No `fullscreenerror`
was recorded. Every observed keydown was trusted. Chromium consumed the final
Escape itself.

| Keyboard action                       | Observation                                                                                                 |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Enter on Enter immersive reading mode | The reader root received focus. The toolbar was hidden.                                                     |
| Tab                                   | Show reader controls received focus with opacity 1 and a solid outline. The toolbar lost `aria-hidden`.     |
| Tab, then Shift+/                     | Toggle table of contents received focus. Keyboard shortcuts opened with page-turn, F, ? and Esc hints.      |
| Tab, then Enter                       | Close keyboard shortcuts activated. Focus returned to Toggle table of contents and the toolbar was exposed. |
| F, then F                             | The window returned to its previous size, then filled the display again with focus on the reader root.      |
| Escape                                | Chromium exited fullscreen and restored the window.                                                         |

An additional check with a live browser observer confirmed pointer movement
off the toolbar preserved focus after closing the dialog. With hints open,
the first Escape exited browser fullscreen and the next Escape closed the
dialog, returning focus to Toggle table of contents. This differs from a
simulated fullscreen API where Escape goes straight to the application.

## Reproduction

Use the [isolated production build](../001-multi-format-books/sprint-022-real-quota.md#committed-production-build-confirmation)
of `433999eb918a711c06deb82f67dbe45649ddd224` with `ngsw.json` SHA-256
`2e1503bd300e1e4666af1d51fc100f9f1cdd9b0f83d4bf802b6c25964000e190`.
The observed host was Linux x86_64 with Node 26.15.0, Playwright 1.66.0,
headed Chromium 160.0.8195.19 (revision 1259), Xvfb, xdotool and JWM
2.4.6-2build1. The window manager was extracted privately without a system
installation. The machine's existing display and user profile were unused.

1. Run `node tools/serve-built-app.mjs dist/apps/omnia-reader/browser 4523`
   from the isolated workspace. Start a private Xvfb display with
   `-screen 0 1440x960x24 -nolisten tcp`, a private session bus and JWM with
   an empty `<JWM></JWM>` configuration. Use a fresh browser profile, home
   directory and XDG directories. Use short temporary paths for Chromium's
   Unix sockets.
2. Open headed Chromium with a 1280 × 800 window, X11 backend and infobars
   disabled. Visit `http://127.0.0.1:4523/library`, import the EPUB from
   `createEpubFixture()` in `apps/omnia-reader-e2e/src/publication-fixtures.ts`,
   open Read EPUB and focus Enter immersive reading mode. The tested fixture
   SHA-256 was `26d663600207dba0dd49635f65c54219bd7745ecb0e8fe885130357dcb558ffc`.
   ZIP timestamps can change on regeneration.
3. Before entry, record the browser window ID and geometry. Observe
   `keydown`, `fullscreenchange`, `fullscreenerror` and `focusin` in the
   document's capture phase. Record event trust, active control, fullscreen
   element and viewport. On the next animation frame after focus changes,
   record the outline, opacity, toolbar `aria-hidden` value and dialog text.
   Disconnect the automation client before sending keys. Keep recording
   inside the page, then reconnect after exit to read the observations.
4. Follow the table in order, waiting for each transition. The isolated X11
   session used `xdotool key Return`, then
   `xdotool key --delay 400 Tab Tab shift+slash Tab Return f`, then
   `xdotool key f` and finally `xdotool key Escape`. Use
   `xdotool getwindowgeometry "$id"` after entry, exit, re-entry and final
   exit. Use these commands only inside that dedicated display.

## Evidence and limits

The local one-worker probe passed in 12.0 seconds with zero retries and zero
skips. Its event and geometry report under
`dist/issue60-native/trial-pPyTec/evidence.json` has SHA-256
`6f46ca533903eacc90668b21fba6eb954a09ab08e360b5cbe3c6989125315223`.
The separate observer run passed in 6.1 seconds. Its report under
`dist/issue60-native/trial-pD6DzD/evidence.json` has SHA-256
`90c93244fe4e5d05ee2f1bc96fcd3cc713822b01b2f3bcd159476affac2ce6bd`.
The X11 driver remains outside regular test discovery because it sends keys
to the focused window on its display.

Early setup attempts encountered a socket path limit and a private keyring
prompt. With the automation client attached, the DOM reported fullscreen
but the window-size assertion failed even with a window manager. Detaching
before Enter allowed the independent X11 geometry check above. The observed
result covers synthetic X11 keyboard input and this EPUB on Linux Chromium.
Physical keyboard use and manual mobile assistive technology remain
unverified. Android and TalkBack are deferred.
