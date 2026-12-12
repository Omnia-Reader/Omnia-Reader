# Hosted failure reproduction recipe

Refs #86.

The linked [contributor recipe](../../docs/reproduce-hosted-browser-failure.md)
starts from a failed run and exact commit, downloads its matching artifact,
uses a separate detached checkout with the locked Node/dependency/browser
versions, inspects the original trace, builds production output before serving
it on a free loopback port, and retains a zero-retry local replay. It keeps
suite hooks and the complete convergence matrix intact, distinguishes the
initial assertion from cascading cleanup errors, and records intermittent
passes without claiming a fix. Setup failures and expired artifacts are
explicitly separate boundaries. The main contributor guide links the recipe.

## Real artifact and exact-source validation

- Failed hosted run: [48890712475](https://github.com/Omnia-Reader/Omnia-Reader/actions/runs/48890712475).
- Exact source: `e45256456b0f40e809e5cf0bdfb8e3fe5c07e754`.
- Failed job: `Sync convergence (firefox, three consecutive attempts)`;
  the mandatory consecutive-attempt step failed.
- Downloaded artifact: `sync-convergence-rc-firefox-failure`, ID `16579385971`,
  39,433,039 bytes, unexpired when inspected.
- Attempt-2 PDF/Git trace SHA-256:
  `10ae911b859a74626581a826554eee23e35a6cbb2ccf7a7fc98a98ed6cb0b696`.
- ZIP integrity passed; trace metadata identifies Linux, Firefox, Playwright
  1.66.0 and `sync-convergence.spec.ts:258`'s exact PDF/Git case. The first
  failing assertion could not find `Page Two` within `Highlights and notes`;
  subsequent four-case matrix-count errors were retained as later failures.
  The trace was inspected programmatically; interactive Trace Viewer was not
  exercised during this validation.

Validation preserved the active dev checkout and used `git archive` of the
exact historical commit under `/tmp/omnia-hosted-replay-e452`, with a
symlink to the existing installed dependency set, without reinstalling it. Both historical and current
lockfiles have SHA-256
`355ec552e03a7b0592b499aeca7e5ee3495d4ab4c25e6c47adf0636305d6d67c`.
The guide instead uses a fresh detached clone and `npm ci` for a general clean
checkout. Its shell blocks pass `bash -n`, and relative documentation links
resolve. No feature branch or user-owned work was changed for the replay.

On Linux x86_64, Node 26.15.0, Playwright 1.66.0 and Firefox 162.0:

```bash
npx nx build omnia-reader --configuration production --skip-nx-cache
node tools/serve-built-app.mjs dist/apps/omnia-reader/browser 4479
```

With that owned preview running, the exact failing file was replayed:

```bash
BASE_URL=http://localhost:4479 FIREFOX_E2E=1 REMOTE_SYNC_E2E=1 \
  PLAYWRIGHT_HTML_OPEN=never \
  PLAYWRIGHT_JSON_OUTPUT_NAME=/tmp/omnia-hosted-replay-e452/dist/replay.json \
  npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts \
  --project=firefox --workers=1 --retries=0 --trace=retain-on-failure \
  --reporter=line,json --output=dist/replay-results sync-convergence.spec.ts
```

The production build passed without cache. Its manifest SHA-256 is
`b388dfd40439a8fc44766f1fdbb90d52750cf7b014cc3ae6a3eccd4fec36a4af`.
All six cases passed with zero retries (2.1 minutes), including all four
provider/format journeys and the full-file matrix check. The owned preview
closed after the run. Logs: `/tmp/omnia-hosted-replay-build.log` and
`/tmp/omnia-hosted-replay-run.log`; JSON and test outputs remain in the temporary
archive's `dist/` directory. Prettier, recipe shell syntax, links and
`git diff --check` passed.

This validates recipe execution against the actual historical source and
artifact; it does not prove that the intermittent hosted failure was fixed.
The selected file was rerun, not the original complete job's three consecutive
attempts or its additional publication-corpus file. Providers remained
simulated. Native, live-provider, installed-PWA and physical-device acceptance
remain separate.

## Publication

Guide commit `2e3e6f7` is included unchanged in main candidate
`d6ba563431073cff9a3ed592112a87b4040b6edd` after [hosted Verify](https://github.com/Omnia-Reader/Omnia-Reader/actions/runs/49003225576) passed.
The historical-source replay scope and its intermittent-pass limitation above
remain unchanged.
