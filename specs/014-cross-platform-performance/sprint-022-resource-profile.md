# Repeated reader resource profile — sprint T089

Refs #89. Implementation and method:
[Reader resource profiles](../../docs/reader-resource-profiles.md).

## Regression discovered during profiling

The initial dirty-worktree probe used production artifact manifest
`d819e39c5422e7ac7033149e0c7a26aee5af7482e879e07cd86f6bd075fdca66`
(built from `9ddd9f752bb5cfa7461c2ba1844763f1e7cc7ba2`). Both formats
completed all twelve cycles; PDF passed, while EPUB failed the zero-error check
with five `Cannot read properties of undefined (reading 'content')` console
errors. The installed `@likecoin/epub-ts` 0.6.9 runtime's Section.load resumes
an asynchronous request and accesses content hooks after Book.destroy clears
them. Location generation was still running when the visible reader closed.

The engine now drains its started generation before destroying the book, and
checks for an aborted/stale mount before starting generation. Teardown also
continues if generation's final location refresh rejects; mounting retains its
original error. Deferred-generator regressions cover successful and rejecting
refreshes. Removing the drain produced **1 failed / 25 passed**; restoring it
passed, and the expanded rejection case passed **27 tests**.

A first fixed-build dirty-worktree probe passed both formats, **24 total cycles,
zero console/page errors**, in 16.3 seconds. Its immediate snapshots showed
transient EPUB teardown work, so the final profiler also captures a separately
labelled fixed two-second observation interval. This is diagnostic sampling,
not a claim that arbitrary asynchronous work has quiesced.

Local logs: `/tmp/omnia-resource-probe.log`,
`/tmp/omnia-resource-epub-red.log`, `/tmp/omnia-resource-final-checks.log`,
`/tmp/omnia-resource-fixed.log`. Initial partial and fixed reports remain under
`dist/reader-resource-probe/` and `dist/reader-resource-fixed/` respectively.
These exploratory results are not clean-candidate acceptance.

## Final evidence

Clean committed candidate profiling and hosted verification are pending.
