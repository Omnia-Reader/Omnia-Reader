# Supplemental packaged Linux file journeys

Refs #90. Extends Spec014 T024 toward T047. A reviewer needs proof that
external automation can import a publication, export a native backup and
recover it into a fresh library in an unchanged Linux AppImage.

- [x] Verify the exact AppImage against its provenance, source commit and
      lockfiles. Stage private copies of both drivers and recheck all three.
- [x] Exercise the labelled import and export controls in an isolated Xvfb
      and D-Bus session with fresh home, runtime, configuration and data roots.
      Supply only a synthetic two-page PDF. Confirm import completion and
      verify the exported archive contains the exact publication.
- [x] Start with a second empty profile. Restore the archive through Settings.
      Confirm preview and success, return to Library and open the PDF.
- [x] Test malformed or incomplete evidence, staging and isolation guards,
      verify cleanup, run the focused and live tests and record the results.

No changes to production, profile approval, primary measurement or Android.
The supplemental test must never drive an inherited desktop or use user
library data. Test failure and missing prerequisites cannot certify a run.
