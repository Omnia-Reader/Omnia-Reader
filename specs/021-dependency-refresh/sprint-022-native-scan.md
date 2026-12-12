# Unsigned desktop artifact review for #97

[Verify 49012194153](https://github.com/Omnia-Reader/Omnia-Reader/actions/runs/49012194153)
built d11b397da33614369e9b0663e22f272374c53704. Reviewed the exact Linux
16633353072, Windows 16633353155 and macOS 16632989009 downloads.
The [scan ledger](sprint-022-native-scan.json) records installer bytes, SHA-256,
CycloneDX component counts, inventory and report digests, and every match.
Raw inventories and reports stayed in ignored local output. IDs, local paths
and timestamps can change report hashes on regeneration.

## Decision

Keep signing pending. The installer scans alone had zero matches and often
zero components. Inspect the extracted inventories too. On Linux, Syft found
three packages but could not infer the distribution. Using the build runner's
Ubuntu 24.04 as an explicit assumption yielded eight medium and one low match.
Check the actual bundled libraries against the source-package findings.
Refresh libzstd to at least 1.5.5+dfsg2-2ubuntu0.1 in the build environment
and verify the replacement in the new AppImage. The database listed no fix
for the gcc-14 or systemd matches. Confirm which files and features are
affected before accepting any residual risk.

The supplemental Rust inventory (573 components) had four medium and three
low matches. Evaluate cookie 0.18.3 and rustls 0.23.46 and recheck glib
0.20.0 with the [desktop compatibility constraints](sprint-022-tauri-webdriver-review.md).
The npm production inventory (70 components) had zero matches. These source
inventories span dependencies that may be absent from specific binaries.
The extracted Windows and macOS scans had no matches and limited visibility
into static code. No scan reported high or critical matches. Repeat on the
actual signing candidate, retain the raw reports in protected release storage
and review the findings again. Android is deferred. This exercise provides
no runtime, signature or promotion acceptance.

## Reproduction on Linux x64

Syft 1.57.2 and Grype 0.122.1 Linux amd64 release archives matched the
respective release checksums
`ad92bd3ec1b94a3df01d4d0aec199afa9c42b72e86da436ff5f837914d32706b` and
`f1ba7e2917ee1395618de20a98da0aa7c0fb1788927797651047c50502a37538`.
Grype DB v6.1.10 built 2026-12-12T06:22:59Z passed validation, download SHA-256
`2d4bbda8d937495a62940a73ccc7a7f960424fa2067ca081289f533424c5fddf`.
Use a fresh output directory and this validated database for comparison.
Run with Node 26.15.0 and the candidate lockfiles.

```bash
r=dist/issue97-reports
d=dist/issue97-unsigned-d11
t=$PWD/dist/issue97-tools
mkdir -p "$r" "$t/tmp"
export TMPDIR="$t/tmp" GRYPE_DB_CACHE_DIR="$t/db"
export SYFT_CHECK_FOR_APP_UPDATE=false GRYPE_CHECK_FOR_APP_UPDATE=false
export GRYPE_DB_AUTO_UPDATE=false
gh run download 49012194153 --name omnia-reader-linux-x64-unsigned --name omnia-reader-windows-x64-unsigned --name omnia-reader-macos-arm64-unsigned --dir "$d"
"$t/grype/grype" db status
scan_inventory() {
  "$t/syft/syft" scan "$1" --parallelism 2 -o cyclonedx-json="$r/$2.cdx.json" -o syft-json="$r/$2.syft.json" &&
  "$t/grype/grype" "sbom:$r/$2.syft.json" -o json --fail-on high > "$r/$2.grype.json"
}
for ext in AppImage dmg msi exe
do
  file=$(find "$d" -type f -name "*.$ext")
  sha256sum "$file"
  scan_inventory "file:$file" "$ext"
  if [ "$ext" = AppImage ]
  then
    # SquashFS 4.0 offset validated for these exact bytes only.
    unsquashfs -no-progress -processors 2 -o 944632 -d "$r/linux-root" "$file"
    scan_inventory "dir:$r/linux-root" linux-root
  else
    "$t/unpack/usr/lib/7zip/7z" x -y -mmt1 "-o$r/$ext-root" "$file"
    scan_inventory "dir:$r/$ext-root" "$ext-root"
  fi
done
cp "$r/msi-root/Path" "$r/msi-payload.exe"
cmp "$r/msi-root/Path" "$r/msi-payload.exe"
scan_inventory "file:$r/msi-payload.exe" msi-payload
"$t/grype/grype" "sbom:$r/linux-root.syft.json" --distro ubuntu:24.04 -o json --fail-on high > "$r/linux-ubuntu.grype.json"
cargo metadata --offline --locked --format-version 1 --manifest-path src-tauri/Cargo.toml > "$r/cargo-metadata.json"
node --input-type=module -e "import {createRustSbom} from './tools/release/verify-release.mjs';import {readFileSync,writeFileSync} from 'node:fs'; const sbom=createRustSbom(JSON.parse(readFileSync('dist/issue97-reports/cargo-metadata.json'))); writeFileSync('dist/issue97-reports/rust.cdx.json',JSON.stringify(sbom))"
npm sbom --sbom-format=cyclonedx --package-lock-only --omit=dev > "$r/npm.cdx.json"
for key in rust npm
do
  "$t/grype/grype" "sbom:$r/$key.cdx.json" -o json --fail-on high > "$r/$key.grype.json"
done
```

The extraction used Ubuntu 7zip 26.00+dfsg-1 unpacked locally via
`apt-get download 7zip` and `dpkg-deb -x`. The additional MSI scan gives
the extensionless PE payload an executable extension for discovery.
