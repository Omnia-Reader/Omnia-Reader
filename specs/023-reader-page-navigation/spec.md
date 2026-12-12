# Show reading position and page navigation

Sprint issue [#41](https://github.com/Omnia-Reader/Omnia-Reader/issues/41).

After a PDF opens, readers see the current and total page numbers next to
Previous and Next. For a paginated EPUB, readers see their page within the
current section and the overall progress. Both buttons work with a keyboard,
mouse, or touch and follow the engine's reading order in LTR and RTL books.

Previous and Next indicate known publication boundaries. At the end of a
two-page PDF, Next is unavailable and Previous remains usable. Moving to a
boundary keeps keyboard focus on the control the reader used. The existing
page count updates as navigation completes.
