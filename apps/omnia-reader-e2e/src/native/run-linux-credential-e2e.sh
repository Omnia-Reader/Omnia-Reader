#!/usr/bin/env bash
# Run from the workspace root with a single native-e2e Debian package.
set -euo pipefail

case "${1:-}" in
  '') scenario=revocation ;;
  --expiry) scenario=expiry ;;
  *) echo 'Usage: run-linux-credential-e2e.sh [--expiry]' >&2; exit 2 ;;
esac

packages=(src-tauri/target/debug/bundle/deb/*.deb)
[[ ${#packages[@]} == 1 && -f ${packages[0]} ]]
sha256sum "${packages[0]}"

# Linux keyring uses both keyutils and Secret Service. A fresh HOME or a
# private D-Bus alone would still leave the kernel cache shared.
exec timeout --kill-after=5s 240s bwrap \
  --die-with-parent --unshare-all --unshare-user --new-session --clearenv \
  --ro-bind /usr /usr --ro-bind /etc /etc \
  --symlink usr/bin /bin --symlink usr/lib /lib --symlink usr/lib64 /lib64 \
  --dev /dev --proc /proc --tmpfs /tmp --tmpfs /run \
  --ro-bind "$(command -v node)" /tools/node \
  --ro-bind "$(command -v Xvfb)" /tools/Xvfb \
  --ro-bind "$(command -v xvfb-run)" /tools/xvfb-run \
  --ro-bind "${packages[0]}" /package.deb \
  --ro-bind "$PWD/apps/omnia-reader-e2e/src/native" /work/native \
  --ro-bind "$PWD/node_modules" /work/node_modules \
  --chdir /work --setenv PATH /tools:/usr/bin:/bin \
  --setenv HOME /run/omnia-test/home --setenv LANG C.UTF-8 \
  --setenv XDG_RUNTIME_DIR /run/omnia-test/runtime \
  --setenv XDG_CONFIG_HOME /run/omnia-test/config \
  --setenv XDG_DATA_HOME /run/omnia-test/data \
  --setenv XDG_CACHE_HOME /run/omnia-test/cache \
  --setenv GDK_BACKEND x11 --setenv NO_AT_BRIDGE 1 \
  --setenv OMNIA_CREDENTIAL_CASE "$scenario" \
  --setenv OMNIA_NATIVE_BINARY /run/omnia-test/package/usr/bin/omnia-reader \
  /usr/bin/python3 -I -c '
import ctypes, os
lib = ctypes.CDLL("libkeyutils.so.1", use_errno=True)
if lib.keyctl_join_session_keyring(None) < 0:
    raise OSError(ctypes.get_errno(), "Cannot isolate session keyring")
os.execv("/bin/bash", ["bash", "/work/native/run-linux-credential-session.sh"])
'
