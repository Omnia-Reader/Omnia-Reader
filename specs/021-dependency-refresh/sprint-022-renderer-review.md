# Independent renderer update evaluation — sprint T092

Refs #92. This evaluation compares each renderer with its current pin for
saved positions, automated reader-shell accessibility and production offline
behavior. It leaves the dependency pins and platform support claims unchanged.

## Candidate isolation and current versions

The npm registry and upstream releases were checked on 2026-12-12:

| Renderer            | Repository pin | Independently evaluated candidate |
| ------------------- | -------------- | --------------------------------- |
| `@likecoin/epub-ts` | 0.6.9          | 0.7.4                             |
| `pdfjs-dist`        | 6.2.108        | 6.5.438                           |

Both private candidates start from source commit
`d11b397da33614369e9b0663e22f272374c53704`, including the same EPUB close fix
in baseline and candidate. Only one renderer is replaced in each private tree.
The repository's manifests, lockfile, renderer files and shared dependency files
are unchanged by the evaluation. Private overrides use unpacked npm tarballs.
Clean installation of a new lockfile and hosted CI remain unverified.

- EPUB candidate tarball integrity:
  `sha512-CYSTx9O1NKAe6iJqcULaCSbWQwgai3wmakl0/EreSwCh8QzRRHOYBjMuifqSjbami+uKDONJvXQg1Mhv3WP9/Q==`.
- PDF candidate tarball integrity:
  `sha512-vg8Pw1x+AFKy4AMDvhuWl5cOYV8d698UoEANoFFhc79hqXDnZQqnOXoxw3HG907WHOg1JYOvLhP756boddFxpA==`.
- Private roots: `dist/renderer92-evaluation/epub/` and
  `dist/renderer92-evaluation/pdf/`. Each contains its immutable archived source
  and `renderer-evaluation-identity.json`. Baseline packages are referenced
  read-only; the replaced renderer is extracted into a new real directory,
  never over a symlink. PDF worker and viewer assets therefore resolve from the
  private candidate's own package.
- Candidate and baseline Node requirement is compatible with Node 26.15.0.
  EPUB retains JSZip `^3.10.1` and optional LinkeDOM peer support. PDF changes its
  optional native canvas range from `^1.0.0` to `^1.0.13`; browser evaluation does
  not prove optional native-module installation or packaged operation.

The temporary directory could not hold full dependency copies. These small
overlays use the repository's ignored disk-backed `dist/` area.

## EPUB review

[0.6.10](https://github.com/likecoin/epub.ts/releases/tag/v0.6.10) changes mixed
spine layouts and vertical-writing detection.
[0.7.0](https://github.com/likecoin/epub.ts/releases/tag/v0.7.0) changes the typed
return of superseded display calls, narrows deep exports and fixes several
queue, cancellation and resource-lifecycle paths. Existing Omnia root imports
and awaited display calls require a real build and lifecycle regression run.
[0.7.2](https://github.com/likecoin/epub.ts/releases/tag/v0.7.2) hardens link-scheme
classification for ASCII control characters and documents sandbox limits.
Omnia also sanitizes publication documents and mediates link handling. The
upstream change alone does not establish exposure in Omnia.
[0.7.3](https://github.com/likecoin/epub.ts/releases/tag/v0.7.3) fixes escaped
resource filenames, and
[0.7.4](https://github.com/likecoin/epub.ts/releases/tag/v0.7.4) handles typed-array
inputs and sibling rejected startup promises. Preserve the existing locator,
security and offline checks when upgrading.

## PDF review

[6.5.438](https://github.com/mozilla/pdf.js/releases/tag/v6.5.438) changes text-layer
layout and introduces an additional renderer-worker path, alongside rendering,
forms and accessibility fixes. The existing parsing worker is not that new
renderer worker. In the actual candidate, `RendererWorker.isAvailable` requires
an explicitly supplied renderer source/port; the default source is empty.
Omnia supplies only its existing parsing worker, so worker rendering remains
unselected. The evaluation covers the existing parsing worker, API and viewer
assets from the same private package.

## Exact evaluation commands

Each private tree archives the source commit above with `git archive`. Baseline
packages are linked individually, excluding the replaced renderer; the EPUB
scope is a private directory whose other package siblings are linked separately.
The selected npm tarball is extracted with `tar --strip-components=1` into a
never-symlinked package directory, and only the private package.json pin changes.
The original repository lockfile remains unmodified. A selected upgrade
would still need a clean lockfile install and verification.

From the appropriate private root, with Node 26.15.0 on PATH:

```sh
export NX_DAEMON=false NX_ISOLATE_PLUGINS=false NX_TUI=false
export NX_WORKSPACE_DATA_DIRECTORY="$PWD/dist/nx"
export NX_CACHE_DIRECTORY="$PWD/dist/nx-cache" TMPDIR="$PWD/dist/tmp"
node node_modules/.bin/nx build omnia-reader --configuration production \
  --skip-nx-cache --outputStyle=static
node node_modules/.bin/nx test reader-epub --skip-nx-cache --outputStyle=static
# Use reader-pdf instead of reader-epub in the PDF-only candidate.
```

The owned loopback previews use ports 4490 (EPUB) and 4491 (PDF), the production
`dist/apps/omnia-reader/browser` output, and a trap that closes only the owned
server PID. Browser commands use `PLAYWRIGHT_BROWSERS_PATH=/tmp/omnia-playwright-166`,
`FIREFOX_E2E=1`, `BASE_URL=http://localhost:$port` and `PLAYWRIGHT_HTML_OPEN=never`.
Start the preview with `node tools/serve-built-app.mjs dist/apps/omnia-reader/browser "$port"`.
The separate offline checks used `BASE_URL=http://127.0.0.1:4494` on port 4494.

```sh
node node_modules/.bin/playwright test \
  --config apps/omnia-reader-e2e/playwright.config.ts \
  --project=chromium --project=firefox --project=webkit \
  --workers=1 --retries=0 --trace=retain-on-failure --reporter=line,json \
  --grep "$renderer_selection" example.spec.ts accessibility.spec.ts
PWA_E2E=1 node node_modules/.bin/playwright test \
  --config apps/omnia-reader-e2e/playwright.config.ts --project=chromium \
  --workers=1 --retries=0 --trace=retain-on-failure --reporter=line,json \
  --grep 'cold-starts stored PDF and EPUB positions while fully offline' offline.spec.ts
```

EPUB selection is
`imports an EPUB, navigates chapters, and blocks publication scripts|EPUB reader shell|preserves fixed-layout EPUB pages, RTL navigation, and safe link policy`.
PDF selection is
`imports, reads, and resumes a PDF|PDF reader shell|opens an encrypted PDF after an accessible password retry`.
Native JSON output names and output directories are separate per candidate and
phase (`dist/renderer-browser{,.json}` and `dist/renderer-offline{,.json}`).
The local wrappers are `/tmp/omnia-renderer92-browsers.sh` (initial matrix)
and `/tmp/omnia-renderer92-finish.sh` (standalone checks).

## Build and artifact evidence

Linux 7.0.0-48-generic x86_64, eight logical CPUs, Node 26.15.0, Playwright
1.66.0. Browser revisions were Chromium headless shell 1259 (160.0.8195.19),
Firefox 1586 (162.0) and WebKit 2405 (27.2). Host load and power were
uncontrolled. All three builds passed the 1 MB error budget and exceeded the
500 kB soft warning at 705.75 kB initial. Compare only these matched private
builds. Their dependency layout differs from the regular checkout.

| Tree      | EPUB lazy chunk | PDF lazy chunk | PDF viewer lazy chunk | Parsing worker bytes |
| --------- | --------------: | -------------: | --------------------: | -------------------: |
| Baseline  |       261.64 kB |      431.44 kB |             169.84 kB |              1262398 |
| EPUB only |       271.08 kB |      431.44 kB |             169.84 kB |              1262398 |
| PDF only  |       261.64 kB |      449.65 kB |             173.27 kB |              1271915 |

The Angular `browser-stats.json` inputs resolve only the selected replacement
from the private package. Each built viewer stylesheet and every image matched
the package bytes (81 images in baseline/EPUB, 83 in PDF). The built worker
matched its corresponding package worker byte-for-byte. Baseline and EPUB use
worker SHA-256 `0613f41490dd6aaceed7a93fbbd38c85e6d6aa60474b6588c6e7709cfbe18cb3`.
The PDF candidate uses
`1e64c8240e54735ec5913b37acd5134747799cb8c6bb3777c70adbc01232d2aa`.
The focused candidate unit suites passed 27 EPUB and 7 PDF tests.

| Tree      | Production ngsw.json SHA-256                                       |
| --------- | ------------------------------------------------------------------ |
| Baseline  | `9ba468364db343645dd25e4c340b6eda13a9a3b34c6be7d743da27158bad60b7` |
| EPUB only | `c03bdb98b5b2dcd2e7a8ca93e881a5acce57c74be39a0f5e7d78d4bc3ed91d5d` |
| PDF only  | `cc4bc283361efce68cd29e4dbb4852c8fc22de50d11cdde8ac2f738320dcba24` |

## Saved positions across the version change

**Both Chromium upgrades passed in 11.8 seconds** with zero retries and no
unexpected page or console errors. This check isolated persistence from PWA
caching. Use the following procedure to reproduce it with the three private
production roots above.

1. For each format start a fresh persistent 1366 × 768 Chromium profile with
   service workers blocked, serving the baseline on `http://127.0.0.1:4493`.
   Confirm the served manifest hash and import the publication generated by
   `createEpubFixture()` or `createPdfFixture()` through the library.
2. Open the first chapter or page. For EPUB, choose Chapter Two in the contents
   panel. For PDF, move Book progress to 100%. Check the visible Chapter Two
   heading or Page 2 of 2 status and rendered canvas. Await the corresponding
   stored progress, return to Library and record `canonicalRecoveryInventory`
   progress and `publicationBinaryEvidence`.
3. Close the browser. Serve the matching candidate on that same origin,
   relaunch the same profile and verify the candidate manifest. Compare the
   full progress array and stored binary hashes with the baseline before
   reopening the book. Reopen, verify the same visible chapter/page, and
   compare binary hashes again.
4. Both recorded progress arrays also matched after reopening. The observed
   EPUB used `chapter-2.xhtml`, CFI `epubcfi(/6/4!/4/2/1:0)` and position 122.
   The PDF used fragment `page=2` and position 2. Fixture SHA-256 values were
   `3611e5779309b4afbc7d2eb1ca72fd034faf40e5e86c3d7d13a94582cadb784a`
   and `fe7749d6680cd9b49b1e67868e82c8e183e75486d00b6becdd598819333fa3fb`
   respectively. EPUB ZIP timestamps may change on regeneration.

The private probe `renderer-upgrade-probe.spec.ts` had SHA-256
`c94ef9fc87affa60f04b799f4a155391d0668f6ab8ebe64b61f33bc6fa2e4a0b`.
Its results are under `baseline/dist/renderer-upgrade/*/renderer-upgrade-result.json`.
These observations cover the two saved positions. They do not establish
migration of every bookmark or annotation.

## Browser matrix and matched controls

Each first matrix used one worker with both candidates running concurrently
on a busy host. Each passed six of nine checks, failed three and skipped none.
Both had zero retries.

- EPUB passed the fixed-layout, RTL and safe-link case in all three engines.
  WebKit passed the entire selection. Chromium and Firefox timed out awaiting
  restored focus on the table-of-contents trigger in the immersive journey.
  Firefox's shell accessibility test timed out awaiting the imported title.
- PDF passed all three selected checks on Chromium and WebKit. Firefox timed
  out awaiting the imported title in the shell test, the temporary 50% zoom
  indicator in the resume journey and the first canvas in the encrypted case.
- A concurrent matched baseline passed the Chromium EPUB journey. Its Firefox
  PDF shell check reached the 90-second deadline during axe analysis after
  import. Its failure site differed from the candidate's import timeout.
  Neither timing result establishes the cause.

The initial shell wrapper stopped after each failed matrix. The offline checks
were subsequently launched as standalone commands. The automated accessibility
scope is the WCAG A/AA reader shell, including focus and dialog checks. EPUB
excludes the untrusted publication iframe from axe analysis.

For matched serial controls, run the browser command from each root using
`BASE_URL=http://127.0.0.1:4494` with that root's preview. Keep the same
one-worker, zero-retry, trace and reporter flags. On baseline then EPUB, select
Chromium and Firefox and use the first two alternatives in the EPUB filter.
On baseline then PDF, select Firefox and the complete PDF filter. The local
wrapper is `/tmp/omnia-renderer92-serial.sh`. Reports and failure traces are
under each tree's `dist/renderer-serial-epub` or `dist/renderer-serial-pdf`,
with native JSON beside those directories.

Baseline and EPUB candidate each passed **2/4** in the serial subset. They
passed both Chromium and Firefox shell accessibility checks, including the
table-of-contents panel and focus return. In the longer EPUB journey, both
reproduced the exact Chromium immersive focus failure at
`example.spec.ts:2353` after Escape closed Keyboard shortcuts. Both Firefox
runs timed out at the imported EPUB title. Preserve #60 for the separate
immersive-mode investigation. Both
Chromium failure traces passed ZIP integrity, with SHA-256 values
`fa267a7e4de916cc44ae7d49c8f648b138f1d17c504e66f11b2fefd372bd787c`
(baseline) and
`490a106fe744c1737fe97a1c3fffed5cb70b9e83178399b13418a8caa7330b4e`
(EPUB first matrix).

The Firefox PDF baseline passed **0/3** in the serial subset. The shell
test reached the 90-second limit with its last recorded assertion checking
password focus in the Protected PDF dialog. Both the resume and encrypted
journeys timed out waiting for their imported library titles.
The PDF candidate passed **1/3**, completing the encrypted password retry.
The shell case reached its 90-second limit returning to Library after the
annotation dashboard (`accessibility.spec.ts:189`). The resume case timed
out at the same library title as the baseline. These runs do not establish a
candidate-specific failure or full Firefox compatibility.

## Offline observations

With profiles on the build filesystem, the EPUB candidate timed out at the
20-second title assertion while importing the unchanged PDF fixture. The PDF
candidate reached the 90-second test deadline while importing the unchanged
EPUB fixture after the PDF scenario. The two traces show the library still
importing. Their ZIP integrity passed and SHA-256 values were
`8c6951db10663c967c0c814f44e8ec6f392404ad74a53d063242fa24475e3478`
(EPUB build) and
`be580bcd5e30d63f15482382ac494d3713716f3b7e4127fcb89d77ab4487d7fd`
(PDF build). Linux reported high system-wide I/O pressure during this run.
These failures alone cannot distinguish infrastructure load from a product
defect.

To control for profile storage, repeat the offline command in each private
tree in sequence with its own preview on port 4495. Put both Playwright's
output (including persistent Chromium profiles) and temporary browser files
on tmpfs. Keep the 90-second test deadline, 20-second title assertion,
fixtures, tracing and retry policy unchanged.

```sh
work=$(mktemp -d /tmp/omnia-renderer92-pwa-profile-XXXXXX)
# From each private root, using the same work directory for the three builds:
variant=$(basename "$PWD")
mkdir -p "$work/$variant/tmp"
export BASE_URL=http://127.0.0.1:4495 TMPDIR="$work/$variant/tmp"
export PLAYWRIGHT_JSON_OUTPUT_NAME="$PWD/dist/renderer-pwa-control.json"
PWA_E2E=1 node node_modules/.bin/playwright test \
  --config apps/omnia-reader-e2e/playwright.config.ts --project=chromium \
  --workers=1 --retries=0 --trace=retain-on-failure --reporter=line,json \
  --output="$work/$variant/results" \
  --grep 'cold-starts stored PDF and EPUB positions while fully offline' offline.spec.ts
```

For each format this test takes the controlled production app offline before
import. It records progress and the canonical library inventory, closes
Chromium, relaunches offline with the same profile, compares the full
inventory, opens the book and checks the restored position and browser errors.

The tmpfs baseline passed in 55.4 seconds. Both candidate runs reported Linux
`EDQUOT` (write error −122) on context close, at `offline.spec.ts:568` in
EPUB and line 589 in PDF. The EPUB trace was truncated. Treat these runs
as inconclusive. To remove the temporary filesystem quota from the comparison,
repeat all three commands with `work=$(mktemp -d "$root/pwa-disk-XXXXXX")`
where `root` is the absolute path to `dist/renderer92-evaluation`, and write
each JSON report to `$PWD/dist/renderer-pwa-disk.json`.

**Both candidates passed the complete Chromium cold offline test** on
disk-backed profiles (EPUB build 40.7 seconds, PDF build 50.3 seconds).
The matched baseline reached the 90-second deadline with the last trace
action opening the PDF from Library. Its trace passed ZIP integrity, SHA-256
`efb490a120209e31cc2470f92f6169a6b4731440a68923628397f216354d9e6e`.
These passes demonstrate same-build offline recovery for both fixtures.
The inconsistent baseline and earlier candidate failures prevent a timing
comparison. An installed PWA moving between builds remains untested.

## Decisions

- **Keep EPUB 0.6.9.** Version 0.7.4 restored the pinned chapter and CFI,
  passed both serial shell checks and passed fixed-layout coverage in three
  engines. The immersive journey remains unresolved on both versions.
  Recheck focus return after #60 and the complete Firefox import and resume
  flow before upgrading.
- **Keep PDF 6.2.108.** Version 6.5.438 restored the saved page and shipped
  matching worker and viewer assets. Chromium and WebKit passed the initial
  selection. Recheck Firefox shell accessibility and the full resume and
  encrypted password journeys together on an unloaded host before upgrading.

For either upgrade, change one pin and its lockfile in isolation, perform a
clean `npm ci`, rebuild, and repeat the matrix and offline checks against that
artifact. Keep manual assistive-technology, native and device acceptance
separate. No hosted, native or device results are inferred here.
