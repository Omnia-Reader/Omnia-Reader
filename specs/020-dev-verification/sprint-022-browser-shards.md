# Browser file timing and shard allocation

Refs #84.

The baseline is green hosted Verify [48994650636](https://github.com/Omnia-Reader/Omnia-Reader/actions/runs/48994650636)
at `0257e2ed2391a2086911410068df6c1d0957de0a`. GitHub job-step timestamps record
Chromium journey steps of 187/153 seconds and WebKit of 254/242 seconds. The
versioned weights derive per-file occupancy from consecutive single-worker
progress timestamps, including between-test overhead. They are scheduling
estimates, not exact per-test durations. The new Chromium termination file has
an explicitly separate local supplement: six passed attempts total 46,841 ms,
from the exact `4ccf028` test source on Linux x86_64, Chromium 160.0.8195.19.
The provenance and original step durations live in
`tools/ci/browser-file-weights.json`.

The planner discovers the current corpus, then allocates whole files with
longest-estimated-file-first placement onto the least-loaded shard. New files
receive the median known weight and remain included. Stale baseline files are
not scheduled. Native `--test-list` selects files; Playwright retains ownership
of their test discovery, assertions, hooks, retries, and execution. This avoids
splitting the convergence file's complete provider/format matrix or afterAll
checks. One worker and existing failure traces remain unchanged.

## Local verification

Candidate: the commit carrying `Refs #84` after `4ccf028`. Node 26.15.0,
Playwright 1.66.0, locked dependencies. No application changes or new build;
these checks collect tests without launching a browser or server.

```bash
node --test tools/ci/browser-shards.spec.mjs
PLAYWRIGHT_JSON_OUTPUT_NAME="$PWD/dist/browser-discovery.json" \
  npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts \
  --project=chromium --list --reporter=json
node tools/ci/browser-shards.mjs plan chromium 1/2 \
  dist/browser-discovery.json tools/ci/browser-file-weights.json dist/browser-shards
PLAYWRIGHT_JSON_OUTPUT_NAME="$PWD/dist/selected-1.json" \
  npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts \
  --project=chromium --list --reporter=json \
  --test-list=dist/browser-shards/shard-1-of-2.txt
PLAYWRIGHT_JSON_OUTPUT_NAME="$PWD/dist/selected-2.json" \
  npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts \
  --project=chromium --list --reporter=json \
  --test-list=dist/browser-shards/shard-2-of-2.txt
```

Repeated for WebKit with separate output paths. Comparing every selected test's
file/line/column/title/project against full discovery verified an exact,
disjoint cover. Results retained locally under `dist/shard-allocation-check/`:

| Browser  | Discovered | Shard 1 tests/files | Shard 2 tests/files | Estimated seconds |
| -------- | ---------: | ------------------: | ------------------: | ----------------- |
| Chromium |        189 |            103 / 23 |             86 / 23 | 190.888 / 190.889 |
| WebKit   |        189 |            100 / 27 |             89 / 19 | 249.272 / 249.329 |

Four Node tests cover deterministic whole-file allocation, exact coverage,
unknown/stale files, missing/failed discovery, unsafe paths, malformed weights
and shard ranges, browser isolation, retry/failure/skip aggregation, and omission
of stdout and attachments from compact timing summaries. All four passed.
The summary CLI was also exercised on the real six-case termination JSON:
48,015.354 ms wall duration, 46,841 ms summed attempts, zero retries/failures.
Node syntax, Prettier, workflow parsing and `git diff --check` passed.

CI now retains built-in JSON reports, compact exact-commit summaries, discovery,
and allocation lists on success and failure for 14 days. The compact summaries
record wall duration and per-file test/attempt/retry/failure/skip counts without
copying attachments, output, or publication contents. Contributor reproduction
and weight refresh instructions are in `docs/verification.md`.

## Pending hosted acceptance

The first hosted run, [48999300275](https://github.com/Omnia-Reader/Omnia-Reader/actions/runs/48999300275)
at `1cd8910`, failed before browser execution: the workflow supplied a relative
JSON reporter output path and the planner could not find
`dist/browser-discovery.json`. Local discovery checks had used an absolute
path. The follow-up carrying `Refs #84` uses the absolute workspace path in
the workflow as well. This is a workflow integration defect, not an accepted
browser run or a timing improvement.

The first hosted run of the changed allocation must pass before #84 closes.
Record its actual shard durations and artifact identities; the estimated table
above does not establish a speedup or a complete hosted run. Existing protected
provider, native runtime and physical-device gates retain their own boundaries.
