# Desktop disconnect with a locked credential store

Refs #67. A credential store that becomes unavailable after login may
retain the original session across restart. A failed local deletion must
still allow the gateway to revoke that session. The caller must receive
the local failure even if remote logout succeeds.

## Plan

1. Use a protected test store that accepts the initial synthetic credential
   and then refuses deletion. Check the broker's outgoing DELETE against
   a private loopback fixture without printing the cookie.
2. Detach the old client and attempt local invalidation before network I/O.
   Preserve the local error while still attempting the detached DELETE.
3. Check both success and failure responses from the fixture, current
   process authority and fallback to session-only persistence. Run the
   existing broker and session tests with an isolated keyring.

## Linux reproduction and observations

On 2026-12-12, the new test against the broker from `bd19f4c` failed.
The fixture received zero requests instead of one. After the change,
both HTTP 204 and HTTP 401 scenarios received a single authenticated
DELETE for the GitHub session. In both cases the active cookie was absent,
the persistence status required reauthentication and the caller received
`transport-unavailable`. The test store deliberately retained its old
record. If both deletion and remote revocation fail, the saved credential
may still work after restart until it expires or is revoked.

The test ran from a separate workspace with the candidate Rust source,
manifest and lockfile checked against the working tree. It reused the
native frontend assets from the [Linux package checks](sprint-022-credential-linux.md).
With Cargo 1.100.1, run the following and set `test_binary` to the absolute
path of the unit test executable printed by Cargo.

```bash
export CARGO_PROFILE_DEV_DEBUG=0 CARGO_BUILD_JOBS=4
cargo test --offline --locked --manifest-path src-tauri/Cargo.toml --features native-e2e --lib --no-run
cargo fmt --manifest-path src-tauri/Cargo.toml -- --check
bwrap --unshare-user --unshare-all --die-with-parent --clearenv \
  --ro-bind /usr /usr --ro-bind /etc /etc --symlink usr/lib /lib \
  --symlink usr/lib64 /lib64 --symlink usr/bin /bin --proc /proc --dev /dev \
  --tmpfs /tmp --tmpfs /run --setenv HOME /tmp --setenv PATH /usr/bin:/bin \
  --ro-bind "$test_binary" /tests /usr/bin/python3 -I -c 'import ctypes, os; lib=ctypes.CDLL("libkeyutils.so.1",use_errno=True); assert lib.keyctl_join_session_keyring(None)>0; os.execv("/tests",["tests"])'
```

For the failing run, the test executable received the additional argument
`locked_store_still_sends_logout`. The corrected binary (SHA-256
`52db343c4b5bbd8ba7792abb99899d1bfd4dd900958dbaf640647b88db79c462`)
passed all 40 tests without skips in 3.84 seconds. Formatting passed.
Two existing `fetch_update` deprecation warnings remain. These checks
simulate storage failure and HTTP responses. They do not prove packaged
behavior against a locked OS keyring or a live provider.
