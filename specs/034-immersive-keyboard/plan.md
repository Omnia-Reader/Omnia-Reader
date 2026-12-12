# Implementation plan

Make the already focusable reveal control draw its focus outline while
the toolbar is revealed. Synchronize the revealed state with keyboard
focus returning directly to the toolbar. Exercise the keyboard and
dialog in actual desktop browsers using the existing fullscreen shim.

## Pointer and keyboard interaction (#60)

Exercise mouseleave and publication mouseenter with the table of contents trigger focused, including after closing shortcut help. Guard passive pointer transitions while preserving explicit dismissal and focus-out behavior.
