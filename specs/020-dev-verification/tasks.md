# Tasks

- [x] T001 Reproduce aggregate issue and reconcile README and CI.
- [x] T002 Implement and exercise verify:local and verify:smoke.
- [x] T003 Add critical browser projects and CI failure artifacts.
- [x] T004 Validate workflow commands and record exact evidence.

- [x] T005 Consolidate the contributor preflight and commands for sprint #10; verify links, shell syntax, targets, and browser smoke.

## Sprint T082–T083: sync report context and named stages

- [x] Add typed native steps and structured failing-stage context for the complete deterministic two-device provider/format matrix.
- [x] Preserve callback results, original failures, expected journey outcomes, and existing context cleanup.
- [x] Verify six reporter probes and twelve real journeys across Chromium, Firefox, and WebKit. See [commands, artifact identity, and boundaries](sprint-022-sync-reporting.md).

## Sprint T084: browser shard durations

- [x] Record the green hosted baseline and browser-specific file weights.
- [x] Test discovery coverage, whole-file balancing, unknown files, malformed inputs, and duration aggregation.
- [x] Produce native test lists and retain compact timing summaries and built-in JSON reports in CI.
- [x] Verify real discovery gives an exact disjoint cover, then run the changed hosted shards and record observed durations.

Evidence: [Browser file timing and shard allocation](sprint-022-browser-shards.md).

## Sprint T085: default contributor Firefox subset

- [x] Include the existing critical Firefox subset in verify:local when its matching binary is installed.
- [x] Verify missing-binary guidance and installed-browser failure propagation.
- [x] Run the default contributor command with Firefox and record exact counts and boundaries.

Evidence: [Default contributor Firefox verification](sprint-022-default-firefox.md).

## Sprint T086: hosted browser failure reproduction

- [x] Document exact-run/commit and trace retrieval, detached checkout, locked browser setup, isolated production preview, zero-retry replay and failure retention.
- [x] Validate the recipe against a retained real hosted failure and record the local outcome without claiming an intermittent failure fixed.

Evidence: [Hosted failure reproduction recipe](sprint-022-hosted-reproduction.md).

## Sprint T084/T086: failed-attempt trace retention

- [x] Reproduce the green-job/failed-attempt retention gap with an isolated temporary retry fixture and inspect its trace.
- [x] Retain only failed-attempt trace/error-context files regardless of final job status, preserving attempt identity and avoiding empty-artifact warnings.
- [ ] Verify the updated hosted artifact path on the published candidate.
