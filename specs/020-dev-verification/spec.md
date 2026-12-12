# Reproducible development verification

A developer with locked Node and npm dependencies can run local tests, lint
and a production build with one command. A separate smoke command exercises
import, reading, bookmarks and exact resume without provider credentials.
CI covers Chromium and WebKit broadly and runs critical Firefox and narrow
touch journeys. Ordinary browser failures retain reports and traces.

For sprint #10, one linked contributor guide owns the clean-checkout preflight
and shortest local-only, full-stack, browser, PWA, and Linux-native recipes.
State the Node pin, matching browser revisions, production-build dependency,
server ports, failure traces, and unavailable platform/provider boundaries.

For sprint T082–T083, critical two-device synchronization reports must name
prepare, connect, transfer, converge, tombstone, and replacement stages. Each failing journey callback must identify the actual browser and version, Playwright project,
simulated provider, publication format, and isolated device/profile role.
Attach a structured JSON context to the failing step without copying session,
publication text, or request bodies. Preserve the original failure if attaching
diagnostics also fails. Retain the five core dimensions in native step titles and reporter
attachments without introducing a custom reporter.

For sprint T084, retain actual per-shard and per-file browser durations on both
success and failure. Balance complete test files from measured browser-specific
weights; keep all hooks and provider/format cases within their file. Discover
the current corpus for every plan so new files are included automatically, and
verify that the two shards form an exact, disjoint cover of discovery. Preserve
existing assertions, worker count, retries, traces, and platform/provider gates.
Timings estimate scheduling cost; they are not performance acceptance metrics.

For sprint T085, the default `verify:local` contributor command runs the critical
Firefox reader/library subset when the matching Playwright Firefox binary is
installed. Missing binaries produce explicit installation guidance without
downloading or blocking browser-free verification. If installed Firefox cannot
launch or a test fails, the command fails; availability detection must not mask
a broken host or failed assertions. Existing dedicated Chromium smoke remains.

For sprint T084/T086, retain a first failed browser attempt's trace and error
context even when a later retry makes the job successful. Successful jobs with
no failed attempts should produce no empty failure artifact or warning. Artifact
names distinguish browser, shard job and run attempt, and the guide must explain
where to retrieve failed-attempt evidence from an otherwise green run.
