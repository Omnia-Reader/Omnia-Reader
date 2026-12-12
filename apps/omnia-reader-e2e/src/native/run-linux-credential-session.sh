#!/usr/bin/env bash
# Internal entrypoint inside run-linux-credential-e2e.sh only.
set -euo pipefail
[[ "$HOME" == /run/omnia-test/home && -f /package.deb ]]
umask 077
mkdir -p "$HOME" "$XDG_RUNTIME_DIR" "$XDG_CONFIG_HOME" "$XDG_DATA_HOME" "$XDG_CACHE_HOME"
dpkg-deb --extract /package.deb /run/omnia-test/package
exec xvfb-run -a -n 191 -e /dev/stderr dbus-run-session -- bash -euo pipefail -c '
  openssl rand -hex 32 | gnome-keyring-daemon --unlock --components=secrets >/dev/null
  printf ready > /run/omnia-test/isolated
  exec node native/run-native-e2e.mjs --isolated-linux-credentials
'
