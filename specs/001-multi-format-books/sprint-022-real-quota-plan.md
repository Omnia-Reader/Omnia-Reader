# Sprint 022 real origin quota recovery plan

Refs #71, Sprint 022 T071. Extends the [injected quota scenarios](../015-sync-stability/sprint-022-quota-recovery.md)
for Spec 001 import, exact-edition replacement and local restore.

A reader whose browser rejects a publication write must see a storage
failure, keep the previous inventory and exact healthy bytes, and be able
to retry after space becomes available. No failed publication should leave
a new file in the publication directory.

- [x] Use a disposable Chromium profile and loopback preview. Constrain
      only that origin with CDP. Keep each generated publication below 5 MiB.
- [x] Observe a real IndexedDB transaction abort for the publication write.
      A reported quota override or an injected exception alone is insufficient.
- [x] For each entry point compare canonical inventory and OPFS files,
      reopen a healthy PDF and retry the same input without the override.
- [x] Record browser, build identity, commands and observed limits.

Keep this Chromium-specific check opt-in and retain the independent
cross-browser synchronous failure tests. A browser origin limit does not
exercise an exhausted operating-system volume.

## Regression amendment

On the clean d11b397 production build, a native IndexedDB quota abort
carried an empty message. Import displayed an unfinished failure explanation
and Settings showed no restore alert. In the repository transaction paths
used by import, replacement and restore, give empty quota errors actionable
text while preserving their name, already populated errors and rollback.

- [x] Cover empty and populated quota errors in the write unit test.
- [x] Require visible failure text in all three browser cases.
- [x] Run library tests, affected lint and production build plus live browser
      validation against that build.
