# Packaged desktop qualification — sprint T090

Refs #90. Rechecked on Linux x64 using Node 26.15.0.

## Observed disposition

**UNVERIFIED. Primary sampling did not start.** This command exited 1 with
`PROFILE_SET_MISSING`, `status: "UNVERIFIED"` and `mayMeasure: false`.

```sh
node apps/omnia-reader-e2e/performance/run-packaged-desktop.mjs --smoke
```

The reviewed `profiles-v2.json` is absent, so the runner stopped before launch.
Spec014 T032 requires the external-driver spike and review of all required
platform identities before freezing v2. T047 still needs the external-WebDriver
primary workload adapter. Windows/macOS runtime prerequisites #3/#4 and Android
remain deferred. No real profile was created.

## External driver identity

The installed Cargo receipt identifies `tauri-driver` 2.0.6. Its `--help`
works but `--version` fails. The packaged runner now uses the reviewed v2
profile to associate an exact driver version with its SHA-256 and byte count.
A complete profile must also pin the Linux AppImage kind, digest and byte count.
Unresolved profiles remain non-measurable. V1 evaluation is unchanged.

The runner copies the regular executable into the private AppImage directory
using exclusive creation. It checks the source path and open descriptor during
the bounded copy and rechecks both staged executables before launch and around
the smoke session. Only the staged driver is launched. The success marker
requires successful cleanup. The native WebKitWebDriver version check remains.

## Supplemental candidate check

The unsigned hosted AppImage for clean commit
`d11b397da33614369e9b0663e22f272374c53704` passed preparation, including
the type-2 header and debug marker checks. Its 87,087,608 bytes matched the
self-attested SHA-256
`76d8289b7254d576657c671601fc9ba648b629eb157a2201b636c53a105aa5e7`.
The attested package-lock and Cargo.lock digests matched the exact source
commit. The older local AppImage for `8e2789f` was excluded.

The command below checked both staged files before and after the copied
driver returned 0 for `--help`. Both captures matched. The driver inputs
came from this host's installation receipt, size and digest for this probe
only. These observations do not establish profile approval or compatibility.
The application was never launched.

```sh
node --input-type=module <<'JS'
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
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
  const capture = async () => ({
    application: await verifyPackagedExecutable(app.applicationPath, provenance.artifact, 'AppImage'),
    driver: await driver.capture(),
  });
  const before = await capture();
  execFileSync(driver.path, ['--help'], {timeout: 5000});
  assert.deepEqual(await capture(), before);
  console.log(before);
} finally {
  await app.cleanup();
}
JS
```

## Executed contract validation

```bash
TMPDIR="$PWD/dist/issue90-identity/tmp" node --test apps/omnia-reader-e2e/performance/{artifact-identity,validate-profile,performance-evidence,primary-management-run,platform-lifecycle,packaged-desktop-environment,packaged-desktop-spike,run-packaged-desktop}.spec.mjs
npx nx lint omnia-reader-e2e --skip-nx-cache --outputStyle=static
```

**51 passed, 1 skipped, 0 failed** (52 total). E2E lint passed. The skipped
test is the live WebDriver spike. The tests cover malformed profiles, changed
bytes, symbolic links, destination collisions, cleanup and v1 compatibility.

## Remaining gate

[Tauri's Linux setup](https://tauri.app/develop/tests/webdriver/manual-setup/)
requires WebKitWebDriver. Neither `command -v WebKitWebDriver` nor
`dpkg-query -W webkit2gtk-driver` found it on this host. WebKitGTK 2.52.6
alone cannot provide the external driver. The debug-only embedded endpoint
cannot qualify a release.

Keep #90 and Spec014 T032/T047 open. Run the exact-artifact spike on a
supported host, review and freeze all required identities, then implement
and run the full primary workload before collecting release metrics.
