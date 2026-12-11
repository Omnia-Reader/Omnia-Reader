# Implementation plan

Use existing Nx and Playwright targets. Recheck the documented aggregate
recursion with a bounded command and preserve explicit gateway/native gates.
Make CI call the same local gate and expose exact browser prerequisites and
reproduction commands in README. Preserve release and sync convergence gates.

The sprint #10 follow-up consolidates existing commands in
`docs/verification.md` and links it from README. No executable behavior changes;
verify referenced targets, local links, shell syntax, and the documented
three-browser smoke command. Existing unit/build/native evidence remains
artifact-specific rather than being relabeled as a new clean-host run.
