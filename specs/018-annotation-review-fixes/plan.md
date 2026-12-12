# Unavailable annotation location

Handle rejected locator navigation in the reader shell with the existing
annotation alert. Keep the saved annotation and panel available. Use the
reader's focus request sequence to ignore stale navigation completions.
Exercise the recovery on a legacy EPUB fixture with a removed section and
confirm that a valid locator still works in all three desktop engines.

## Annotation save feedback

Keep save feedback in the editor and use the reader's existing announcement
area after a successful save that closes it. Tie feedback to the current
editor and draft. A failed write keeps the current draft in place and the
retry uses the existing save path.
