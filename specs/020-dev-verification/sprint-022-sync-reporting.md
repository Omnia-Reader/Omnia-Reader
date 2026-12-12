# Synchronization report context

Refs #82 and #83.

- [x] Add failure context with browser/version, project, provider/mode, format, device role, and stage.
- [x] Keep original failures and callback results intact.
- [x] Name connect, transfer, converge, tombstone, and replacement phases in the real multi-device matrix.
- [x] Verify a controlled failure probe in retained reporter artifacts and run the actual matrix.
- [x] Record exact commands, artifact identities, and unavailable boundaries.

The device field identifies an isolated browser profile, not physical-device
acceptance. Deterministic gateways remain simulated providers.

## Implementation and bounded evidence

The complete critical two-device matrix uses native Playwright steps for each
provider/format combination and first, second, and replacement profile. Titles
contain browser, provider, format, device role, and stage. A failing callback
attaches `sync-failure-context` JSON with those fields plus browser version,
project, schema version, and explicit simulated-provider/browser-profile labels.
The original exception is rethrown, and diagnostic attachment failures cannot
replace it. Successful callbacks retain their return value and add no failure
attachment. Context closing remains in the existing finally blocks.

The regression probe initially failed because the structured attachment was
missing. Both probe cases now pass in Chromium, Firefox, and WebKit. Their
retained JSON reporter outputs were decoded and inspected; the records identify
Chromium 160.0.8195.19, Firefox 162.0, and WebKit 27.2, with MEGA / EPUB /
replacement-device / replacement for the controlled failure. The overall probe
tests pass because the thrown failure is expected and its identity is checked.

The structured context also localized real failures during qualification:
Firefox MEGA/EPUB on first-device / prepare when an annotation editor remained
visible, and WebKit MEGA/EPUB on second-device / transfer when a completion
locator matched two status messages. The completed-sync locator now targets
its exact announcement, preserving the original expected result. The original
committed Firefox matrix and original annotation helpers were tested separately
against the same application artifact and passed all four cases. Annotation
helpers remain unchanged; the comparison does not establish that intermittent
reader-state timing is fixed. Original failure JSON files were retained locally.

Linux x86_64, Node 26.15.0, locked Playwright 1.66 browsers. Immutable production
artifact `dist/apps/omnia-composite-replacement-final3/browser`, ngsw.json SHA-256
`63b65b8efd276ce9255e1d076a5aac6dfd1908159baf91a598d20abf2909d408`.
Application source is `07f5250`; source base for this test-only change is
`170f6bc`. No production code, schema, bundle, or dependency changes.

```bash
npx nx lint omnia-reader-e2e --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-composite-replacement-final3/browser 4473
for browser in chromium firefox webkit; do
  BASE_URL=http://localhost:4473 FIREFOX_E2E=1 PLAYWRIGHT_JSON_OUTPUT_NAME="$PWD/dist/sync-reporting-probe-$browser.json" npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$browser" --workers=1 --retries=0 --reporter=line,json --output="$PWD/dist/sync-reporting-probe-$browser" sync-test-step.spec.ts
done
node tools/serve-built-app.mjs dist/apps/omnia-composite-replacement-final3/browser 4474
for browser in chromium firefox webkit; do
  BASE_URL=http://localhost:4474 FIREFOX_E2E=1 REMOTE_SYNC_E2E=1 PLAYWRIGHT_JSON_OUTPUT_NAME="$PWD/dist/sync-reporting-matrix-$browser.json" npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$browser" --workers=1 --retries=0 --reporter=line,json --output="$PWD/dist/sync-reporting-matrix-$browser" sync-convergence.spec.ts -g 'synchronizes an exact'
done
git diff --check
```

The inspected artifacts are JSON reporter outputs. Native Playwright step and
attachment APIs also supply the HTML/trace reporters; their UI was not manually
inspected. These diagnostics cover the deterministic critical multi-device
matrix. Live-provider, protected-session, native, and physical-device gates
remain separate and are not qualified by these simulated browser journeys.

The final focused implementation passed all twelve real convergence cases
without retries: four each in Chromium (42.2 s), Firefox (1.8 min), and WebKit
(2.1 min). Together with the six reporting probes, eighteen browser cases pass.
The final JSON artifacts were checked for one successful result per case,
retry zero, the correct browser/provider/format fields in each named step,
all five required stages, and all three device roles. E2E lint and diff checks
passed. This is one final qualification run, not the three consecutive
release-candidate runs required for provider support promotion.

Review confirms that the wrapper preserves returned values and original
errors, uses bounded scenario metadata without session/request/publication
content, and leaves original finally cleanup and annotation helpers intact.
No existing journey assertions were removed. The completion filter still
requires the expected completed-sync announcement and fails if it is absent
or ambiguous. The temporary uninstrumented comparison files were removed.
