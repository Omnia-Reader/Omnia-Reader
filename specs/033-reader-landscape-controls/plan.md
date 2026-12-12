# Implementation plan

The shell app toolbar is sized in rem units. Use its same height for the
reader's remaining-viewport calculation so that increasing the browser root
font size leaves the page navigation in view. Preserve the existing reader
grid, panel scrolling, and layout breakpoints. Verify with a two-page PDF
at 200 percent reading zoom in a 568 by 320 viewport with a 24 px root font.
