# Implementation plan

The app owns operation state, reload generations and drawer focus. Keep the
repository contract and exact-edition identity. Serialize import batches at
the app service boundary and add optional per-file progress to that service.
Use existing Material/CDK controls and preserve offline behavior.

Verify race and failure scenarios with deferred repository reads in colocated
tests. Exercise menu and drawer focus, mixed imports and exact resume in
Playwright across desktop and narrow touch viewports. Run the installed PWA
offline gate and production build. Record human and native acceptance separately.
