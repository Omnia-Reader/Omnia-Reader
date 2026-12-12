# Cancel a slow reader open

Sprint issue [#43](https://github.com/Omnia-Reader/Omnia-Reader/issues/43).

While an EPUB or PDF is opening, the reader offers a keyboard-accessible
Return to library action. Leaving returns to the edition's library control
and preserves any saved position. Cancelled work cannot mount a renderer,
announce a failure on the library route, replace progress, or retry a password.
An edition can be opened again after cancelling.
