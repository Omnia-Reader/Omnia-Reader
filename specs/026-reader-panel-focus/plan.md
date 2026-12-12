# Implementation plan

Associate each asynchronous location change with the focus request current
when it starts. Let a new panel action supersede that request. Ignore stale
deferred focus callbacks and reuse the reader's existing panel dismissal.
Exercise two actions in the same browser event turn so the chapter result
arrives after the second panel was selected.
