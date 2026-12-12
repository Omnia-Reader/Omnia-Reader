# Tasks

- [x] T001 Test and fix stale reloads, retry and optional cover failure.
- [x] T002 Test and serialize concurrent imports with progress and mixed results.
- [x] T003 Test and fix drawer focus, dismissal and breakpoint handling.
- [x] T004 Make grid and list controls readable and move secondary actions to menus.
- [x] T005 Run affected unit, lint, production, browser and offline gates and record evidence.
- [x] T006 Reproduce and fix missing synchronized recovery when bytes become unavailable after library load (sprint #7).
- [x] T007 Verify local replacement cancellation, wrong-edition feedback, focus return, and preserved reading data in real browsers.
- [x] T008 Reproduce missing per-file import results and recovery in a keyboard-driven mixed batch regression (sprint #21).
- [x] T009 Show ordered results for each file and retry failed rows without replaying successful imports.
- [x] T010 Verify import, retry, focus, and existing library behavior. See [the verification record](mixed-import-verification.md).
- [x] T011 Reproduce a missing copy classified as already owned (sprint #22).
- [x] T012 Report repaired copies separately and verify mixed results and restored readability. See [the verification record](repaired-import-verification.md).
- [x] T013 Reproduce a batch that cannot be stopped while files remain queued (sprint #23).
- [x] T014 Cancel at the next file boundary, keep committed books, and verify recovery and focus. See [the verification record](cancel-import-verification.md).
- [x] T015 Reproduce lost search, filter, and focus on return from the reader (sprint #24).
- [x] T016 Restore the library state, keep focus usable when the result changes, and verify in browsers. See [the verification record](library-return-verification.md).
- [x] T017 Reproduce missing active search and filter details in a zero-results view (sprint #25).
- [x] T018 Explain active constraints and verify the reset action and focus. See [the verification record](zero-results-verification.md).
- [x] T019 Reproduce a long card with multiple formats at narrow width and enlarged text (sprint #28).
- [x] T020 Adjust the card reflow and verify readable labels and focus in both views. See [the verification record](long-card-verification.md).
- [x] T021 Reproduce identical recovery guidance for missing, inaccessible, and quarantined editions (sprint #33).
- [x] T022 Verify distinct guidance, accessible descriptions, and existing recovery behavior. See [the verification record](recovery-guidance-verification.md).
- [x] T023 Reproduce the missing diagnostics action on a failed format (sprint #34).
- [x] T024 Provide a limited preview, matching saved report, and focus return. See [the verification record](recovery-diagnostics-verification.md).
- [x] T025 Reproduce the missing action for a readable edition with fallback metadata (sprint #35).
- [x] T026 Add explicit extraction retry and verify success, failure, and focus. See [the verification record](metadata-refresh-verification.md).
- [x] T027 Reproduce a title with filename separators and verify exact-file export (sprint #36).
- [x] T028 Share fallback title conversion and preserve the original filename. See [the verification record](filename-title-verification.md).
- [x] T029 Add multilingual title and author fixtures with mixed scripts and verify filtered results in browsers (sprint #37). See [the verification record](multilingual-search-verification.md).
- [x] T030 Exercise cancelled import, replacement, and restore file selection (sprint #38).
- [x] T031 Fix import and restore focus return. See [the verification record](picker-cancellation-verification.md).

## Desktop screen reader import completion (#9)

- [x] Reproduce the missing result focus and preserve deliberate navigation.
- [x] Verify keyboard success, mixed results and cancellation across desktop engines and inspect Orca output.
