# Browser file timing and shard allocation

Refs #84.

The planner discovers the current corpus and assigns whole files, longest
estimated first, to the least-loaded shard. New files get the median known
weight and remain included; stale weights do not schedule deleted files.
Native `--test-list` keeps assertions, hooks, the single worker, retry policy,
and failure traces intact. The complete convergence provider/format matrix
stays in its file. Built-in JSON, compact timing summaries, discovery and
allocation plans are retained on success and failure for 14 days. Artifact
names include the run attempt so a rerun preserves the earlier observations.

## Measured hosted evidence

Hosted Verify [49000146357](https://github.com/Omnia-Reader/Omnia-Reader/actions/runs/49000146357)
passed at `20726cdb17f348433e3132ca25e556f3d7311f7f`, now on main. This contains
allocator `1cd8910`, contributor Firefox gate `5b971f9`, and absolute discovery
path correction `20726cd`.

| Browser  | Shard | Tests | Skipped | Wall seconds | Failed/retried attempts | Artifact ID |
| -------- | ----- | ----: | ------: | -----------: | ----------------------- | ----------- |
| Chromium | 1/2   |   103 |       8 |      169.166 | 0 / 0                   | 16627722795 |
| Chromium | 2/2   |    86 |      21 |      126.959 | 0 / 0                   | 16628226778 |
| WebKit   | 1/2   |   100 |      27 |      362.710 | 1 / 1                   | 16628192061 |
| WebKit   | 2/2   |    89 |      10 |      243.781 | 0 / 0                   | 16627698082 |

Each browser's two native result reports form an exact, disjoint cover of all
189 discovered tests in 46 files. Existing feature-flag/platform skips remain
explicit. The WebKit association case in `example.spec.ts` failed first because
console capture saw `Unable to get page 2 to initialize viewer Error: Transport
destroyed`, then passed on retry. Its first failure, retry and flaky status are
retained in native JSON and compact summaries. This is not a clean first-attempt
pass, a reader-lifecycle fix, or evidence of a speedup. Runtime/provider release
gates remain separate.

Reports are downloaded locally under `dist/hosted-shard-20726cd/`. The versioned
weights now use their exact per-file `result.duration` sums, including every
failed and retried attempt, separately per browser. Zero-cost skipped files
receive a 1 ms scheduling floor. The baseline records the run, exact commit,
artifact names/IDs and retry context. It replaces the initial progress-timestamp
estimates from green run [48994650636](https://github.com/Omnia-Reader/Omnia-Reader/actions/runs/48994650636)
at `0257e2e` (journey steps Chromium 187/153 seconds, WebKit 254/242 seconds).
All observations are scheduling costs, not renderer or release performance
acceptance. The original weights, including their separate local termination
supplement, remain in Git history at `1cd8910`.

## Local verification and refreshed allocation

Node 26.15.0, Playwright 1.66.0 and locked dependencies. Four Node tests passed:
deterministic whole-file allocation, exact coverage, unknown/stale files,
missing/failed discovery, unsafe paths, malformed weights/shard ranges, browser
isolation, all retry/failure/skip durations, and exclusion of stdout/attachments
from compact summaries. The summary CLI also processed the real six-case
termination JSON: 48,015.354 ms wall, 46,841 ms summed attempts, zero retries.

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

Repeated for WebKit with separate paths. Comparing file/line/column/title/project
against full discovery proved an exact, disjoint cover both before the hosted
run and after refreshing the measured weights. Latest local plans under
`dist/shard-allocation-check/`:

| Browser  | Discovered | Shard 1 tests/files | Shard 2 tests/files | Estimated seconds |
| -------- | ---------: | ------------------: | ------------------: | ----------------- |
| Chromium |        189 |             57 / 17 |            132 / 29 | 146.723 / 146.719 |
| WebKit   |        189 |             58 / 17 |            131 / 29 | 300.353 / 300.336 |

These refreshed estimates include the observed retry cost and do not predict
clean runtime performance. Their changed hosted allocation passed the final hosted gate below. No application changes or new build were needed for
this harness-only slice; local collection does not launch a browser/server.
Node syntax, Prettier, workflow parsing and `git diff --check` passed.
Contributor reproduction/refresh instructions are in `docs/verification.md`.

## Retained integration failure

Run [48999300275](https://github.com/Omnia-Reader/Omnia-Reader/actions/runs/48999300275)
at `1cd8910` ended cancelled after all four planning steps failed before browser
execution: a relative JSON reporter path left the planner unable to open
`dist/browser-discovery.json`. Local collection had used an absolute path.
`20726cd` corrected the workflow to the absolute workspace path, and the next
run passed planning and journeys on all four shards. No failed planning attempt
is counted as a browser pass or timing improvement.

## Final hosted publication

The refreshed allocation and per-attempt artifacts passed [Verify 49003225576](https://github.com/Omnia-Reader/Omnia-Reader/actions/runs/49003225576) at
`d6ba563431073cff9a3ed592112a87b4040b6edd` and reached main unchanged. Its native
reports retain every attempt; timings remain observations rather than speedup
or clean first-attempt claims.

| Browser  | Shard | Tests | Skipped | Wall seconds | Failed/retried attempts |
| -------- | ----- | ----: | ------: | -----------: | ----------------------- |
| Chromium | 1/2   |    57 |       1 |      155.879 | 0 / 0                   |
| Chromium | 2/2   |   132 |      28 |      177.051 | 0 / 0                   |
| WebKit   | 1/2   |    58 |       3 |      373.266 | 2 / 2                   |
| WebKit   | 2/2   |   131 |      34 |      309.577 | 2 / 2                   |

WebKit's PDF resume/annotation case and injected-quota recovery case each
failed twice before passing on their final configured retry. The first
case could not find `No annotations yet.`; the latter retained PDF transport/
page-view errors during teardown. These failures remain in the reports and are
not relabelled as lifecycle fixes or zero-retry passes. Artifacts are retained
under `browser-timings-<browser>-<job-index>-attempt-1`; downloaded copies are
in `dist/hosted-shard-d6ba563/`. Both shard pairs still cover the same full
189-test corpus. Primary performance and full provider promotion stay separate.

## Further hosted observations, without a speedup claim

Run 49010824080 at `b8bc8a15e8ae3816ff3b95b0be1b1f66041dab46` completed
all four broad browser shards with zero failed attempts or retries. Downloaded
artifact JSON verified an exact disjoint cover of all **190 discovered cases**
per browser (the new opt-in benchmark is skipped in ordinary CI):

| Shard        | Actual wall time | Passed | Skipped |
| ------------ | ---------------: | -----: | ------: |
| Chromium 1/2 |        168.690 s |     55 |       1 |
| Chromium 2/2 |        142.906 s |    105 |      29 |
| WebKit 1/2   |        234.138 s |     74 |      32 |
| WebKit 2/2   |        306.388 s |     78 |       6 |

Artifacts: 16632394073, 16632690973, 16633046004, 16632308259 respectively,
retained locally under `dist/hosted-shard-b8bc8a1/`. Overall run was subsequently
cancelled when dev advanced; this is completed browser-job proof, not a fully
verified packaging run. No failed-attempt trace artifact was expected on those
zero-failure shards. At the later d11b397 run, the legacy locator case failed
once then passed; the new selective artifact upload retained that first trace
even though the job succeeded. See the [hosted replay receipt](sprint-022-hosted-reproduction.md).
Historical WebKit retries remain recorded above; these observations do not
establish a performance improvement or erase earlier intermittent failures.
