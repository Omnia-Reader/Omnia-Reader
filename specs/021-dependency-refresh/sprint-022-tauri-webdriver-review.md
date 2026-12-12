# Stable Tauri and WebDriver compatibility — sprint T095

Refs #95. Rechecked 2026-12-12 with Node 26.15.0 and the repository's Rust
1.100.1 toolchain. Candidate source:
`d11b397da33614369e9b0663e22f272374c53704`.

**Retain the current stable tuple.** The latest stable embedded WDIO plugin
still cannot resolve with Tauri 2.13. No native dependency, lockfile, test
feature or production capability was changed. The conditional evaluation is
complete; upgrading and running a new tuple remain contingent on compatible
stable components.

## Independently identified components

| Component                              | Current checkout/host                | Latest stable observed                | Decision                                                                 |
| -------------------------------------- | ------------------------------------ | ------------------------------------- | ------------------------------------------------------------------------ |
| Tauri Rust runtime                     | 2.12.7                               | 2.13.0                                | Retain with existing Linux lifecycle gate.                               |
| Embedded `tauri-plugin-wdio-webdriver` | 1.5.1, optional `native-e2e` feature | 1.5.1                                 | Stable GTK dependency conflicts with Tauri 2.13.                         |
| `wry`                                  | 0.57.4                               | 0.58.2                                | Retain the runtime-selected stack.                                       |
| External `tauri-driver`                | Installed Cargo receipt 2.0.6        | 2.2.0                                 | Separate from the embedded plugin; no installation or upgrade performed. |
| JavaScript API / CLI                   | 2.12.5 / 2.12.6                      | Evaluated as part of the native tuple | Keep aligned with the retained Rust runtime.                             |

Latest stable versions and dependency requirements were read directly from the
[crates.io Tauri registry API](https://crates.io/api/v1/crates/tauri),
[WDIO plugin API](https://crates.io/api/v1/crates/tauri-plugin-wdio-webdriver),
[external driver API](https://crates.io/api/v1/crates/tauri-driver), and
[wry API](https://crates.io/api/v1/crates/wry). Prereleases and yanked versions
were excluded when selecting a stable candidate.

Tauri 2.13.0 requires GTK `^0.19` and WebKitGTK `^3`; the latest stable WDIO
plugin 1.5.1 requires GTK `^0.18` and WebKitGTK `^2.0`. Both GTK sys crates
claim the same native `links = "gtk-3"` identity. Rust 1.100.1 satisfies the
latest Tauri MSRV (1.92), so raising the Rust toolchain would not resolve this
native-link conflict.

## Direct isolated resolver proof

A new disposable directory under `/tmp/omnia-tauri95-resolution-*` contained
only this manifest and an empty Rust `main`:

```toml
[package]
name = "omnia-tauri95-compatibility-probe"
version = "0.0.0"
edition = "2021"

[dependencies]
tauri = { version = "=2.13.0", default-features = false, features = ["wry"] }
tauri-plugin-wdio-webdriver = "=1.5.1"
```

```sh
cargo generate-lockfile --manifest-path "$probe_directory/Cargo.toml" --offline
```

**Exit 101:** Cargo rejected `gtk-sys` 0.18.2 versus 0.19.0 because both link
`gtk-3`. The actual directory is recorded in
`/tmp/omnia-issue95-probe-directory.txt`; complete diagnostic output is retained
in `/tmp/omnia-issue95-resolution.log`. This did not edit the repository's
manifest/lockfile, fetch dependencies, compile third-party code or launch an
application. A new-tuple Linux lifecycle run therefore cannot start.

## Upstream resolution does not yet imply a stable release

[Upstream compatibility issue #1182](https://github.com/webdriverio/desktop-mobile/issues/1182)
was closed on December 10 after the port landed, but the maintainer explicitly
identifies `2.0.0-next.1` and says it ships in 2.0.0. The registry still reports
1.5.1 as the latest stable plugin. Preserve stable-only policy rather than
substituting the prerelease or a local patched dependency. Re-evaluate the exact
stable tuple after publication, then run locked install/check/build and the
full existing Linux startup/import, single-instance forwarding, exact-edition
deep-link and hard-restart resume journey before upgrading.

The installed external `tauri-driver` 2.0.6 accepts `--help` and rejects
`--version`; its Cargo installation receipt is the source of the observed
version. This is not a missing tool. Its
[2.2.0 release](https://tauri.app/release/tauri-driver/v2.2.0/)
raises MSRV to 1.92 and does not resolve the embedded plugin's GTK conflict.
The current host lacks WebKitWebDriver, so external unmodified-release
qualification remains unavailable as recorded in #90. Existing debug lifecycle
evidence must not be promoted to release performance acceptance.
