# Implementation plan

Reuse the format engines' search locators and reader focus return. Track the
selected result in the shell, announce its position in a persistent status
region, and scroll the marked result into view when search reopens. Verify
a PDF page match and an EPUB text match from the middle of a long results list.

For sprint #47, verify the existing reader-scoped query and results after
closing and reopening the search panel. Verify both a submitted query and
a draft edit on desktop and mobile layouts.

For sprint #48, use the existing on-demand search scan and track its submitted
query. Report active scanning and empty completion in one status region, and
publish failures as alerts. Prevent submission before the publication is ready.
