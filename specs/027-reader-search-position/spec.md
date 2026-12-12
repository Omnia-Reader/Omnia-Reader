# Show the active search result

Sprint issue [#46](https://github.com/Omnia-Reader/Omnia-Reader/issues/46).

Selecting a search result opens its reading location and announces the
result's ordinal and result count. Reopening search preserves the selected
result, marks it as current, and brings it into view without moving focus
away from the search field. A new search resets the previous selection.

## Keep the current book's search query (sprint #47)

Closing and reopening search in the same reader keeps the submitted query,
its results, and any unsubmitted edit. Reopening focuses the input.
