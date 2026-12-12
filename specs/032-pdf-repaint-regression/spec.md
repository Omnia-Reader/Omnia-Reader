# Verify PDF canvas repaint and reopen

Sprint issue [#54](https://github.com/Omnia-Reader/Omnia-Reader/issues/54).

The PDF viewer keeps drawing the expected page after zoom, rotation,
viewport resize, and reopen. A blank canvas or a visible canvas containing
the previous page fails the regression.
