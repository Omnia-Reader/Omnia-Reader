# Composite replacement-device recovery

Refs #80.

Plan: import an EPUB and three PDFs normally and publish all bytes through
both deterministic provider gateways. Seed a canonical paired EPUB/PDF grouping
and a valid competing membership record in the remote fixture, then resolve it
with the normal Keep current grouping dialog. Remove another PDF normally and
observe its device exclusion and remote tombstone. After publication, remove
one retained PDF's remote object in the fixture, preserving canonical metadata.
Close the original page. Recover in a clean browser context with no copied
storage. Assert paired membership, resolved grouping, exact healthy bytes,
missing-publication metadata/recovery controls, absence of the removed edition,
and independent reading access. Repeat synchronization and reload to rule out
resurrection and repeated conflict prompts. Repair the unavailable edition
through its file picker, synchronize, and verify exact repaired bytes and
re-created remote object.

- [x] Verify both deterministic providers in Chromium, Firefox, and WebKit.
- [x] Record artifact identity, exact commands, and verified boundaries.

No live-provider, protected-session, native, or mobile acceptance is claimed.

The first fixture attempt removed a local source before publication; the
existing error correctly blocked that upload. The fixture must instead remove
an already published remote object. A focused service regression distinguishes
that case from new missing-source imports. Add a validated metadata-only
repository write without a binary or journal entry, preserve existing healthy
records, and let the sync worker tolerate only already-published missing
objects. Keep remote validation and all new-upload integrity guards intact.

The composite browser setup exposed a second gap before replacement: a normal
Keep current grouping resolution did not persist remotely when the conflict's
clock sorted after the local resolution ID. Record the observed conflicting
change IDs as causal parents, following the existing preference-resolution
pattern. Assert the queued resolution contains those parents; retain the
end-to-end assertion that the remote reconciliation becomes resolved.

The expanded fixture also exposed reconciliation rewriting every book's
updatedAt and putting the entire library in a change bounded to two resulting
books. With three books, the outbox validator quarantined that change while its
invalid journal copy remained queued. Limit reconciliation mutation records to
changed groupings and skip unaffected books when removing affected variants.
The focused repository regression includes an unrelated third book and asserts
that both its record and the bounded mutation remain valid.

## Validation environment and commands

Linux x86_64, Node 26.15.0, locked Playwright 1.66 browsers. Immutable production
artifact `dist/apps/omnia-composite-replacement-final3/browser`, ngsw.json SHA-256
`63b65b8efd276ce9255e1d076a5aac6dfd1908159baf91a598d20abf2909d408`.
The build passes with the existing initial-bundle warning at 633.25 kB.

The missing-remote service regression initially failed with Local publication
source is unavailable. The new-local-missing-source regression preserves that
error before publication and acknowledgement. Repository regressions initially
failed on missing conflict parents, then on unrelated books leaking into the
bounded mutation. All 263 sync-core, 85 library data-access, and 224 app unit
tests now pass. Lint passes with the existing two sync test warnings and one
app test warning; E2E lint is clean.

The route fixture now accepts multiple pre-registered exact publications for
Playwright WebKit's documented missing fetch(Blob) request body. It selects by
both declared length and SHA-256, preserves actual intercepted bytes whenever
present, and rejects unknown fixtures and tampered nonempty bodies. Four
HTTP/HTTPS/route fixture tests pass. Chromium and Firefox inspect actual upload
bytes. WebKit's simulated upload response uses only matching registered fixture
bytes; this is not WebKit upload-wire acceptance. Downloaded and locally
repaired publication bytes are independently hashed by the browser inventory.

```bash
npx nx run-many -t test,lint -p sync-core,library-data-access,omnia-reader,omnia-reader-e2e --parallel=2 --outputStyle=static
npx nx build omnia-reader --configuration production --outputPath=dist/apps/omnia-composite-replacement-final3 --skip-nx-cache --outputStyle=static
node --test apps/omnia-reader-e2e/src/native/simulated-http-gateway.spec.mjs
node tools/serve-built-app.mjs dist/apps/omnia-composite-replacement-final3/browser 4471
for browser in chromium firefox webkit; do
  BASE_URL=http://localhost:4471 FIREFOX_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$browser" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line --output="dist/composite-replacement-final3-$browser" sync-composite-replacement.spec.ts
done
git diff --check
```

Earlier browser setup attempts exposed asynchronous removal assertions and the
single-publication WebKit fixture limit. The final fixture owns its canonical
remote grouping and conflict; UI resolution and all recovery operations are
real application operations. No original-profile storage is copied into the
replacement profile. Fixture bytes and simulated provider state are not live
provider or protected-session acceptance.

The final immutable artifact passed all six browser cases with zero retries:
two each in Chromium (25.9 s), Firefox (37.4 s), and WebKit (1.4 min).
The final fixture selects a provider only on initial connection, closes the
original context completely, and foregrounds the replacement page, matching
the established convergence harness. Earlier selection-panel refresh and
background-context timing failures are not counted as passed runs.

Review: the metadata-only path accepts validated records, preserves existing
healthy records transactionally, and does not create binary bytes or new journal
work. Only editions already referenced by a parsed remote canonical state can
use this recovery path. New local editions still fail without bytes, leaving
publication and acknowledgement pending. Existing digest/size validation and
provider credential boundaries are unchanged. Reconciliation preserves unrelated
records and its change references the observed competing parents. No schema or
dependency change is required. Native, live-provider, protected-session, and
mobile acceptance remain separate gates.
