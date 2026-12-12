# Backup restore preflight

Refs #74 and #75.

Before restoring an archive, show its included publications, the number
new to this device, existing publications to merge, archived resume positions skipped in
favor of newer local state, and detected format membership conflicts.
The reader can confirm a conflict-free restore or cancel without writes.
Confirmation must reject a preview whose local library revision has
changed and request a fresh preview.

Preserve the existing direct service import entry point. Invalid archives
remain rejected during validation. No partially validated archive can be
confirmed.
