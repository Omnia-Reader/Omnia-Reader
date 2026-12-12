# Default contributor Firefox verification

Refs #85.

`npm run verify:local` now runs the existing critical Firefox reader/library
subset after its unit, lint and production-build stages when the matching
Playwright Firefox binary is installed. It honors the configured browser cache,
enables the existing Firefox project for that child process, uses one worker
and zero retries, and retains failure traces. Missing binaries print explicit
installation guidance without downloading anything. Installed-browser launch,
assertion, child-process and signal failures fail the command. The existing
Chromium smoke and hosted critical Firefox gate keep their scope.

Candidate: the commit carrying `Refs #85` after `1cd8910`. Node 26.15.0,
Playwright 1.66.0, installed Firefox 162.0, Linux x86_64.

## Verification

```bash
node --test tools/verify-firefox.spec.mjs
PLAYWRIGHT_BROWSERS_PATH=/tmp/omnia-firefox-intentionally-absent \
  node tools/verify-firefox.mjs
npm run verify:local
```

- Two focused Node tests passed: missing-binary guidance never launches a
  child, and an installed browser's nonzero exit, signal, or child-process
  error is propagated rather than skipped. The failure branches use explicit
  test doubles; they do not claim a broken-host runtime rehearsal.
- The real empty-cache command returned zero with unavailable-subset and
  installation guidance, without launching or downloading a browser.
- The full default command passed all seven unit targets, eight lint targets,
  and the production build, with zero cache hits. Its new Firefox stage then
  passed all 13 critical reader/library cases with zero retries (1.3 minutes).
- Node syntax, Prettier, workflow parsing and `git diff --check` passed.
  Review found no remaining actionable defects in the scoped launcher or
  failure-propagation paths.

The local run used `PLAYWRIGHT_BROWSERS_PATH=/tmp/omnia-playwright-166`,
`NX_DAEMON=false`, `NX_ISOLATE_PLUGINS=false`, `NX_TUI=false`, a fresh
`NX_WORKSPACE_DATA_DIRECTORY=dist/default-firefox-nx` and temporary directory,
and an owned preview at `BASE_URL=http://localhost:4478`. Port 4200 belonged to
an unrelated Admin-Tower server and was left untouched. The owned preview
served the immutable `07f5250` production build at
`dist/apps/omnia-composite-replacement-final3/browser`, manifest SHA-256
`63b65b8efd276ce9255e1d076a5aac6dfd1908159baf91a598d20abf2909d408`.
The default gate also built fresh `dist/apps/omnia-reader/browser`, manifest
SHA-256 `a3920157b15b69e9b4f399792bbadd942684299454a40a056024b022e6341490`.
The two manifests' complete asset hash tables are identical; only their build
timestamps differ. No running server's output was rebuilt. The preview was
closed by the wrapper's EXIT trap. Local log:
`/tmp/omnia-default-firefox-gate.log`.

This proves the default contributor Firefox path on this Linux host. It does
not replace native, installed-PWA, live-provider, mobile assistive-technology,
or other-platform runtime acceptance. Hosted acceptance remains pending until
the exact issue-linked candidate passes Verify and reaches main.
