# Repaired import verification

Issue [#22](https://github.com/Omnia-Reader/Omnia-Reader/issues/22). On baseline
`7fc6e1b9275d56038cfb0d8c041e7acc959440f6`, the new Chromium test imported an edition,
cleared its binary reference, and reimported the same bytes. The first file row
said “Already in library” despite restoring the copy.

The repository now reports whether its existing import operation repaired a
copy. The app uses that result after reader validation. The new journey verifies
that a repaired copy, an already-owned copy, and a damaged file appear in
separate rows and that the repaired edition opens from its original library card.

With Node 26.15.0 and the lockfile unchanged, the app (210), sync core (249),
reader domain (48), and data access (81) unit tests passed. Lint and the
production build passed with existing warnings. Chromium, Firefox, and WebKit
passed the three import scenarios each with zero retries. The scenarios cover
the web picker. Native file chooser and physical device acceptance remain
separate gates.

```sh
npx nx run-many -t test lint -p omnia-reader omnia-reader-e2e library-data-access reader-domain sync-core --parallel=2 --skip-nx-cache --outputStyle=static
npx nx build omnia-reader --configuration production --outputPath=dist/apps/omnia-repaired-import --skip-nx-cache --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-repaired-import/browser 4397
```

Run against the production preview with each of `chromium`, `firefox`, and
`webkit` as `BROWSER`.

```sh
BASE_URL=http://localhost:4397 FIREFOX_E2E=1 npx playwright test --config apps/omnia-reader-e2e/playwright.config.ts --project="$BROWSER" --workers=1 --retries=0 --trace=retain-on-failure --reporter=line library-navigation.spec.ts example.spec.ts -g 'shows each mixed import outcome|reports exact-edition duplicate and mixed publication imports|reports repaired copies'
```
