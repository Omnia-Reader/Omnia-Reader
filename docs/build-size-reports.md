# Compare production build sizes

The web Verify job retains `production-bundle-sizes-<commit>-attempt-<attempt>`
for 30 days and writes a Markdown inventory to its job summary. The artifact
contains compact `bundle-sizes.json` / `.md` reports and the application's raw
`browser-stats.json`. JSON identifies the exact checkout commit, lockfile,
build metadata, generated index and every reported emitted output with SHA-256.
The CLI verifies the requested commit against the actual checkout HEAD. Local
reports mark dirty source explicitly as a base-commit observation; CI requires
a clean source tree and fails collection otherwise.

These are raw, uncompressed build bytes. They do not measure transfer encoding,
cache behaviour, open time, memory, or any qualified runtime profile. The
existing Angular initial/component-style budgets still enforce the build;
reporting adds no replacement threshold.

To collect locally after building production output:

```bash
npx nx build omnia-reader --configuration production
node tools/ci/bundle-report.mjs dist/apps/omnia-reader/browser \
  dist/apps/omnia-reader/browser-stats.json "$(git rev-parse HEAD)" \
  package-lock.json dist/bundle-sizes
```

The production configuration enables `statsJson`. Angular 22.3.1 emits
`browser-stats.json` beside the `browser/` directory, outside the shipped app.
Build before serving an output, and use an isolated output directory if another
process is serving the default build.

Compare the same category and unit between reports, and use entry-point/source
identity when hashed chunk filenames change:

- **Initial JS/CSS:** generated index scripts/styles and their static dependency
  closure. Duplicate stylesheet links count once. Lazy imports and font/media
  URL assets are excluded from this total.
- **Additional EPUB/PDF JS/CSS:** each engine entry plus its nested static and
  lazy runtime chunks, excluding already-initial dependencies. The collector
  follows only static imports when it reaches an initial chunk, so an engine's
  dependency on main does not pull in every other routed feature. JSON records
  shared category membership and initial dependencies; category totals can
  overlap and must not be added as disjoint payloads.
- **Workers:** built worker entries/dependencies and copied PDF/service-worker
  artifacts have separate rows. Worker bytes are not silently included in
  engine JS/CSS totals.
- **Embedded component CSS:** Angular metadata can describe styles embedded in
  JavaScript without emitting a standalone CSS file. JSON retains that metadata
  separately; adding it again would double-count the emitted JavaScript.

Collection fails for missing required engines/workers/graph outputs, unsafe or
escaped paths, external code dependencies whose bytes cannot be counted,
incomplete commit identity, or a mismatch between metadata and emitted file
sizes. All emitted rows are hashed; the compact report does not include source
text, publication content or credentials. Raw builder metadata remains the
reference for deeper chunk analysis after a dependency or builder upgrade.

Run `node --test tools/ci/bundle-report.spec.mjs` when changing the collector.
A report alone does not qualify a performance profile or replace browser,
packaged-native, installed-PWA, provider, or device acceptance.
