# Sprint 022 convergence evidence

The corrected convergence matrix passed on candidate
`0d5f3d2c6cd1594c9f6cafd52ecd1ce607b8bf22`. Issue #12 remains open pending
shared-branch integration. Earlier failed candidates below remain unaccepted.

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
configuration only. The runtime evidence follows.

## Corrected hosted matrix passed

[Release-candidate run 48894307033](https://github.com/Omnia-Reader/Omnia-Reader/actions/runs/48894307033)
executed the corrected command with `--workers=1 --retries=0`, retaining failure
traces. Each browser completed three consecutive attempts with nine tests per
attempt: **81 passed**, with no retry or flaky result in these jobs.

| Browser  | Job                                                                                                    | Attempt results  |
| -------- | ------------------------------------------------------------------------------------------------------ | ---------------- |
| Chromium | [150370597286](https://github.com/Omnia-Reader/Omnia-Reader/actions/runs/48894307033/job/150370597286) | 9 + 9 + 9 passed |
| Firefox  | [150370597305](https://github.com/Omnia-Reader/Omnia-Reader/actions/runs/48894307033/job/150370597305) | 9 + 9 + 9 passed |
| WebKit   | [150370597502](https://github.com/Omnia-Reader/Omnia-Reader/actions/runs/48894307033/job/150370597502) | 9 + 9 + 9 passed |

Logs downloaded through the completed-job API are
`/tmp/omnia-convergence-zero-{chromium,firefox,webkit}.log`. They contain all three
explicit zero-retry commands and pass counts. The ordinary PR matrix also passed
one nine-test attempt per browser on the same candidate.

The earlier intermittent Firefox panel failure was not reproduced in this
accepted matrix. No product-code fix or causal explanation is claimed for it.
The correction enforces the acceptance gate rather than masking failures with
retries. These are isolated provider fixtures, not live-provider or staging
acceptance, and do not authorize a provider-maturity promotion.

## Integration

The zero-retry gate is integrated on `main` at `01cb0c1`. [Verify passed](https://github.com/Omnia-Reader/Omnia-Reader/actions/runs/48900475826) for that integrated revision. The three consecutive convergence runs above belong to the separate release candidate.
