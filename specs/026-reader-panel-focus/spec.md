# Preserve reader panel focus during navigation

Sprint issue [#44](https://github.com/Omnia-Reader/Omnia-Reader/issues/44).

If a reader opens another panel while a chapter change is still finishing,
the new panel stays open and keeps its focus. Dismissing it restores focus to
its own trigger. A chapter change with no intervening action still returns
focus to the reading surface.

## Dismiss reader panels (sprint #45)

Escape and the app's platform Back action dismiss a single active reader
panel and restore focus to the control that opened it. This applies to
contents, bookmarks, search, settings, and highlights and notes. Mobile
panels opened from Reader actions return to the Reader actions trigger.
A handled or auto-repeated Escape does not dismiss another layer.
