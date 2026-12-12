# Implementation plan

Give each reader route one open cancellation signal. Abort it on teardown
and check it at asynchronous boundaries before mounting or persisting state.
Reuse each engine's teardown and cancel abortable resource requests and event
waits. Publication preparation already started inside the EPUB runtime must
settle before its book is destroyed. Browser-managed module loads may finish,
but a late engine must be closed without opening its publication.

Exercise a delayed PDF worker and an EPUB cover request, focus return, and
reopening. Use engine and shell unit tests for active cancellation and late
completion.
