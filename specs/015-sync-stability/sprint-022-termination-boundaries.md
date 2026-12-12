# Interrupted synchronization boundaries

Refs #64.

Three simulated termination cases stop the caller immediately after the
provider commits binary transfer, after it commits the manifest, and after
the local journal acknowledges the operation. Each case constructs a fresh
BookSyncService against the retained repository, journal, and remote state.
Recovery finishes without rejection or conflict, leaves no pending journal
entry, and preserves the exact publication and manifest. Each upload and
manifest write occurs once across the interrupted attempt and recovery.

These are service-level failure injections with in-memory durable-state
stand-ins. They model a lost response after a completed operation. They do
not exercise killing an OS process or IndexedDB crash recovery. The existing
interrupted-upload regression covers failure before provider commit.
All 253 sync-core tests passed on Linux x86_64 with Node 26.15.0.

```bash
npx nx test sync-core --outputStyle=static
```
