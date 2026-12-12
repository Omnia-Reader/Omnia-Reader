# Backup restore preflight verification

Refs #74 and #75.

The initial service regression failed because restore preparation was
unavailable. The implementation separates validation and preview from
confirmation, keeps the validated archive private to the restore operation,
and checks the local logical revision again before applying it. Existing
direct service imports use the same path.

The preview shows included publications, new and existing counts, older
resume positions that will be skipped, and membership conflicts.
Confirmation is disabled for conflicts. Keyboard focus moves to the
preview, and cancellation returns focus to Restore backup without writes.

The concurrent-tab case prepares an archive, imports another publication
in a second tab, rejects the stale confirmation, and compares canonical
state before and after the rejection. A fresh preview can restore the
archive while preserving both membership and exact publication identities.
Cancellation here is before restore commit.

All 84 library data-access tests and 224 app unit tests passed. App,
library, and E2E lint passed with one existing app warning. Production
build passed with the initial bundle warning at 632.38 kB.

Linux x86_64, Node 26.15.0, locked Playwright 1.66 browsers. Native bundle
and manual assistive technology acceptance remain separate gates.
Production preview ngsw.json SHA-256
6a57f61fc5b7ad8c7d267a0fdda8bbdb194d838b838f11f9714f3add93fc62dc.

The expanded restore rehearsal first exposed a duplicate text locator
matching both the visible page status and the screen-reader announcement.
The assertion now checks the visible page-status element directly.
An earlier conflict run expected the previous error wording. The UI now
reuses the existing conflict error handler.

Commands run with the preview on port 4466:

```bash
npx nx run-many -t test,lint -p library-data-access,omnia-reader,omnia-reader-e2e --parallel=2 --outputStyle=static
npx nx build omnia-reader --configuration production --outputPath=dist/apps/omnia-backup-preflight-final --skip-nx-cache --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-backup-preflight-final/browser 4466
for browser in chromium firefox webkit; do
  BASE_URL=http://localhost:4466 FIREFOX_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$browser" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line backup-preflight.spec.ts backup-restore-rehearsal.spec.ts example.spec.ts storage.spec.ts -g 'backup|restore|quota'
done
```

Earlier local WebKit invocations collided in a shared trace directory. The final matrix uses a dedicated immutable build and isolated output directories. It also checks focus recovery after invalid archive selection.

The final immutable artifact passed all 30 cases, 10 each in Chromium, Firefox, and WebKit, with zero retries.
