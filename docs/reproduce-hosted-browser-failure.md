# Reproduce a hosted browser failure

Start with the failed run, its exact commit and retained trace. A setup failure
before browser launch has no case trace: inspect its failing job step first.
This recipe uses a separate detached checkout and leaves your current branch
and uncommitted changes untouched. It requires GitHub CLI access to the run,
Git, the Node version manager used in [verification](verification.md), and the
host packages required by the selected Playwright browser.

## Capture the run and its artifact

From the repository, choose a failed run and inspect the failing job:

```bash
failed_repo=Omnia-Reader/Omnia-Reader
failed_run=48890712475
replay_dir="$(mktemp -d "${TMPDIR:-/tmp}/omnia-browser-replay.XXXXXX")"
printf '%s\n' "$replay_dir"
failed_commit="$(gh run view "$failed_run" --repo "$failed_repo" --json headSha --jq .headSha)"
gh run view "$failed_run" --repo "$failed_repo" --json headSha,jobs \
  > "$replay_dir/run.json"
gh api "repos/$failed_repo/actions/runs/$failed_run/artifacts" \
  --jq '.artifacts[] | {id,name,expired,size_in_bytes}'
```

Choose the artifact for that failed job, browser and attempt. For this retained
example it is `sync-convergence-rc-firefox-failure`; broader compatibility
artifacts use `browser-<browser>-<job-index>-failure`. A job that
passed after retries retains failed-attempt traces/error contexts separately as
`browser-attempt-failures-<browser>-<job-index>-attempt-<run-attempt>`. Use that
artifact for the original failed attempt, not only the final successful retry.
New timing artifacts also
include the exact allocation plan and native JSON results. An expired artifact
cannot be recovered by checking out source; record that boundary and retain a
new trace on local replay.

```bash
gh run download "$failed_run" --repo "$failed_repo" \
  --name sync-convergence-rc-firefox-failure --dir "$replay_dir/evidence"
gh repo clone "$failed_repo" "$replay_dir/source" -- --no-checkout
cd "$replay_dir/source"
git switch --detach "$failed_commit"
test "$(git rev-parse HEAD)" = "$failed_commit"
nvm install
nvm use
test "$(node --version)" = "$(cat .nvmrc)"
npm ci
npx playwright install --with-deps firefox
```

Stop if a command fails. Use the checked-out lockfile and its matching browser
revision, not a system browser or the current branch's dependencies. Do not
upgrade dependencies while reproducing. Record host OS and the actual browser
version separately; matching the commit does not make two hosts identical.

## Inspect the original trace

Select the first failed attempt's `trace.zip` under the downloaded evidence.
The example has an `attempt-2` PDF/Git failure. Use a quoted local path:

```bash
npx playwright show-trace "$replay_dir/evidence/attempt-2/sync-convergence-synchroni-7ce8f-een-two-devices-through-git-firefox/trace.zip"
```

Read the first failed action/assertion, its source location, locator, call log,
page snapshot and network timing. Later cleanup or `afterAll` errors can be
consequences of the first failure. In this example the first missing element
is `Page Two` within `Highlights and notes`; subsequent four-case matrix-count
errors do not identify a separate initial failure. Recent reports also attach
browser/version, simulated provider, format, device role and named sync stage.

A trace is an observation of the original run. Opening it does not rerun tests,
restore an old browser profile, or reproduce a provider session.

## Build and rerun the failing file

Use a free loopback port and the production build from the detached commit.
Build before starting its server. In one terminal, from the detached checkout:

```bash
npx nx build omnia-reader --configuration production --skip-nx-cache
node tools/serve-built-app.mjs dist/apps/omnia-reader/browser 4479
```

In a second terminal, set `replay_dir` to the same printed directory and enter
`$replay_dir/source`. Run the failing file with its original browser and
feature flags, one worker, zero retries, and retained failure traces:

```bash
BASE_URL=http://localhost:4479 FIREFOX_E2E=1 REMOTE_SYNC_E2E=1 \
  PLAYWRIGHT_HTML_OPEN=never \
  PLAYWRIGHT_JSON_OUTPUT_NAME="$replay_dir/replay.json" \
  npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts \
  --project=firefox --workers=1 --retries=0 --trace=retain-on-failure \
  --reporter=line,json --output="$replay_dir/replay-results" \
  sync-convergence.spec.ts
```

Keep the entire convergence file together: its `afterAll` checks require all
four provider/format cases. Filtering one PDF/Git case would introduce a
matrix-count failure. Other files can be narrowed with a quoted test title
only after confirming they have no shared suite requirements. Preserve
`PWA_E2E`, `REMOTE_SYNC_E2E`, `FIREFOX_E2E`, mobile-project selection, and other
flags from the failed job as applicable. Read the workflow at `failed_commit`,
not just the latest workflow. For an order-dependent failure, rerun the original
shard/allocation list and relevant preceding files after the focused replay.

Stop the foreground preview with Ctrl-C when finished. Do not rebuild a served
output or reuse another application's listener. Keep the downloaded original
trace, first local failure, JSON result, command, commit, OS/browser versions,
and output paths. Record a local pass as a pass at that exact scope; it does
not prove an intermittent hosted failure fixed. Keep repeated zero-retry
attempts as separate evidence instead of hiding earlier failures with retries.

All providers in this example are deterministic fixtures. No live credentials
are needed. Live-provider, staging, packaged-native, installed-PWA and device
failures require their own documented environments and cannot be substituted
with this browser replay.
