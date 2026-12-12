# Show the active search result

Sprint issue [#46](https://github.com/Omnia-Reader/Omnia-Reader/issues/46).

Selecting a search result opens its reading location and announces the
result's ordinal and result count. Reopening search preserves the selected
result, marks it as current, and brings it into view without moving focus
away from the search field. A new search resets the previous selection.

## Keep the current book's search query (sprint #47)

Closing and reopening search in the same reader keeps the submitted query,
its results, and any unsubmitted edit. Reopening focuses the input.

## Search feedback (sprint #48)

An active scan announces that search is in progress. A completed search with
no matches names the submitted query. A failed search is announced as a
failure and leaves the field available for retry. Typing alone does not
announce a completed search.
