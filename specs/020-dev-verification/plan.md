# Implementation plan

Use existing Nx and Playwright targets. Recheck the documented aggregate
recursion with a bounded command and preserve explicit gateway/native gates.
Make CI call the same local gate and expose exact browser prerequisites and
reproduction commands in README. Preserve release and sync convergence gates.

The sprint #10 follow-up consolidates existing commands in
`docs/verification.md` and links it from README. No executable behavior changes;
verify referenced targets, local links, shell syntax, and the documented
three-browser smoke command. Existing unit/build/native evidence remains
artifact-specific rather than being relabeled as a new clean-host run.

## Sprint T082–T083: sync failure context and named stages

Use one typed wrapper around Playwright's native test.step. Include browser,
provider, format, device role, and stage in its title and attach JSON context
when its callback fails. Preserve callback return values and thrown errors.
Apply it to the complete two-device provider/format matrix without changing
journey order, expected results, gateway behavior, or cleanup. Verify a controlled
failure probe against retained JSON report artifacts and native step metadata,
then run the actual
four provider/format journeys on the three browser engines.

## Sprint T084: timing-based browser file allocation

Retain built-in Playwright JSON reports alongside current HTML reports. Add a
small Node tool that reads current discovery and versioned, browser-specific
file weights, greedily assigns the longest files to the least-loaded shard,
and emits native --test-list files. Unknown files receive a documented median
weight and are never omitted. Keep whole files together to preserve afterAll
and matrix checks. Validate exact/disjoint test coverage with real Playwright
discovery before running hosted CI. Record initial weights as estimates from
single-worker progress timestamps in the last green hosted run; future
refreshes use exact result.duration fields from retained JSON. Summaries omit
attachments, stdout, errors, and publication content. Always retain timings,
including failed attempts, and distinguish retries/skips from passing work.

## Sprint T085: default Firefox contributor coverage

Append a small Node launcher to the existing `verify:local` command after its
production build. Resolve Firefox via Playwright's public executablePath API
and check binary presence, honoring the normal browser cache configuration.
Run the same critical reader-smoke/library-navigation files as hosted Firefox,
with one worker, zero retries and retained failure traces. Explicitly enable
the Firefox project for that child process and propagate launch/test failures.
Do not download binaries or silently skip an installed but broken Firefox.
Verify missing-binary and failure-propagation branches and exercise the real
default command with the installed browser.

Retain failed-attempt trace ZIPs and error contexts with an always-evaluated,
selective artifact upload independent of job failure. Keep the existing full
failure report upload and omit empty trace artifacts. Verify a temporary
controlled first-failure/successful-retry probe, inspect the retained ZIP and
JSON attempt statuses, and remove that deliberate fixture before publication.
