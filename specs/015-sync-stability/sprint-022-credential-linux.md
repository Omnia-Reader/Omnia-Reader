# Packaged Linux session revocation and expiry for #67

## Scope and plan

The existing Linux replacement-profile journey exercises a synthetic gateway
without a persisted session. Add a separate, opt-in test for the extracted
debug Debian package and its production Rust broker. A session-only fallback
cannot satisfy this test.

1. Prove the fixture rejects missing restart cookies, replay after revocation
   and accidental disclosure of the random synthetic value.
2. Run the package in a fresh user and network namespace with a new anonymous
   kernel session keyring, temporary HOME and XDG directories, isolated
   D-Bus, unlocked disposable Secret Service and Xvfb. No host keyring,
   account, gateway or user configuration is needed.
3. Issue a synthetic secure cookie over loopback HTTPS. Hard-stop and restart
   the package, require the same cookie on the first request, then return
   a 401 with cookie deletion and verify the broker reports an authentication
   error. Hard-stop again. Reject replay on another start and confirm the
   broker remains in protected mode throughout.
4. Separately issue a short-lived synthetic cookie, prove it is sent while
   valid, and cross its real deadline without changing the clock or sending
   a deletion. Compare a running process with a hard-stopped process restarted
   after the deadline. Reject even the first expired cookie at the fixture.
5. Record the package digest and results. Keep Windows, Apple Silicon,
   live authorization and release-artifact acceptance separate.

This test covers the packaged credential path. It does not change application
behavior, run a provider sign-in or exercise an interactive reauthorization UI.

## Original candidate and environment

On 2026-12-12 the test ran from
`7e02dd386c88c8c51dd6eceadd773b5fe131a372` plus this harness.
The extracted debug package was the existing
[Linux native-e2e package](sprint-022-native-linux-evidence.md) from the
`b59bd44ede8a29a859fc2c301a20c7b66512373b` source lineage. It was not rebuilt
from the harness revision. Its SHA-256 matched the accepted binary before
launch. The host ran Linux 7.0.0-48-generic x86_64, Node 26.15.0, WebKitGTK
2.52.6, Bubblewrap 0.11.1, libkeyutils 1.6.3, D-Bus 1.16.2, GNOME Keyring
50.0 and Xvfb 21.1.22.

| Input                            | SHA-256                                                            |
| -------------------------------- | ------------------------------------------------------------------ |
| Omnia Reader_0.1.0_amd64.deb     | `0e87778e831634c4a435339707a2fd2806cd7ecd0bd0899928181a291964827a` |
| run-native-e2e.mjs               | `b6e4d13796df867ddae86f5d9f063697b9360b9f960a161a63ae604b5f9b1e2f` |
| native-credential-revocation.mjs | `73d12a9a53129f576389f5220da5e7ed186cc3003215d8abf49b2f30fe571cf9` |
| run-linux-credential-e2e.sh      | `e704d0b6e6cc4ed3fef8634bcba6e52b238f48abe551d7a7f95ff2ae0e52465b` |
| run-linux-credential-session.sh  | `7fcf91d36f5b42ab2366836a0ed07b0e7921cd266875150e35cb39ec82080f00` |
| Xvfb                             | `4adf27968d6f78f329f88beb71cbd3d181fa2018850a95ae3716afae2ae236c9` |
| xvfb-run                         | `97e86a102eee7212bfa3bf87d452b27dd4f16ef6e68658eeae20bca63db2ceee` |

## Original revocation reproduction

Use the repository's Node version and locked dependencies with the single
`native-e2e` debug package under `src-tauri/target/debug/bundle/deb/`.
The launcher needs a Linux distribution with merged `/usr`, Bubblewrap
permitted to create user and network namespaces, Python 3, libkeyutils,
Bash, coreutils, dpkg-deb, OpenSSL, dbus-run-session, gnome-keyring-daemon,
Xvfb, xvfb-run, xauth, XKB utilities and the package's GTK/WebKit runtime.
ShellCheck is needed only for script lint. The local X server and wrapper were
`dist/issue90-identity/spike/root/usr/bin/Xvfb` and
`dist/issue90-identity/spike/root/usr/bin/xvfb-run` from the extracted Ubuntu
xvfb Debian package. On another host put both tools and Node on PATH.
Run only the outer launcher. The inner session script expects the disposable
mounts and anonymous kernel session created by the outer launcher.

```bash
env PATH="$PWD/dist/issue90-identity/spike/root/usr/bin:/tmp/omnia-sprint-npm-cache/_npx/ee842cc2a0a6f564/node_modules/node/bin:/usr/bin:/bin" bash apps/omnia-reader-e2e/src/native/run-linux-credential-e2e.sh
npm run native:sync:test
shellcheck apps/omnia-reader-e2e/src/native/run-linux-credential-*.sh
NX_DAEMON=false NX_ISOLATE_PLUGINS=false NX_TUI=false node node_modules/.bin/nx lint omnia-reader-e2e --skip-nx-cache --outputStyle=static
```

## Original results and limitations

The package command exited zero. The first launch accepted a fresh synthetic
Secure HttpOnly cookie. The first request after a hard kill carried the same
value. The next request received HTTP 401 and an explicit Max-Age=0 cookie.
The production broker returned `authentication-required`. The first request
after the second hard kill carried no cookie and the broker again required
authentication. The broker reported protected version 1 before and after each
probe. The test exposes only bounded outcomes to WebDriver and checks the
cookie in the HTTPS fixture. It never needs a real account or keyring dump.

The X server warned about its temporary socket directory, the desktop portal
could not mount FUSE and a bus connection warning appeared during teardown.
The three package launches and all broker assertions succeeded. The fixture
test initially failed to load before its implementation. The final native
suite passed 15 tests, including rejection of missing authority and replay.
ShellCheck and E2E lint passed.

This verifies restart after explicit server revocation with cookie deletion
for this Linux package. It does not cover an unaided local clock expiry,
401 without deletion, a machine reboot, live provider authentication, a signed
release, Windows or Apple Silicon. Keep #67 open for the outstanding desktop
platforms.

## Cookie expiry regression

The original Debian package above passed the explicit deletion check again,
but failed the independent `--expiry` case. With the harness based on
`baad5ff9da1078ec2bb1c4d3a2c092bc256bce48` and the same isolated launcher,
both processes first returned the exact five-second cookie to the fixture.
After a six-second wait the running process omitted it and correctly received
`authentication-required`. The process killed while its cookie was valid and
restarted after six seconds sent the **same expired value**. The fixture
rejected the replay without logging the value. No clock manipulation or
deletion response was involved. The first run rejected the unexpected
cookie. A second run confirmed exact value equality with this fixture
SHA-256 `2b7f874741cf4a10bf8888447f1d45bf330d64315a4d79fb7f8e057a0eea629c`.

Version 1 persisted the outgoing Cookie header, which contains no expiry
attributes. Restore assigned every cookie the remaining protected-record
lifetime. Version 2 reads each absolute deadline from the same parsed store
that supplies outgoing requests, applies the twelve-hour cap and restores
only live cookies. A cookie without a persistent deadline stays in memory.
Old protected records cannot prove their deadlines and are cleared. Users
with these records must sign in again. The revocation fixture now explicitly
issues a one-hour cookie so the first restart still verifies protected
continuity. The package checks require protected version 2 throughout.

## Version 2 candidate and reproduction

An isolated archive of `baad5ff9da1078ec2bb1c4d3a2c092bc256bce48` with the
scoped Rust and harness changes in this commit produced a new debug Debian
package. The workspace used the installed locked node_modules via a symlink.
The lockfile adds one direct edge to the existing cookie_store 0.22.1 with
default features disabled. No crate version changed. The new package remained
in the isolated workspace, leaving the original checkout bundle intact.

| Input                            | SHA-256                                                            |
| -------------------------------- | ------------------------------------------------------------------ |
| New debug Debian package         | `be03c03be436249474181f7775ab38dce9e7afd3c71f971adb3082a8d12633ba` |
| src-tauri/Cargo.lock             | `3ebb0b994fe156ddce1c7ec123b79652c945fe5d17146978990c4b3e89ea048a` |
| src-tauri/src/sync_session.rs    | `c07344d4c36e69a356dba72581c7c32adff4d02b34a43d3413acb38650a63b78` |
| src-tauri/src/sync_broker.rs     | `80db56211c3b9f55405165c18ecd23e82db0ae7c0abe70c463999187529bd16e` |
| native-credential-revocation.mjs | `b216b473b6820107bff11a746ddef1be183ccbc5d3a76fcd7961281ac569096d` |
| run-linux-credential-e2e.sh      | `df51422765cbf3ae04ad67b6195b402312c5821a1661696349e216809207e6f4` |

Run from the root of the candidate workspace with the prerequisites above.
The explicit native frontend build supplies the assets for the packaging
command, so the latter skips the duplicate frontend hook. The two launcher
commands used the private Xvfb installation from the original checkout.
On a host with both Xvfb commands and Node on PATH, omit the PATH override.

```bash
export CARGO_PROFILE_DEV_DEBUG=0 CARGO_BUILD_JOBS=4
export NX_DAEMON=false NX_ISOLATE_PLUGINS=false NX_TUI=false
export NX_WORKSPACE_DATA_DIRECTORY="$PWD/.nx/workspace-data"
node node_modules/.bin/nx build omnia-reader --configuration native --skip-nx-cache --outputStyle=static
node node_modules/.bin/tauri build --debug --bundles deb --features native-e2e --config '{"build":{"beforeBuildCommand":""}}'
sha256sum src-tauri/target/debug/bundle/deb/*.deb
export PATH="$PWD/../../issue90-identity/spike/root/usr/bin:/tmp/omnia-sprint-npm-cache/_npx/ee842cc2a0a6f564/node_modules/node/bin:/usr/bin:/bin"
bash apps/omnia-reader-e2e/src/native/run-linux-credential-e2e.sh --expiry
bash apps/omnia-reader-e2e/src/native/run-linux-credential-e2e.sh
```

Both package commands passed with protected version 2. The synthetic cookie
now uses the gateway's actual `/api/sync/github` path. Both live controls
observed the original value. Neither the running process nor the restart
sent any cookie after expiry. Each required authentication. Explicit
revocation also passed again, including exact continuity before revocation
and absence after the second restart. The X socket and FUSE warnings
remained. The native frontend build passed with a 706.16 kB initial bundle
warning. Rust emitted the existing two atomic fetch_update deprecation
warnings.

## Regression and review

The old Rust implementation failed both the short-lived cookie and
session-only cookie tests. A root-only snapshot then failed the paired
provider test. The gateway issues distinct GitHub and MEGA path cookies.
The final snapshot preserves each path and rejects malformed or duplicated
entries before assigning a restored jar. The deadline ceiling is set on
receipt per cookie so crossing an older deadline cannot erase a fresh login
or an unrelated transient cookie.

The original disconnect sent the old cookie on the next provider request
after a successful DELETE without a deletion header. The new broker detaches
the original client for that DELETE, replaces the active client and persists
the retained sibling before network I/O. Tests cover failure feedback,
cancellation, durable sibling preservation and late responses on the
detached client.

```bash
cargo fmt --manifest-path src-tauri/Cargo.toml -- --check
cargo test --offline --locked --manifest-path src-tauri/Cargo.toml --features native-e2e --lib -- --skip selected_desktop_store_declares_until_delete_protection
npm run native:sync:test
shellcheck apps/omnia-reader-e2e/src/native/run-linux-credential-*.sh
node node_modules/.bin/nx lint omnia-reader-e2e --skip-nx-cache --outputStyle=static
```

The first Rust run passed 38 tests, excluding the OS store capability check
from the ordinary process. The same test executable then passed **all 39**
inside a private user and network namespace with a new anonymous session
keyring. For reproduction, use the test binary path printed by Cargo in
place of `$test_binary`.

```bash
bwrap --unshare-user --unshare-all --die-with-parent --clearenv \
  --ro-bind /usr /usr --ro-bind /etc /etc --symlink usr/lib /lib \
  --symlink usr/lib64 /lib64 --symlink usr/bin /bin --proc /proc --dev /dev \
  --tmpfs /tmp --tmpfs /run --setenv HOME /tmp --setenv PATH /usr/bin:/bin \
  --ro-bind "$test_binary" /tests /usr/bin/python3 -I -c 'import ctypes, os; lib=ctypes.CDLL("libkeyutils.so.1",use_errno=True); assert lib.keyctl_join_session_keyring(None)>0; os.execv("/tests",["tests"])'
```

All 16 native fixture tests, ShellCheck, Rust formatting and E2E lint
passed. The package checks used synthetic HTTPS only. Windows and Apple
Silicon remain open for #67. The checks do not qualify live providers, a
signed package or a full machine reboot.
