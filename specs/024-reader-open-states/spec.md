# Distinguish reader open states

Sprint issue [#42](https://github.com/Omnia-Reader/Omnia-Reader/issues/42).

The reader announces that loading is active while it opens a publication.
A password challenge replaces that status with a focused password dialog.
When the exact source is unavailable, the reader identifies the local copy
and retains the cause-specific recovery guidance. If the source is available
and the reader cannot display it, show a distinct display-failure heading.
Return to library remains available for both failures.

## Cancel and reopen a protected PDF (sprint #55)

Cancelling the password prompt leaves the PDF closed and focuses Return
to library. Returning focuses the edition's opening control. Reopening
requires a fresh password. An incorrect submission clears the input,
reports the error, and allows keyboard retry.
