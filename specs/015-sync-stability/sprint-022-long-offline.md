# Long offline reading-state conflicts

Refs #65.

Eight service scenarios model two devices editing the same saved annotation
or bookmark a month after the original record. The conflicting updates are
one hour apart. Each scenario reconnects the devices in both possible orders,
then repeats the synchronization passes. The later edit or deletion tombstone
wins on both devices, both journals empty, and a single matching remote
document remains. The stale edit cannot resurrect a newer deletion.

All 261 sync-core tests passed. These cases use deterministic timestamps and
in-memory repository and provider stand-ins. They verify merge behavior
across a simulated month-long offline interval. Browser profile restart and
live two-device provider acceptance remain separate gates.

Linux x86_64, Node 26.15.0.

```bash
npx nx test sync-core --outputStyle=static
```
