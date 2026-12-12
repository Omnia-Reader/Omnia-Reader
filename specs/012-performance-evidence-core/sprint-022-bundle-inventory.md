# Production build-size inventory

Refs #87.

The production configuration enables Angular's `statsJson`; with the locked
22.3.1 builder this emits `browser-stats.json` outside the shipped `browser/`
directory. A dependency-free Node collector verifies emitted byte counts and
hashes, derives initial JS/CSS from the generated index and static imports,
and records EPUB/PDF engine entries plus nested runtime chunks. Traversal stops
following dynamic imports when it reaches already-initial code, preventing the
main router from widening an engine's inventory to unrelated features. Shared
chunks are explicit, and additional engine totals exclude initial dependencies.
Workers and embedded component CSS metadata are reported separately.

CI tests the collector, records exact-commit JSON/Markdown plus raw metadata,
adds the Markdown inventory to its job summary, and retains per-attempt
artifacts for 30 days. Existing production budgets and all runtime profile
qualification rules remain unchanged. The contributor guide links
[collection and comparison instructions](../../docs/build-size-reports.md).

## Local verification

Candidate: the commit carrying `Refs #87` after `2e3e6f7`. Linux x86_64,
Node 26.15.0, Angular application builder 22.3.1, locked dependencies. The
application source is unchanged from `20726cd` / `07f5250`.

```bash
node --test tools/ci/bundle-report.spec.mjs
npx nx build omnia-reader --configuration production \
  --outputPath=dist/apps/omnia-bundle-report-final --skip-nx-cache --outputStyle=static
node tools/ci/bundle-report.mjs dist/apps/omnia-bundle-report-final/browser \
  dist/apps/omnia-bundle-report-final/browser-stats.json \
  2e3e6f789e9febbaf4829c73df01296f963fa390 package-lock.json dist/bundle-report-final
npx nx lint omnia-reader --skip-nx-cache --outputStyle=static
```

The local observational report records base commit `2e3e6f7` with
`sourceDirty: true`, because the collector/configuration was still in the working
tree. The application assets remain unchanged from `20726cd`. The CLI verifies
the supplied commit against actual HEAD; CI adds `--require-clean` and stamps
its actual checked-out candidate through `GITHUB_SHA`.

- Six Node tests passed: initial/static and nested lazy engine closures, shared
  chunks and cycles, exclusion of font URL assets, worker inventory, Angular's
  embedded CSS records, required/missing outputs, byte mismatches, exact source
  identity/cleanliness, external code imports, and path/symlink confinement.
- The first test run failed before collector implementation. A further focused
  embedded-CSS test failed before support was added for real Angular metadata
  that does not represent a standalone emitted CSS file; all six then passed.
- Real CLI negative preflights rejected both a dirty source tree with
  `--require-clean` and a supplied commit that did not match actual HEAD. Logs:
  `/tmp/omnia-bundle-dirty-preflight.log` and `/tmp/omnia-bundle-head-preflight.log`.
- Production build passed without cache. The existing initial warning remains:
  633.25 kB against the configured 500 kB warning threshold; the 1 MB error
  budget passed. No budget or threshold changed.
- App lint passed with its existing one non-null-assertion warning and zero
  errors. Node syntax, workflow parsing, Prettier, documentation links and
  `git diff --check` passed.

| Category                   | Raw bytes |
| -------------------------- | --------: |
| Initial JS/CSS             |    633248 |
| EPUB additional JS/CSS     |    308223 |
| PDF additional JS/CSS      |    622266 |
| PDF worker                 |   1262398 |
| Publication hashing worker |     18688 |
| Angular service worker     |     84643 |
| Safety worker              |       785 |
| Basic worker               |       785 |

Initial exactly matches the compiler's 633.25 kB rounded total. All 32 reported
emitted artifacts have the same SHA-256 as the previous immutable `07f5250`
build, and the complete service-worker asset hash table is identical. This
proves enabling metadata did not change shipped asset bytes; no additional UI
journey was needed for this output-only configuration/tooling change.

Local identities:

- Production root: `dist/apps/omnia-bundle-report-final/browser`.
- Manifest SHA-256: `68427afcb77937f18e5de95623c9e769582f96d846a22fcdba89733b68fedeb1`.
- Builder metadata SHA-256: `81da7e449d8724e42ae89a35f97c686322698ff621168de93e89fe1179949fb4`.
- Observational report SHA-256: `59d0f92765ac78ae1fb585670a9f1479fb97bb09aa5fdd1e5d544d7c9e3ae98d`.
- Logs: `/tmp/omnia-bundle-report-final-build.log`,
  `/tmp/omnia-bundle-report-final-tests.log`, `/tmp/omnia-bundle-report-lint.log`.

## Pending hosted acceptance

The exact committed candidate must pass Verify and produce its size artifact
before #87 closes. These reports support change-by-change build comparison;
they do not establish renderer speed, resource usage, any runtime performance
profile, or native/provider/device acceptance.
