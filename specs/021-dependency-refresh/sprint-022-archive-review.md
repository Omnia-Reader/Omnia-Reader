# Archive dependency evaluation — sprint T093

Refs #93. This is a dependency evaluation; the shared package manifest and lock
remain unchanged. Browser backups use `@zip.js/zip.js`; JSZip also supplies the
EPUB runtime's transitive ZIP parser, E2E fixtures, management datasets and the
release evidence scanner. Evaluate those boundaries separately.

## Version decision and upstream review

The npm registry on 2026-12-12 reports:

| Package          | Locked | Evaluated candidate | Registry publication     |
| ---------------- | ------ | ------------------- | ------------------------ |
| `@zip.js/zip.js` | 2.8.34 | 2.25.1              | 2026-11-29T02:31:13.982Z |
| `jszip`          | 3.10.1 | 3.10.2              | 2026-09-08T22:31:16.671Z |

Candidates were downloaded into `/tmp/omnia-archive93/packages/`, and each
SHA-512 matched its registry integrity. The exact identities are retained in
[the raw results](sprint-022-archive-stream-results.json).

Zip.js has a substantial change range. Its
[pinned API declarations](https://github.com/gildas-lormeau/zip.js/blob/v2.25.1/index.d.ts)
retain `checkSignature` as a deprecated alias of `checkCrc32`; current backup
CRC checks remain enabled with the existing options. Its
[2.25.1 release](https://github.com/gildas-lormeau/zip.js/releases/tag/v2.25.1)
changes split-writer behavior/types, which this backup service does not use.
The broader release history includes stream cancellation, parser validation
and codec resource changes, so a version number match or unit pass alone does
not justify a browser upgrade. Application entry-count, manifest/total-size,
path and declared-entry guards remain necessary.

JSZip's [3.10.2 changes](https://github.com/Stuk/jszip/blob/v3.10.2/CHANGES.md)
cover cross-realm binary detection, Node Blob handling and declarations. The
backup service tests do not exercise JSZip; its actual scanner/fixture consumers
are checked separately below. A future npm update may also deduplicate the EPUB
runtime's transitive JSZip, requiring renderer/offline regression checks.

**Recommendation:** the candidates are eligible for a separately gated upgrade;
keep the current production lock until the selected production candidate passes
its build, browser backup/worker/CSP, renderer and offline gates. No thresholds,
archive limits or format schemas are relaxed by this evaluation.

## Isolation and source identity

The disposable snapshot came from
`git archive d11b397da33614369e9b0663e22f272374c53704`; only the new
malformed-archive tests were overlaid for the expanded runs. All dependencies
except the two evaluated modules resolve through read-only links to installed
locked packages. The two candidate modules live separately under `/tmp`.
Replacing links in this disposable snapshot does not constitute a locked npm
installation or distributable candidate.

Production backup service SHA-256:
`5368da16225bd2e19bf439dadb6458043cfd4bc70687563063f5081b1e2d7324`.
Expanded backup test SHA-256:
`4123239a7c6b3129036e11187bebf10d031d4e5d287b17c09aefaa15fd9da9b5`.
Shared lock SHA-256:
`355ec552e03a7b0592b499aeca7e5ee3495d4ab4c25e6c47adf0636305d6d67c`.

A wrapper retry initially ran from the shared checkout and created nested links
inside the existing dependency directories instead of replacing their package
roots. That wrapper was stopped and its four exact nested links removed;
original package files and versions were preserved. Its overlapping logs are
excluded. The final wrapper hard-cds to the disposable snapshot, asserts both
links and replaces links with `ln -sfnT`; final receipts use separate names.

## Backup compatibility and malformed archives

Use Node 26.15.0 and the locked Nx/Angular/Vitest tooling. In the disposable
snapshot select the baseline or candidate module links, then run:

```sh
NX_DAEMON=false NX_ISOLATE_PLUGINS=false NX_TUI=false \
  NX_ALLOW_INSECURE_DIRECTORIES=true \
  NX_WORKSPACE_DATA_DIRECTORY="$PWD/dist/nx-archive-evaluation" \
  node node_modules/.bin/nx test library-data-access \
  --include='**/library-backup.service.spec.ts' --skip-nx-cache --outputStyle=static
```

The temporary-directory override is confined to this disposable evaluation:
Nx rejects the sandbox's `/tmp` ancestor ownership by default. It is not a
repository configuration change. The final wrapper and logs are under
`/tmp/omnia-archive93/run-matrix.sh` and `final-*-unit.log`.

The existing tests cover schema 1 bookmark migration, schema 2 progress
migration, schema 3 per-device state and singleton membership, schema 4 logical
membership/preference/cover round-trip, streaming byte compatibility, export
cancellation with destination abort, digest mismatch and newer local state.
These are generated compatibility fixtures, not a claim that every historical
user backup was tested.

Eight additional cases reject non-ZIP input, truncated central directory,
publication payload CRC corruption, undeclared entry, parent traversal,
absolute path, duplicate manifest and oversized manifest declaration. Each
asserts no publication, membership or progress write and no stored bytes. No
production guard or assertion was removed.

The final independent receipts each passed **25 tests**, with no cache:

| Isolated module selection                  | Backup-service result                            |
| ------------------------------------------ | ------------------------------------------------ |
| Locked zip.js 2.8.34 + locked JSZip 3.10.1 | 25 passed                                        |
| zip.js 2.25.1 only                         | 25 passed                                        |
| JSZip 3.10.2 only                          | 25 passed; this suite does not itself call JSZip |
| Both candidates                            | 25 passed                                        |

`nx lint library-data-access --skip-nx-cache --outputStyle=static` also passed
with no lint findings (`/tmp/omnia-archive93/final-lint.log`).

## Actual JSZip consumers

In the same disposable snapshot, select locked JSZip 3.10.1 and then candidate
3.10.2 and run each in a fresh process:

```sh
PLAYWRIGHT_BROWSERS_PATH=/tmp/omnia-playwright-166 node --test \
  tools/release/scan-sync-evidence.spec.mjs \
  apps/omnia-reader-e2e/performance/management-dataset.spec.mjs \
  apps/omnia-reader-e2e/performance/reader-lifecycle-benchmark.spec.mjs
```

Both versions passed **25 tests, zero skipped/failed**. The suites exercise
compressed trace scanning and secret detection, archive traversal rejection,
deterministic management publications, reference ZIP normalization and actual
Chromium fixture-database initialization/preservation. Logs:
`/tmp/omnia-archive93/final-jszip-baseline-consumers.log` and
`/tmp/omnia-archive93/final-jszip-candidate-consumers.log`.

An earlier invocation used the default browser cache and could not launch the
required Chromium binary; it is not counted as passed. The final commands use
the installed matching Playwright browser. Those browser database fixtures do
not exercise the production EPUB reader or browser backup UI. Because other
installed dependencies are symlinked to their original locations, the EPUB
runtime still resolves its original transitive JSZip in this isolated layout;
full npm deduplication and renderer/offline gates remain for a real upgrade.

## Stream allocation observation

Run each command in its own Node process:

```sh
node --expose-gc tools/ci/archive-stream-profile.mjs \
  node_modules/@zip.js/zip.js/index.js
node --expose-gc tools/ci/archive-stream-profile.mjs \
  /tmp/omnia-archive93/packages/zipjs-candidate/index.js
```

The probe preallocates one 64 MiB source Blob, streams a compressed diagnostic
manifest and an uncompressed publication into a destination which discards each
chunk, verifies final closure and the 1 MiB chunk ceiling, then samples post-GC
memory. It records module/script SHA-256, runtime and input identity. Raw
baseline/candidate observations are retained alongside registry identities.

| Observation                                           | zip.js 2.8.34    | zip.js 2.25.1    |
| ----------------------------------------------------- | ---------------- | ---------------- |
| Destination writes                                    | 1,031            | 263              |
| Largest delivered chunk                               | 65,536 bytes     | 262,144 bytes    |
| Observed peak RSS increase over preallocated baseline | 89,743,360 bytes | 76,591,104 bytes |
| Observed peak JS heap increase                        | 4,929,232 bytes  | 1,950,312 bytes  |
| Post-GC JS heap increase                              | 1,353,352 bytes  | 1,117,712 bytes  |

Both destinations closed, discarded every output chunk and passed the existing
1 MiB chunk ceiling. These are individual observations, not an accepted memory
improvement or a browser allocation bound.

This is one Node run per version with no global Web Worker API, so requested
workers use the Node fallback. Observations sample memory at writes and can
miss peaks between them. The source Blob remains live. RSS, JS heap and
external/ArrayBuffer counts are different measures; no universal bounded-memory
or comparative performance claim follows. Browser worker/CSP behavior, native
allocations and Android memory remain unverified here.

The host's resource/power constraints were uncontrolled. Archives above 4 GiB,
Zip64 boundary cases, browser restore peak allocations, physical devices and
packaged operating-system memory were not measured by this 64 MiB probe.
