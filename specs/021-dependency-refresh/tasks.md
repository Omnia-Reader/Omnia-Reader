# Initial bundle follow-up tasks

- [x] T001 Attribute the unchanged production initial bundle and retain statistics.
- [x] T002 Split the public backup entrypoint from the eager repository barrel; update Settings and its tests without changing implementation behavior.
- [x] T003 Run app/data-access tests and lint, production measurement, EPUB/PDF startup, clean-profile backup restore, and PWA offline verification.
- [x] T004 Record the [candidate, measurements, and verification](bundle-verification.md) for #19 in the dev history.

## Sprint independent dependency and artifact reviews

- [x] T092 Evaluate EPUB and PDF updates separately against locators, accessibility and offline behavior. [Saved positions, shell accessibility and offline behavior](sprint-022-renderer-review.md).
- [x] T093 Evaluate archive updates against old backups, malformed inputs, cancellation and observed memory use. [Archive compatibility and memory observations](sprint-022-archive-review.md).
- [x] T094 Evaluate ESLint, Vitest, jsdom and SWC separately against actual workspace gates. [Independent Nx, Angular and test discovery results](sprint-022-tooling-review.md).
- [x] T095 Recheck stable Tauri/WebDriver resolver compatibility; preserve compatible pins if blocked. [Stable Tauri and WebDriver resolution](sprint-022-tauri-webdriver-review.md).
- [x] T096 Review SDK/bridge pins separately and rebuild the linked bridge and container smoke. [Pinned bridge build and hosted smoke](sprint-022-bridge-review.md).
- [ ] T097 Generate/review SBOMs and scan exact native/bridge artifacts before signing; retain unavailable gates.
