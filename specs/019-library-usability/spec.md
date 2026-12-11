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
