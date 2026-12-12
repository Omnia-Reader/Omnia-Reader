# External file handling on Linux

Refs #90. [Supplemental plan](sprint-022-packaged-files-plan.md).

## Result

The unmodified unsigned Linux x64 AppImage built from
`baad5ff9da1078ec2bb1c4d3a2c092bc256bce48` completed import, native backup
export and a clean restore. Its 87,083,512 bytes matched the SHA-256 in the provenance.
Both attested lockfile digests matched the source commit. The test rechecked the AppImage and driver bytes
and the exact application process around each journey.

| Step          | Evidence                                                                                                                                                                                                                                                                                                           |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Import        | In an empty profile the labelled Import books control opened GTK Open File. Selecting the synthetic PDF produced one readable card with its expected title.                                                                                                                                                        |
| Export        | Export backup opened GTK Save File. The UI reported one publication saved. The test verified its manifest path, edition ID, digest, length and extracted bytes against the original PDF.                                                                                                                           |
| Clean restore | A new Xvfb and D-Bus session started with new home and XDG directories. Only the exported archive was copied. The library began empty. WebDriver selected the archive on the labelled backup input. The preview showed one new publication and zero existing. Confirm restore reported one added and zero updated. |
| Reopen        | The library showed one readable PDF. Read PDF opened the expected SHA-256 route and displayed Page 1 of 2 and the first page's text layer.                                                                                                                                                                         |

The PDF SHA-256 was
`b13af3f5e8d7610feb2c108804dc8f4cc4b98dccef825611b1267ed7dc34a5b7`.
The backup SHA-256 was
`9c4080cd0c26c5ce41e88d6d98dddd421974500478ae1326f7def6857d06825c`
in both sessions of the final run. New exports include timestamps and have
their own digests.

## Verification

Node 26.15.0 on Linux x64. Both opt-in tests passed independently. The
focused contracts passed 27 tests and skipped the opt-in spike when run
without live paths. E2E lint passed.

```bash
node --test --test-concurrency=1 apps/omnia-reader-e2e/performance/{packaged-desktop-files,packaged-desktop-spike,packaged-desktop-environment,run-packaged-desktop,management-automation}.spec.mjs
npx nx lint omnia-reader-e2e --skip-nx-cache --outputStyle=static
```

The following command uses the extracted Ubuntu tools and the external
driver described in the [initial spike](sprint-022-packaged-qualification.md).
The added xdotool and libxdo3 packages were extracted locally. The probe
checks that the X server is a private Xvfb with its own authority file
before launch and before either GTK dialog receives keyboard input.
The desktop's display, session and library were never used.

```bash
(
  cd dist/issue90-identity/spike
  apt-get download xdotool=1:3.20160805.1-5.1build1 libxdo3=1:3.20160805.1-5.1build1
  dpkg-deb -x xdotool_*.deb root
  dpkg-deb -x libxdo3_*.deb root
)
node --input-type=module <<'JS'
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { preparePackagedDesktopApplication } from './apps/omnia-reader-e2e/performance/packaged-desktop-environment.mjs';
import { preparePackagedDesktopDriver, verifyPackagedExecutable } from './apps/omnia-reader-e2e/performance/packaged-desktop-tool-identity.mjs';
const root = resolve('dist/issue97-unsigned-baad5ff/omnia-reader-linux-x64-unsigned');
const name = 'Omnia Reader_0.1.0_amd64.AppImage';
const provenance = JSON.parse(await readFile(resolve(root, 'dist/native-provenance', name + '.provenance.json')));
const commit = 'baad5ff9da1078ec2bb1c4d3a2c092bc256bce48';
assert.equal(provenance.source.commit, commit);
assert.equal(provenance.artifact.sha256, 'sha256:2991ff2006abff33df01c91fab2bbe50a30c9f1c08b0f9e5e51b7888cc465a72');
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
  let exported;
  for (const phase of ['export','restore']) {
    const path = name => resolve(app.ownedRoot,phase,name);
    await mkdir(path('.'),{mode:0o700});
    for (const name of ['home','tmp','runtime','config','cache','data']) {
      await mkdir(path(name), {mode:0o700});
    }
    if(exported) await writeFile(path('home/backup.omnia-backup'),exported,{flag:'wx',mode:0o600});
    execFileSync('timeout', [
      '-k','5s','140s','xvfb-run','-a','-n','184','-e','/dev/stderr',
      'dbus-run-session','--',process.execPath,'--test',
      'apps/omnia-reader-e2e/performance/packaged-desktop-spike.spec.mjs',
    ], {
      stdio:'inherit',
      env:{
        OMNIA_PACKAGED_FILE_PHASE:phase, OMNIA_XDOTOOL_LIB:resolve(tools,'../lib/x86_64-linux-gnu'),
        OMNIA_PACKAGED_ARCHIVE_SHA256:exported?createHash('sha256').update(exported).digest('hex'):'',
        HOME:path('home'), TMPDIR:path('tmp'), XDG_RUNTIME_DIR:path('runtime'),
        XDG_CONFIG_HOME:path('config'), XDG_CACHE_HOME:path('cache'), XDG_DATA_HOME:path('data'),
        PATH:tools+':/usr/bin:/bin', LANG:'C.UTF-8', GDK_BACKEND:'x11', NO_AT_BRIDGE:'1',
        APPIMAGE_EXTRACT_AND_RUN:'1', OMNIA_PACKAGED_DESKTOP_APPLICATION:app.applicationPath,
        OMNIA_TAURI_DRIVER:driver.path, OMNIA_WEBKIT_WEBDRIVER:native.path,
        OMNIA_TAURI_DRIVER_PORT:'42474', OMNIA_WEBKIT_WEBDRIVER_PORT:'42475',
      },
    });
    assert.deepEqual(await capture(), before);
    if(phase==='export') exported=await readFile(path('home/backup.omnia-backup'));
  }
  console.log(before);
} finally {
  await app.cleanup();
}
JS
```

Xvfb warned about ownership of `/tmp/.X11-unix`. Node reported an ES module
detection warning for the shared TypeScript fixture. Each test closed its
session, checked both endpoints and the exact application process for cleanup
and left the staged executables unchanged. The launcher removed the disposable
root.

The result covers one synthetic PDF, English GTK controls and an isolated
Linux session. This supplies file-handling evidence toward T047. It does
not implement the complete management workload, qualify the four-platform
profile in T032 or provide primary measurements.
