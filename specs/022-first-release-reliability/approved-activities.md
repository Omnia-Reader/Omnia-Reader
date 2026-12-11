# Omnia Reader next sprint — Top 100 activities

## Sprint goal

Make the first-release experience dependable from import through restart, recovery, and synchronization. The browser refresh passed the nine corpus and sync checks on each of Chromium, Firefox, and WebKit, plus seven Chromium offline checks and the Linux desktop smoke test. The next sprint should turn that baseline into evidence from installable packages, improve recovery where readers get stuck, and make failures easier to reproduce. [Browser refresh verification](../../specs/021-dependency-refresh/plan.md#L200)

**Plan for two weeks and two engineers.** Treat items **1–10** as the sprint commitment, **11–20** as stretch work, and **21–100** as the ranked backlog. One engineer owns native and CI acceptance. The other owns recovery UX, accessibility, and developer tooling. Book platform access on day one. If a host, device, or credential is unavailable, record the missing evidence and pull forward the highest-ranked unblocked item. Keep GitHub and MEGA marked experimental until their applicable release gates pass. [Open sync release gates](../../specs/015-sync-stability/tasks.md#L274)

## 1–10 · Sprint commitment

1. **Close the dependency-refresh branch.** Review the working-tree changes, separate tooling, reader, and test-harness changes into reviewable commits, and identify the candidate by commit SHA.
2. **Run hosted verification on that candidate.** Require the existing `Verify` workflow, all three browser engines, and the Chromium PWA gate. Retain the report for the first failing attempt and track any rerun against the same SHA.
3. **Verify the Windows installer on a clean Windows x64 profile.** Install, open EPUB and PDF from the file manager, verify single-instance forwarding and exact resume, and record the installer identity and results.
4. **Verify the macOS bundle on Apple Silicon.** Install on a clean profile, exercise Finder open-with and deep links, verify exact resume after relaunch, and record signing or Gatekeeper limitations separately from runtime results.
5. **Verify Android ARM64 on a device.** Install the candidate APK, import EPUB and PDF via the document picker and share sheet, exercise Back, then force-stop and reopen offline to verify exact resume. Record device, OS, WebView, ABI, and APK identity.
6. **Run the Linux journey from the Debian package.** Use a clean desktop profile and verify file association, EPUB forwarding, PDF navigation, deep links, and hard-restart resume. Fix package startup or desktop registration if the package fails.
7. **Make unavailable books recoverable from the library card.** Show the reason, preserve existing progress and annotations, and expose the existing exact-file replacement action plus synchronized download when available. Verify focus return and clear wrong-edition feedback.
8. **Make sync interruption and recovery actionable.** On the toolbar and Sync settings, identify the active destination, show what remains queued, and present the appropriate retry or reconnect action for offline, cancelled, and expired-session states.
9. **Run and act on a manual accessibility pass.** Cover import, library recovery, reader panels, and sync recovery using keyboard, one desktop screen reader, and TalkBack when the Android device is available. Fix any verified blocker that prevents completing those journeys.
10. **Give contributors one starting point for verification.** Document the shortest commands for local-only development, full-stack development, browser checks, PWA checks, and native smoke. Include a clean-checkout preflight for Node, browser binaries, and the production build.

## 11–20 · Stretch work

11. Add the existing deterministic container smoke to hosted `Verify` with image digests, readiness results, and shutdown evidence.
12. Run the existing convergence suite three consecutive times per browser on the release candidate with one worker, zero retries, and retained failure traces.
13. Add a packaged Linux sync journey against an isolated simulated gateway. Verify exact bytes, annotations, and progress on a replacement profile.
14. Make an Android emulator smoke job reproducible with pinned SDK inputs, a recorded WebView version, and install-and-launch evidence. Track physical-device results separately.
15. Qualify disposable HTTPS staging for GitHub synchronization with scoped test repositories, protected credentials, and fixture data.
16. Run live GitHub two-device and replacement-device journeys in staging. Collect import, queued progress, and permission-recovery evidence.
17. Run the Redis-backed gateway lifecycle gate for restart, expiry, provider isolation, and lost Redis connectivity.
18. Add a restore rehearsal using a real exported archive in a clean browser profile. Confirm exact editions, associations, progress, annotations, and preferences.
19. Investigate the initial bundle warning with production chunk attribution. Apply one measured reduction and rerun reader startup checks. [Recorded bundle baseline](../../specs/021-dependency-refresh/plan.md#L70)
20. Review available stable dependency updates in compatibility groups. Start with lint and test tooling, and evaluate renderer upgrades in separate changes with their own acceptance gates.

## 21–40 · Library, import, and recovery

21. Make mixed import results actionable per file with status, reason, and retry where applicable.
22. Separate already-owned editions, repaired copies, and failed imports in the import summary.
23. Offer cancellation for a multi-file import while keeping books already committed.
24. Preserve the active search, filters, and focused card when returning from the reader.
25. Make the zero-results view explain which search or filter is active and offer a clear reset action.
26. Benchmark search and filter responsiveness against the existing full-cardinality dataset.
27. Keep library search responsive while cover previews load.
28. Improve narrow-screen library cards for long titles, enlarged text, and multiple formats.
29. Surface the preferred reading format where the user chooses which version to open.
30. Explain the effect of format association on preferred format, progress, and edition-specific annotations before confirmation.
31. Make it clear which local format will be removed and whether another format will remain.
32. Clarify the consequences of device-only removal and remote deletion at their respective confirmation steps.
33. Distinguish missing bytes, permission failure, and integrity quarantine in recovery guidance.
34. Make recovery diagnostics available from a failed card with a preview of included data.
35. Offer an explicit metadata refresh for a book whose metadata extraction failed.
36. Normalize fallback titles derived from filenames while preserving the original filename for export and diagnostics.
37. Add multilingual title and author search fixtures covering diacritics and mixed scripts.
38. Verify file-picker cancellation from import, replacement, and restore returns focus and leaves the library intact.
39. Add keyboard regression coverage for opening, exporting, and recovering a specific format from a multi-format card.
40. Test re-import, duplicate repair, and exact-byte recovery after a browser restart with storage constrained.

## 41–60 · Reader usability and accessibility

41. Make the current location and the next available navigation action clear after a book opens.
42. Distinguish active loading, password-required, unavailable, and rendering-failed states in the reader.
43. Give slow EPUB or PDF opens a clear way back to the library while underlying work is cancelled.
44. Keep focus predictable when a chapter transition and a panel action overlap.
45. Standardize Escape and Back behavior across TOC, bookmarks, search, settings, and annotation panels.
46. Verify search navigation keeps the active result visible and announces result position.
47. Preserve a same-book search query when toggling the search panel.
48. Add distinct search feedback for indexing, no matches, and a failed search.
49. Verify progress dragging, keyboard adjustment, and cancellation in LTR and RTL books.
50. Improve progress announcements so screen readers receive meaningful location changes during rapid navigation.
51. Make EPUB fixed-layout settings explain which appearance controls are available for the open book.
52. Verify representative legacy EPUB locators and annotations reopen after moving chapters into sandboxed inline frames.
53. Expand the EPUB corpus with XML namespaces, SVG, embedded fonts, and fixed-layout spreads.
54. Add regression coverage for blank or stale PDF pages after zoom, rotate, resize, and reopen.
55. Verify password prompt retry, cancellation, focus return, and reopening an encrypted PDF.
56. Keep the saved quote and note inspectable when an annotation’s rendered anchor can no longer be resolved.
57. Improve annotation editing feedback for saving, saved, and retryable failure.
58. Verify annotation export filename, UTF-8 content, and selected scope on all three engines.
59. Test keyboard and touch access to reader controls at high zoom, large text, and narrow landscape widths.
60. Test immersive mode entry and exit, visible focus, and shortcut hints with a keyboard and mobile assistive technology.

## 61–80 · Sync, offline storage, and data integrity

61. Test provider switching with queued changes and verify that destination-specific status and history stay scoped.
62. Show the next retry time during provider backoff and refresh it when connectivity changes.
63. Verify cancellation of both upload and download retains the correct retryable work.
64. Test abrupt termination at transfer, manifest publication, and acknowledgement boundaries with simulated providers.
65. Add long-offline, two-device tests for conflicting bookmarks, annotation edits, and tombstones.
66. Verify Android session-only behavior after restart and make the required reconnect step clear.
67. Test expired or revoked desktop sessions against the packaged credential-store path.
68. Verify stale repository and folder selection recovery following a permission change.
69. Run live MEGA acceptance with private fixtures for sign-in, folder selection, transfer, and interruption recovery.
70. Qualify the live GitHub rate-limit path in staging and verify the UI, persisted backoff, and reconnect behavior.
71. Test storage-quota exhaustion during import, replacement, and restore, including cleanup and continued access to healthy books.
72. Add explicit browser IndexedDB fallback coverage when OPFS is unavailable.
73. Verify lazy binary migration resumes safely after interruption.
74. Show a clear backup preflight summary of included books, skipped entries, and any detected conflicts.
75. Exercise archive restore cancellation and stale-preview confirmation against concurrent local changes.
76. Profile large archive export and restore on a constrained Android device and a desktop host.
77. Verify a PWA update while a reader has unsaved or queued progress, including exact resume after reload.
78. Run an offline cold start after a service-worker update and confirm existing library access and settings.
79. Practice staging backup restoration and rollback with synthetic provider state and recorded recovery steps.
80. Verify clean-profile recovery from a remote library with device exclusions, unavailable publications, and reconciled formats.

## 81–100 · Developer experience, performance, and release engineering

81. Remove remaining duplicated storage schema version pins from browser fixtures where the application owns database initialization.
82. Make test reports identify the browser, provider, publication format, device, and stage that failed.
83. Add named sync test steps for connect, transfer, converge, tombstone, and replacement to make failures easier to locate.
84. Record CI shard durations and rebalance heavy browser files from actual timings.
85. Make the critical Firefox subset part of the default contributor verification where its browser binary is available.
86. Add a repeatable local recipe for reproducing a failed hosted browser case from its trace and exact commit.
87. Record production initial bundle, engine chunks, and worker sizes in CI for change-by-change comparison.
88. Benchmark cold open, warm reopen, and repeated format switching on the reference EPUB and PDF corpus.
89. Profile repeated open-and-close cycles for retained frames, canvases, workers, and object URLs.
90. Qualify the packaged desktop performance driver against an exact installer identity before collecting release metrics.
91. Qualify the Android performance driver against exact APK, instrumentation, and WebView identities.
92. Evaluate EPUB and PDF renderer updates independently against saved locators, accessibility, and offline behavior.
93. Evaluate archive-library updates against old backups, malformed inputs, cancellation, and memory use.
94. Evaluate ESLint, Vitest, jsdom, and SWC upgrades separately against Nx, Angular, and the existing test discovery.
95. Recheck Tauri and WebDriver stable compatibility together. Upgrade the tuple only when the Linux lifecycle gate can run on stable components.
96. Review pinned MEGA SDK and bridge dependencies separately and rebuild the SDK-linked bridge and container smoke.
97. Generate and review native and bridge SBOMs and scan the exact packaged artifacts before signing.
98. Rehearse signed artifact promotion and rollback in the protected staging workflow using immutable digests.
99. Reconcile open Spec Kit tasks with exact-commit evidence and close only the tasks whose recorded gates passed.
100.  Run the full promotion evidence workflow when every required platform and provider gate is available. Promote GitHub support only after its evidence is accepted and verified again on the distributable commit.

## Sprint acceptance

- **Readers** can import an EPUB and PDF, navigate to a noninitial location, restart offline, and resume exactly on every platform marked verified. Unavailable-copy and interrupted-sync journeys surface a usable recovery action.
- **Contributors** can follow the verification entry point from a clean checkout, find the relevant failure artifact, and distinguish build, install, runtime, browser, and live-provider evidence for the same candidate.
- **Release owners** have a pass, fail, or unavailable result for each committed gate. Keep the existing browser deadlines and assertions, record accessibility findings, and route meaningful behavior changes through Spec Kit.
