# Browser fixture schema ownership

Refs #81.

Audit every browser/native browser fixture IndexedDB open. Application-owned
library databases must be opened at their existing version and must already
exist before performance seeding. Preserve intentional historical databases
created by schema-specific tests and the performance harness's ability to
initialize an absent fixture-owned sync journal. Open an existing journal at
its existing version rather than requiring version 1. Add a regression using a newer initialized library
schema and proving that an absent application library is not silently created.

- [x] Verify the initialized-schema and missing-initialization cases in Chromium.
- [x] Audit remaining version arguments and document their owners.
- [x] Run E2E lint and retain exact commands and observed results.

No application schema, migration, dependency, or runtime behavior changes.

## Observed evidence

Application-owned library version pins were already removed by `964ab54`.
The remaining duplicated pin was `SYNC_VERSION = 1` in the management seeder,
which also forced version 1 for reads and summaries. A preinitialized version-2
journal reproduced `VersionError: The requested version (1) is less than the
existing version (2)` before the fix.

The seeder, writer, and summary now open existing databases without a version
argument. The application library must still exist: its upgrade event is
aborted, and the regression verifies no application library was created.
The harness still creates its own absent journal stores through its existing
upgrade handler; the browser selects the initial version. Historical schema
fixtures explicitly create their own versions and remain intentional.

A repository audit of browser/native browser fixtures found no remaining
application-library version pins. Explicit version arguments remain only in
the test-owned historical/synthetic schema initializer. The new version-12
library/version-2 journal fixture verifies successful seeding and unchanged
versions, including 1,000 logical books, 2,000 exact editions, and 500 journal
changes. A separate case verifies an existing version-12 library beside an
absent journal; seeding creates only the fixture journal and preserves the
library version.

Linux x86_64, Node 26.15.0, locked Playwright 1.66 Chromium. All five management
dataset tests passed and E2E lint passed cleanly. Source base `07f5250`.
The tests use isolated blank fixture pages and synthetic schemas, not an
application migration to version 12 or a sync journal migration to version 2.
No production build is required because only fixture code and evidence change.

```bash
node --test apps/omnia-reader-e2e/performance/management-dataset.spec.mjs
npx nx lint omnia-reader-e2e --outputStyle=static
rg -n 'indexedDB.open|SCHEMA_VERSION|DATABASE_VERSION|LIBRARY_VERSION|SYNC_VERSION' apps/omnia-reader-e2e --glob '*.ts' --glob '*.mjs'
git diff --check
```

Review found no remaining actionable defects in this fixture-only change.
No application schema, migration, credentials, dependency, or bundle changes.
