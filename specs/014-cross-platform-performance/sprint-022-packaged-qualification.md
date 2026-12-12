# Packaged desktop qualification — sprint T090

Refs #90. Linux x64, Node 26.15.0.

**External-driver spike passed. Primary sampling is UNVERIFIED.**
The following command exited 1 before launch with `PROFILE_SET_MISSING`,
`status: "UNVERIFIED"` and `mayMeasure: false`.

```sh
node apps/omnia-reader-e2e/performance/run-packaged-desktop.mjs --smoke
```

The reviewed `profiles-v2.json` is absent. Spec014 T032 still requires
review of all four platform identities. T047 still needs a primary workload
adapter for external WebDriver. Windows and macOS runtime prerequisites
#3/#4 and Android remain deferred. No real profile was created.

## External and native driver identity

The installed Cargo receipt identifies `tauri-driver` 2.0.6. Both it and
the isolated Ubuntu `WebKitWebDriver` 2.52.6 reject `--version`. A complete
v2 profile must pin each driver's version, SHA-256 and length plus the
Linux AppImage kind, digest and length. Unresolved profiles remain
non-measurable. V1 evaluation is unchanged.

- [x] Reject malformed, missing and changed driver identities before launching.
- [x] Copy both regular executables exclusively into the private AppImage
      directory. Check each source path and open descriptor during copying.
      Recheck all staged files before launch and around the smoke session.
- [x] Pass only the staged paths at launch. Require cleanup for success.
- [x] Verify profile, evidence, driver and lifecycle contracts and run the
      isolated supplemental spike.

The existing WebKit version field reflects the reviewed native driver
package version. This does not independently identify every library loaded
by the application.

## Empty library smoke amendment

An initial isolated attempt timed out. A diagnostic retry reached the
packaged Library route but timed out looking for `#library-search` because
a new library has no search field. Both smoke and spike now use the same
external automation adapter. They verify the empty-library heading, click
the Settings link, check the exact route and heading, then click Library
and verify the return to the empty state. A populated library retains the
search action. No benchmark sample or timed action changed.

## Supplemental Linux release spike

The unsigned hosted AppImage for clean commit
`d11b397da33614369e9b0663e22f272374c53704` passed preparation, including
type-2 header and debug marker checks. Its 87,087,608 bytes matched the
self-attested SHA-256
`76d8289b7254d576657c671601fc9ba648b629eb157a2201b636c53a105aa5e7`.
The lockfile digests matched that commit. The older local AppImage for
`8e2789f` was excluded.

**1 passed, 0 skipped, 0 failed** in 23.59 seconds. The driver controlled
one owned copy of that AppImage. The same process survived the empty
library round trip. All three executable identities matched before and
afterward. The session, owned driver group and application closed and
both loopback endpoints became unavailable. The helper removed its
private directory. The test did not require a debug endpoint.

[Tauri's Linux setup](https://tauri.app/develop/tests/webdriver/manual-setup/)
requires WebKitWebDriver. For this run Ubuntu supplied it under the package
name `webkitgtk-webdriver`. Only local extraction was used. Xvfb reported
a warning about the owner of `/tmp/.X11-unix`. No host settings were changed.
The host lacked `/dev/fuse`, so the original AppImage runtime used its
extract-and-run mode. The driver inputs below came from the local Cargo
receipt and Ubuntu packages for this probe only.

```bash
mkdir -p dist/issue90-identity/spike/root
(
  cd dist/issue90-identity/spike
  apt-get download webkitgtk-webdriver=2.52.6-0ubuntu0.26.04.2 xvfb=2:21.1.22-1ubuntu1.3
  dpkg-deb -x webkitgtk-webdriver_*.deb root
  dpkg-deb -x xvfb_*.deb root
)
node --input-type=module <<'JS'
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { preparePackagedDesktopApplication } from './apps/omnia-reader-e2e/performance/packaged-desktop-environment.mjs';
import { preparePackagedDesktopDriver, verifyPackagedExecutable } from './apps/omnia-reader-e2e/performance/packaged-desktop-tool-identity.mjs';
const root = resolve('dist/issue97-unsigned-d11/omnia-reader-linux-x64-unsigned');
const name = 'Omnia Reader_0.1.0_amd64.AppImage';
const provenance = JSON.parse(await readFile(resolve(root, 'dist/native-provenance', name + '.provenance.json')));
const commit = 'd11b397da33614369e9b0663e22f272374c53704';
assert.equal(provenance.source.commit, commit);
for (const [file, field] of [['package-lock.json','packageLockSha256'], ['src-tauri/Cargo.lock','cargoLockSha256']]) {
  const bytes = execFileSync('git', ['show', commit + ':' + file], {maxBuffer: 8 * 1024 * 1024});
  assert.equal('sha256:' + createHash('sha256').update(bytes).digest('hex'), provenance.source[field]);
}
const app = await preparePackagedDesktopApplication({
  sourcePath: resolve(root, 'src-tauri/target/release/bundle/appimage', name),
  destinationRoot: resolve('dist/issue90-identity/tmp'),
  platform: process.platform, architecture: process.arch, provenance,
});
try {
  const driver = await preparePackagedDesktopDriver({
    sourcePath: process.env.HOME + '/.cargo/bin/tauri-driver',
    ownedRoot: app.ownedRoot,
    requirements: {
      'runtime.tauriDriverVersion': '2.0.6',
      'runtime.tauriDriverSizeBytes': 2242552,
      'runtime.tauriDriverSha256': 'sha256:83562a2dd4fdf1be24ea36d7b27121e8122056d364547930d8ca1e095b7fcc69',
    },
  });
  const tools = resolve('dist/issue90-identity/spike/root/usr/bin');
  const native = await preparePackagedDesktopDriver({
    kind: 'nativeDriver',
    sourcePath: resolve(tools, 'WebKitWebDriver'),
    ownedRoot: app.ownedRoot,
    requirements: {
      'runtime.nativeDriverVersion': '2.52.6',
      'runtime.nativeDriverSizeBytes': 1739200,
      'runtime.nativeDriverSha256': 'sha256:0e6fa75933a1328356740e6f13a415c53fd74f93f87a87d56e501fb18639096f',
    },
  });
  const capture = async () => ({
    native: await native.capture(),
    application: await verifyPackagedExecutable(app.applicationPath, provenance.artifact, 'AppImage'),
    driver: await driver.capture(),
  });
  const before = await capture();
  execFileSync(driver.path, ['--help'], {timeout: 5000});
  const path = name => resolve(app.ownedRoot, name);
  for (const name of ['home','tmp','runtime','config','cache','data']) {
    await mkdir(path(name), {mode:0o700});
  }
  execFileSync('timeout', [
    '-k','5s','100s','xvfb-run','-a','-n','182','-e','/dev/stderr',
    'dbus-run-session','--',process.execPath,'--test',
    'apps/omnia-reader-e2e/performance/packaged-desktop-spike.spec.mjs',
  ], {
    stdio:'inherit',
    env:{
      HOME:path('home'), TMPDIR:path('tmp'), XDG_RUNTIME_DIR:path('runtime'),
      XDG_CONFIG_HOME:path('config'), XDG_CACHE_HOME:path('cache'), XDG_DATA_HOME:path('data'),
      PATH:tools+':/usr/bin:/bin', LANG:'C.UTF-8', GDK_BACKEND:'x11', NO_AT_BRIDGE:'1',
      APPIMAGE_EXTRACT_AND_RUN:'1', OMNIA_PACKAGED_DESKTOP_APPLICATION:app.applicationPath,
      OMNIA_TAURI_DRIVER:driver.path, OMNIA_WEBKIT_WEBDRIVER:native.path,
      OMNIA_TAURI_DRIVER_PORT:'42474', OMNIA_WEBKIT_WEBDRIVER_PORT:'42475',
    },
  });
  assert.deepEqual(await capture(), before);
  console.log(before);
} finally {
  await app.cleanup();
}
JS
```

## Contract validation

```bash
mkdir -p dist/issue90-identity/tmp
TMPDIR="$PWD/dist/issue90-identity/tmp" node --test --test-concurrency=1 apps/omnia-reader-e2e/performance/{management-automation,artifact-identity,validate-profile,performance-evidence,primary-management-run,platform-lifecycle,packaged-desktop-environment,packaged-desktop-spike,run-packaged-desktop}.spec.mjs
npx nx lint omnia-reader-e2e --skip-nx-cache --outputStyle=static
```

**58 passed, 1 skipped, 0 failed** (59 total). The live test skipped
without explicit paths and passed separately as recorded above. Earlier
attempts hit a 300 ms child startup deadline under contention and a
temporary-directory filesystem quota. The passing run used the isolated
workspace temporary directory without changing the deadline.

Keep #90 and Spec014 T032/T047 open. The next Linux-specific investigation
is native file selection and backup export under external automation.
The isolated spike provides no primary timing or four-platform approval.
