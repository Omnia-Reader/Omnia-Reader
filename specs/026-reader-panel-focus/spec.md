# Preserve reader panel focus during navigation

Sprint issue [#44](https://github.com/Omnia-Reader/Omnia-Reader/issues/44).

If a reader opens another panel while a chapter change is still finishing,
the new panel stays open and keeps its focus. Dismissing it restores focus to
its own trigger. A chapter change with no intervening action still returns
focus to the reading surface.
