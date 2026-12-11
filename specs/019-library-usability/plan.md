# Implementation plan

The app owns operation state, reload generations and drawer focus. Keep the
repository contract and exact-edition identity. Serialize import batches at
the app service boundary and add optional per-file progress to that service.
Use existing Material/CDK controls and preserve offline behavior.

Verify race and failure scenarios with deferred repository reads in colocated
tests. Exercise menu and drawer focus, mixed imports and exact resume in
Playwright across desktop and narrow touch viewports. Run the installed PWA
offline gate and production build. Record human and native acceptance separately.

For sprint #7, reuse the existing exact-source recovery service and repository
validation. When `readFormat` discovers missing bytes after initial library
loading, run the existing remote-copy probe, whose stale-result guards prevent
removed or reloaded cards from being changed. Add a component regression before
the fix and browser focus assertions to the existing cancellation, mismatch,
and success journeys. No persistence contract, dependency, or reader engine
change is required.
