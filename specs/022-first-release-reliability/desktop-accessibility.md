# Desktop accessibility pass for #9 and #60

**Awaiting a human reviewer.** The original fixture selection used
433999eb918a711c06deb82f67dbe45649ddd224. Later checks recorded
[Orca speech output](../019-library-usability/sprint-022-orca.md) and
[native fullscreen behavior](../034-immersive-keyboard/desktop-fullscreen.md).
Android and TalkBack are deferred.

## Prepare a disposable session

Use a clean checkout of the candidate, the Node version from .nvmrc,
locked dependencies and a desktop browser supported by the chosen screen
reader. Start the production preview and the screen reader. Record the
commit, OS, browser and screen reader versions, keyboard layout, zoom,
and speech or braille mode. Use only synthetic publications and the
simulated provider. Do not sign in or use a personal library.

```bash
git rev-parse HEAD
node node_modules/.bin/nx build omnia-reader --configuration production --outputPath=dist/apps/omnia-a11y --skip-nx-cache
node tools/serve-built-app.mjs dist/apps/omnia-a11y/browser 4497
```

In a second terminal select the fixture cases. Use the same command with
`--debug` in place of `--list` to step through setup. Stop before the
interaction under review, move keyboard focus to the browser and perform
the steps yourself. Restart the case for each independent observation.
Advancing a scripted action cannot establish that a user could operate it.

```bash
BASE_URL=http://localhost:4497 node node_modules/.bin/playwright test -c apps/omnia-reader-e2e/playwright.config.ts --project=chromium --list library-picker-cancellation.spec.ts storage.spec.ts example.spec.ts sync.spec.ts -g 'cancels the import picker|uses the keyboard to open, export|imports an EPUB, navigates chapters|offers reconnection when GitHub authorization|cancels an automatic publication upload'
```

## Observe each journey

For each step record the last key, visible focus target, actual announcement,
expected action and whether the task can be completed without a pointer.
Repeat with keyboard alone and with the screen reader. Use its interaction
mode for application shortcuts and record any conflicts.

1. **Import.** Pause after the seeded PDF appears in the picker cancellation
   case. Tab to Import books, activate it and cancel the OS chooser. Verify
   the same button has focus. Repeat with a valid local test book. Check
   that completion and the new book are discoverable.
2. **Missing PDF.** In the two-format case, save the exported fixture PDF
   locally before continuing through the simulated loss and reload. Confirm
   the missing state is announced separately from the available EPUB.
   Open PDF actions, choose replacement and cancel. Check focus returns to
   the affected format. Repeat with the exported file, then open it with
   Enter and check page content and the single library entry.
3. **Reader.** Stop in the EPUB case before `installMockReaderFullscreen`.
   Open and dismiss the contents and notes panels. Check their names,
   keyboard reachability and return focus. Enter immersive reading with
   Enter, reach the contents button, press Shift+/ for shortcuts and
   Escape to dismiss. Verify focus is visible and announced. Move the
   pointer into the reading area without clicking and confirm the focused
   controls stay available. Exit immersive mode. Record actual browser
   fullscreen and any fallback separately.
4. **Expired authorization.** Stop before selecting Git + LFS in the
   revocation fixture. Select it with the keyboard. Check that the alert
   explains the expired session and the toolbar identifies pending work.
   Reach the authorization action, then stop before authorizing.
5. **Interrupted upload.** Step to the simulated upload in sync settings.
   Cancel automatic sync. Verify the destination, interruption and pending
   work are announced. Locate Resume sync, activate it and check the new
   status. Record any simulated transfer hold separately from the control's
   response.

For each failure retain the shortest reproduction, effect on completion,
redacted evidence, related fix commit and retest result. Keep a blocked
or unobserved row open. Link the completed record to the exact candidate
before closing either issue.
