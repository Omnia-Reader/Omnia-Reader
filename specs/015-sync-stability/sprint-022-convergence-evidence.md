# Sprint 022 convergence evidence

Issue #12 remains open. No complete accepted release-candidate convergence
matrix is available.

## Retained failures

Candidate `e45256456b0f40e809e5cf0bdfb8e3fe5c07e754`:
[release-candidate run 48890712475](https://github.com/Omnia-Reader/Omnia-Reader/actions/runs/48890712475)
failed its Firefox convergence job. The second pass failed to observe the
Highlights and notes panel in the clean PDF replacement profile. The retained
page snapshot still shows the synchronized highlight and note in the PDF, so
this evidence alone does not establish missing synchronized data. Later retries
and worker-local scenario-count failures do not replace the first failure.
Chromium and WebKit jobs reported success, but the command inherited CI test
retries and therefore did not enforce the required zero-retry gate.

Local candidate `0b06a46bde805c3aac153cadaaac0764468754a2` had three Chromium
passes and two Firefox passes before the third Firefox pass failed to write
traces with EDQUOT (-122). Moving temporary/output files to the workspace disk
removed that storage failure; the next Firefox pass failed while waiting for
automatic synchronization to finish before enabling manual sync. These runs
are diagnostic evidence, not an accepted matrix.

## Gate correction

The Nx `sync-convergence` target now passes `--retries=0` explicitly for both
pull-request and release-candidate jobs. Validation used Node 26.15.0:

```sh
CI=true FIREFOX_E2E=1 REMOTE_SYNC_E2E=1 node node_modules/.bin/playwright test \
  --config apps/omnia-reader-e2e/playwright.config.ts --workers=1 --retries=0 \
  --list --reporter=json sync-compatibility-corpus.spec.ts sync-convergence.spec.ts
```

All three resolved projects (Chromium, Firefox, WebKit) report `retries: 0`.
Output: `/tmp/omnia-convergence-zero-retry-config.json`. This verifies gate
configuration only. T101 and issue #12 remain pending the actual complete run.
