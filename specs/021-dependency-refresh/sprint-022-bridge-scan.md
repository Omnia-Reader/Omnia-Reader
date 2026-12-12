# Bridge package inventory and remediation for #97

The [scan ledger](sprint-022-bridge-scan.json) lists image IDs, SBOM and
report hashes, unique advisory counts and matched packages. These are
local linux/amd64 rebuilds. The [hosted smoke](sprint-022-bridge-review.md)
built a different image. The [unsigned desktop review](sprint-022-native-scan.md)
records the same scanner versions and database, plus the installer identities.

| Local image  | Docker size in bytes | High | Medium | Low | Negligible | Grype exit |
| ------------ | -------------------: | ---: | -----: | --: | ---------: | ---------: |
| 8c49d8ad4b6d |            145936536 |    4 |    229 |  20 |          2 |          2 |
| fcd198e57595 |            198515866 |    0 |     90 |   7 |          2 |          0 |

Both ran as 10001:10001, passed the existing synthetic smoke on loopback,
and had 112 Syft packages. The CycloneDX component count includes files.
The initial build passed CTest 1/1 but failed the high-severity scan gate.
Its four high matches came from two advisories in inherited packages.
The updated runtime installed apt and libapt-pkg6.0t64 2.8.4ubuntu0.1
(CVE-2026-109518), and libc-bin and libc6 2.39-0ubuntu8.13
(CVE-2026-136270). The runtime upgrade increased local image size by
52,579,330 bytes. The base digest and SDK revisions are unchanged.

The refreshed scan reported no critical or high matches. Of the 99 remaining
matches across 67 advisory IDs, 82 were marked not fixed and 17 won't fix.
Review applicability and track upstream fixes before accepting residual risk.
The separate source inventory of three Git pins and the base image had no
matches. Commit-based package identifiers limit version matching. No static
dependency, provider or release clearance follows from that result.

## Reproduction

The first build used the bridge tree from 433999eb918a711c06deb82f67dbe45649ddd224.
The refreshed Dockerfile from 645e87ac60e3a0a35f9144e601e16a43a1deb0df
has SHA-256 `d8d74a9490fbfd08b137639072950b19f371e052f34da5bb8b22f4f2b57487a9`.
The second build deliberately kept the original context and supplied the
new Dockerfile externally. Only that file changed in the bridge directory.
Docker reused the compiled SDK and CTest layer, then rebuilt the runtime.
The active package repositories and Docker cache affect the exact result.

```bash
# From the first revision
docker build --label omnia.mega-client.sha256=f8732ae9cffdd66eab7a50ce379667d79ef57288b6e60b14550c0340e5df6012 --tag omnia-reader/mega-sdk-bridge:issue96-f8732ae --file tools/mega-sdk-bridge/Dockerfile tools/mega-sdk-bridge
# From the updated revision
mkdir -p dist/issue97-tools/bridge-build
git archive 433999e:tools/mega-sdk-bridge | tar -x -C dist/issue97-tools/bridge-build
diff -qr --exclude=Dockerfile dist/issue97-tools/bridge-build tools/mega-sdk-bridge
docker build --label omnia.mega-client.sha256=f8732ae9cffdd66eab7a50ce379667d79ef57288b6e60b14550c0340e5df6012 --tag omnia-reader/mega-sdk-bridge:issue97-d8d74a9 --file tools/mega-sdk-bridge/Dockerfile dist/issue97-tools/bridge-build
```

With the tools, output directory and environment from the desktop review,
run once per tag and retain the exit status of each scan.

```bash
node --input-type=module -e "import {createBridgeSourceSbom,parseBridgeDependencies} from './tools/release/verify-release.mjs';import {readFileSync} from 'node:fs';const read=name=>readFileSync('tools/mega-sdk-bridge/'+name,'utf8');console.log(JSON.stringify(createBridgeSourceSbom(parseBridgeDependencies(read('CMakeLists.txt'),read('Dockerfile')))))" > dist/issue97-reports/bridge-source.cdx.json
"$t/grype/grype" "sbom:$r/bridge-source.cdx.json" -o json --fail-on high > "$r/bridge-source.grype.json"
check_image() {
  id=$(docker image inspect "omnia-reader/mega-sdk-bridge:$1" --format '{{.Id}}') || return 1
  docker image inspect "$id" --format '{{.Id}} {{.Config.User}} {{.Os}}/{{.Architecture}} {{.Size}}'
  OMNIA_MEGA_BRIDGE_IMAGE="$id" OMNIA_MEGA_BRIDGE_SMOKE_PORT=47896 sh tools/mega-sdk-bridge/scripts/smoke-container.sh &&
    "$t/syft/syft" scan "docker:$id" --parallelism 2 -o cyclonedx-json="$r/$2.cdx.json" -o syft-json="$r/$2.syft.json" &&
    "$t/grype/grype" "sbom:$r/$2.syft.json" -o json --fail-on high > "$r/$2.grype.json"
}
check_image issue96-f8732ae bridge
check_image issue97-d8d74a9 refreshed
```

Keep #97 open. No signing candidate has been designated. Scan the coordinated
distributable set again with the organization-approved scanner, including
deferred Android artifacts, and retain full reports against release digests
before signing. No image was pushed or deployed.
