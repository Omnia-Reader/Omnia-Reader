# Reader resource lifecycle profiles

Refs #89. This opt-in Chromium diagnostic opens and closes each reference
publication twelve times: two warmups and ten observed cycles. It checks visible
content and exact stored publication bytes, and saves raw snapshots while open,
immediately after returning to Library, and after a fixed two-second interval.
The second warmup's delayed close is the comparison baseline.

Use the locked Node/dependency/browser versions from the verification guide.
Start an owned production preview, without rebuilding its served directory:

```sh
npx nx build omnia-reader --configuration production --outputPath=dist/apps/reader-resource-candidate
node tools/serve-built-app.mjs dist/apps/reader-resource-candidate/browser 4484 &
resource_preview_pid=$!
trap 'kill "$resource_preview_pid" 2>/dev/null || true' EXIT
BASE_URL=http://localhost:4484 READER_RESOURCE_PROFILE=1 \
  READER_RESOURCE_ARTIFACT_ROOT=dist/apps/reader-resource-candidate/browser \
  npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts \
  --project=chromium --workers=1 --retries=0 --trace=retain-on-failure \
  reader-resource-profile.spec.ts
```

Alternatively, `npx nx run omnia-reader-e2e:reader-resource-profile` builds the
default production output and uses the configured local preview. Ensure a
pre-existing server at its port serves that exact artifact. The probe verifies
the served service-worker manifest against the selected local artifact.

Each test attaches `resource-profile.json`, including partial observations on
failure. Retain the report, exact command, source commit and dirty state,
production-build provenance and manifest SHA, runtime and fixture identities.
Clean committed source is required for a clean-candidate evidence claim. Reports
always state `primaryPerformanceAcceptance: false`; frozen primary profiles and
thresholds are unchanged.

Read attached frame/canvas counts alongside Chromium DOM counters, which can
include detached documents. Worker URLs identify dedicated page workers;
service workers are blocked. The URL wrapper records top-document create/revoke
balances and MIME/size metadata without retaining Blob objects or reader nodes.
It does not observe URL creation inside destroyed frames or workers. Library
cover images may remain intentionally allocated; compare with the warmed
baseline instead of requiring zero URLs. Post-GC JS heap excludes native and GPU
allocations. The observation interval, forced GC and instrumentation affect this
run; neither stable counters nor ten cycles prove universal absence of leaks.
Native, other-browser, Android and physical-device profiling remain separate.
