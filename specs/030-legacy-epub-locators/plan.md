# Implementation plan

Build the exact commit before the EPUB renderer switched to sandboxed inline
frames. Capture the old reader's records through the normal progress,
bookmark, and annotation flows using a synthetic publication. Verify those
records against the same publication bytes in current Chromium, Firefox,
and WebKit. Keep test inputs and evidence together.
