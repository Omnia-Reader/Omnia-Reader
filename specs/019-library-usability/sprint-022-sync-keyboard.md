# Keyboard recovery during interrupted synchronization

Refs #9. On 2026-12-12, the desktop checks used Node 26.15.0 and headed
Chromium 160.0.8195.19 on Linux x86_64. Repeat the
[private desktop setup](sprint-022-orca.md) with a fresh browser context
for each simulated provider. Use the same display isolation with Orca
disabled for the keyboard-only pass. Service workers were blocked. No
live account or provider endpoint was involved.

## Reproduction

Build and serve the production candidate with the repository dependencies.

```bash
node node_modules/.bin/nx build omnia-reader --outputPath=dist/apps/omnia-9-sync --skip-nx-cache --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-9-sync/browser 4569
```

Use the simulated gateway from the cancellation and revoked authorization
cases in `apps/omnia-reader-e2e/src/sync.spec.ts`. Install it on the browser
context before visiting `/settings/sync`. Use Tab and Shift+Tab for navigation
and Enter for activation. The private X11 probe sent these keys via xdotool.
It inspected focus, visible outlines, status and the gateway's object count
without calling a browser focus or click method.

1. For MEGA use `holdFirstObjectUpload` and supply the bytes from
   `createPdfFixture()` as the expected publication. In a loopback-only
   namespace the browser first reported offline. For this simulated transfer
   only, return true for `navigator.onLine` before the app loads. The network
   namespace remains isolated.
2. Select MEGA and open Library. Activate Import books and use Ctrl+L in the
   native chooser to enter the fixture path. After import, use Shift+Tab
   twice to reach the MEGA status link. Activate it, then Tab to Cancel
   automatic sync. Confirm the progress bar, outstanding work and held
   publication upload before pressing Enter.
3. Release the fixture hold. Inspect focus and the queue, then press Tab
   once and Enter to resume. Check the focus target, queue and object count
   again after the toolbar shows Synced.
4. For Git use `expireGitHubAuthorizationOnRepositories`. Select Git + LFS,
   inspect the alert, then Tab to Authorize GitHub account. Stop there.

## Baseline

With the import fix in 8067b5800f8c7264f72595c8c7fd57114ace0ea6,
the production manifest SHA-256 was
`d8c84a3a4050063643a5da51a65abb37ec26d2d195293685a04aa3c983a1036d`.
Cancel and Resume each left focus on the document body in the keyboard
check. One Tab after cancellation still reached Resume sync. The interrupted
Orca baseline also captured the body after cancellation. Git displayed the
session expiry alert and kept authorization reachable in three Tabs.

## Candidate observations

The tested production sources match b23fb77e87b45b72633d9404a84b6a244e7ef60d.
The local `ngsw.json` SHA-256 was
`91da82664fca2b5f056c716f28254a31f2471a42c53ea9c964ca0f05790ccc71`.
Both passes used the same PDF with SHA-256
`fe7749d6680cd9b49b1e67868e82c8e183e75486d00b6becdd598819333fa3fb`.

- With and without Orca, cancellation and resume kept focus on the
  Automatic synchronization group. Its solid outline was in view. One
  Tab reached Resume sync. Two changes were waiting during cancellation.
  After resume the toolbar reported Synced, the pending count disappeared
  and the simulated gateway held one publication object. Releasing the
  fixture hold allowed that object to appear before resume, so the object
  count alone does not establish completion.
- Orca identified the MEGA destination, cancellation, queued changes,
  Resume sync button and final Synced status. It repeated “Automatic
  synchronization” several times during cancellation.
- Git returned the expected simulated HTTP 401. Orca reported the session
  expiry twice. Provider selection still left focus on the document body.
  In both runs, three Tabs reached Authorize GitHub account. The toolbar
  indicated pending work would remain queued. We did not authorize.

The speech evidence is Orca debug output with a dummy synthesizer.
Human listening, mobile assistive technology and live transfers remain open.
