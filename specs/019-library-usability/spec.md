# Trustworthy and accessible library

Readers can distinguish loading, empty, unavailable and stale library states and
retry a failed read without losing visible books. A cover failure only affects
that cover. Concurrent reads cannot restore obsolete cards or messages.

Importing through the picker, drop or native intake preserves completed files
and classifies each source once. The picker cannot open twice. During a batch
the library names the current file and shows completed and total counts. The
result distinguishes duplicates, additions and failures and lets readers select
replacement files for failures.

Opening, resuming and choosing an available format are direct actions. Grid and
list show readable titles and format labels at 360 px and 200% zoom. Primary
touch targets are at least 44 px. Secondary operations use labeled menus and
retain confirmation for removal. A keyboard user can open and dismiss the
mobile drawer, reach every link and return focus to the trigger. Closed mobile
and collapsed desktop navigation expose no hidden tab stops.

## Unavailable-copy recovery (sprint #7)

An unavailable format keeps its progress and annotations and explains why its
bytes cannot be read. Its card offers exact-file replacement and synchronized
download only when an exact remote copy is available. If a copy disappears
after the card was loaded, attempting to open it must expose those same
recovery actions without a page reload. A rejected wrong-edition replacement
must leave reading data intact and explain the mismatch. Successful, rejected,
and cancelled replacement returns keyboard focus to the format badge.

## Per-file import results (sprint #21)

The library shows a row for each file in the latest completed import batch,
including added files, duplicates, and failures with the reason. Keep selection
order and distinguish files with the same name by their row position. A failed
row can open a picker for one replacement file. Cancelling leaves the result
intact. Retrying updates only that row and leaves the other outcomes and
committed books intact. Return focus to the row after the retry or cancellation.
The picker, desktop drop, and native intake share the same outcome model.

## Repaired copies in import results (sprint #22)

When importing the exact edition restores an unavailable local copy, show
“Repaired” in its file row and count the repair separately from already-owned
editions, new books, and failed files. A second occurrence of the repaired
edition in the same batch is a duplicate. Repair keeps the edition's identity,
library membership, and reading state.

## Cancel a multi-file import (sprint #23)

While the library is importing a file and more files are waiting, readers can
stop the batch from the progress area. The current file finishes its normal
validation and storage operation. Waiting files do not start. Previously
imported books stay available, and the result identifies each file that was
skipped. Cancelling one batch does not affect a later batch.

## Return to a filtered library (sprint #24)

When a reader opens a book from the library and returns, restore the search
text and reading-status filter. Return focus to the card action used to open
the book if it is still visible. If the result changed while reading and the
card has left the filtered list, keep the filter and focus the search field
or the library heading when no search field is present.

## Explain an empty result (sprint #25)

When books exist but the library shows zero matches, name the active search
and reading-status filter with the same wording as their controls. Offer one
reset action that clears both and returns focus to the search field. Keep the
initial empty-library state for a library with no books.

## Long cards at narrow widths (sprint #28)

At 360 px with enlarged text, a card with a long title and both EPUB and PDF
editions keeps its title and format labels within the card in grid and list
views. Each format remains directly readable and its actions remain keyboard
accessible. Opening and dismissing an action menu returns focus to its trigger.

## Recovery guidance for different storage failures (sprint #33)

When a format is unavailable, explain whether the local file is missing,
storage access is blocked, or an integrity check has quarantined it. Show the
next step next to the affected format and associate the guidance with its
keyboard-focusable control. Preserve the existing exact-edition and verified
synchronized recovery actions.

## Preview recovery diagnostics (sprint #34)

A failed format's Actions menu opens a diagnostics preview for that edition.
The report includes the format, canonical status and cause, and whether a
verified synchronized copy is available. The preview and saved file contain
the same data. The report excludes book titles, filenames, identifiers, files,
reading state, and sync credentials. Readers decide whether to save the report,
and closing it restores focus to the format's Actions button.

## Refresh metadata from the existing edition (sprint #35)

The Actions menu for a readable format offers an explicit metadata refresh.
It retries extraction from the existing verified file even if an earlier cover
or metadata attempt failed. Success updates the available catalog metadata
and preserves the edition's identity and reading state. A failed refresh
explains the problem while keeping the existing entry available.

## Filename-derived titles (sprint #36)

When a newly imported or attached edition has no embedded title, derive its
display title from the filename. Remove the final EPUB or PDF extension and
collapse whitespace, underscore, and repeated hyphen separators. Preserve lone
hyphens, case, and the original script. Show “Untitled publication” if only
separators remain. Keep the original filename in the edition record, where
export and local diagnostics can use it. Embedded titles retain precedence.

## Multilingual search coverage (sprint #37)

Exercise title and author search with real imported EPUB metadata that combines
Latin diacritics with Japanese, Cyrillic, and Greek text. Verify uppercase and
decomposed queries, and confirm clearing search restores the full library.

## Cancel file selection (sprint #38)

Cancelling the import, exact-file replacement, or backup restore picker leaves
existing editions and their reading data intact. The import and restore buttons
regain focus; replacement returns focus to the affected format badge. Keep
the previous import result available when no new file was selected.

## Desktop screen reader import completion (#9)

After a file selection completes, keyboard users must be able to locate the
result and hear the outcome without searching from the top of the library.
Preserve focus if they have moved to another control while import was busy.
Cancelling the picker or stopping a batch must retain its existing target.
