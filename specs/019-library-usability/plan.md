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

For sprint #21, record ordered file outcomes at the existing serialized import
service boundary. Render the latest batch in the library and reuse the picker
and validation path for one replacement. Keep result state in memory and guard
replacement against a newer batch. Add a browser regression for a mixed batch,
keyboard activation, picker cancellation, and recovery. No repository schema
or platform API change is required.

For sprint #22, return the outcome from the existing repository import that
checks identity and repairs missing binary storage. Keep the existing
record-only method for callers that do not need classification. The app
reports the outcome after reader validation. The storage schema and existing
repair and sync behavior stay the same.

For sprint #23, request cancellation at the serialized import service and
observe it between files. Keep the current transaction and repository cleanup
path intact. The library keeps progress and results visible and provides a
keyboard-operable cancel action. Verify a deferred in-flight operation and a
subsequent import in unit tests.

For sprint #24, keep one in-memory snapshot of the library search, filter, and
opening control. Capture it only on an attempt to open a readable book and
restore it on return after the cards have loaded. Use the existing logical
book identity and format-badge IDs for focus. Verify ordinary library navigation
and browser Back in the production preview.

For sprint #25, extend the existing zero-results view and reuse the filter
reset handler. Share reading-status labels between the selector and the empty
result message. Verify the explanation and its keyboard reset against a
populated library.

For sprint #28, reproduce the overflow using a real long-title association at
360 px and 200% root text size. Use the existing card layout and controls and
let them reflow before the title or format labels are clipped. Verify grid and
list views, tap targets, and keyboard menu focus with the production preview.

For sprint #33, translate canonical availability causes into reader-facing
next steps without changing their classification. Use one description per
unavailable format on the card, expose it to assistive technology, and reuse
the explanation in the reader when opening that edition fails.

For sprint #34, build the report by selecting the allowed fields from the
current failed-format state. Keep the dialog preview and save operation on the
same serialized snapshot. Reuse the platform's file-save flow. Exercise the
menu on a synthetic missing copy and verify the saved bytes against the preview.

For sprint #35, add an explicit retry through the existing metadata extractor.
Bypass the automatic cover shortcuts only for this action and verify the source
before reading it. Keep the existing logical-book catalog policy. Verify a
stale fallback title is replaced from the stored file, with the same card and
focus return.

For sprint #36, share the filename-to-title conversion across import and
association. Apply it only when initializing fallback metadata. Import a
protected PDF with a separator-heavy filename, then export it to verify the
suggested filename and bytes. Use domain tests for the separator rules.

For sprint #37, pass multilingual metadata into the existing generated EPUB
fixture and check which card matches each query at the normal library search
entry point. Keep the existing search normalization.

For sprint #38, exercise the browser file input's cancellation event for all
three entry points. Simulate focus leaving the app while the picker is open
and verify the action's focus target and unchanged library state. Record
native file-dialog acceptance separately.

## Desktop screen reader import completion (#9)

The private Orca session returned focus to the document body on import and
did not announce the new result. Exercise real focus loss in a browser and
unit-test both completion and independent navigation. Focus the rendered
result heading when the disabled launch control has lost focus. Associate
the batch summary with that heading without placing every result in a live
region. Repeat the keyboard check with Orca and verify cancellation.
