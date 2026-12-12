# Library stress regressions

Use the constitution's reduced regression workflow. Preserve existing import,
validation, duplicate, synchronization, and sorting contracts.

## Acceptance scenarios

- After publication validation succeeds, a failed optional logical-book lookup
  for synchronization must not delete the local book or report it as failed.
- A throwing import observer must not reject a completed import or prevent
  subsequent observers receiving the successful books.
- Sorting 10,000 logical cards must preserve deterministic order and input
  identity without rebuilding each card's sort record on every comparison.
- Invalid new publications must still be removed; existing duplicates must
  remain protected. No schema, public API, or product-scope changes.

## Verification plan

Add failing fault-injection tests before implementation. Exercise all sort
modes on a deterministic large dataset. Run application tests, application
lint, production build, and focused existing browser library journeys.
Record broad project test results and unavailable gates separately in evidence.md.

## Full library search and filter benchmark (sprint #26)

Reuse the frozen management workload and verify that the rendered library
contains its 1,000 logical books. Measure search from the full list to one
known edition, a reading-status filter with zero matches in the seeded library,
and return to the full list for each action. Keep the four timing distributions
separate. Record the workload digest, raw samples, browser, and production
candidate. This diagnostic can be reproduced locally and does not replace the
primary performance profile or its controlled environment and sample contract.

## Search during cover loading (sprint #27)

Once titles, editions, and reader state are ready, show the library and let
readers search and filter while optional covers load. Use the existing cover
placeholder until a cover arrives. Late cover results must not change the
active query, resurrect removed cards, or create object URLs for a destroyed
library. Keep background cover reads bounded when the library is large.
