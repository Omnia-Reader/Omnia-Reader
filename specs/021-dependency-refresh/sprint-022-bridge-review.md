# MEGA SDK and bridge dependency review for #96

Reviewed on 2026-12-12 against d11b397da33614369e9b0663e22f272374c53704.
The SDK adapter fix landed in 7f85d4325d7e8cbf641ce1f5377d9059af3e4939.
The Dockerfile and all dependency revisions are unchanged.

- [MEGA SDK](https://github.com/meganz/sdk/releases/tag/v10.23.0)
  10.17.0, `51954a44aa3cfd8f0e2e5a82c23083d8cc250cc5`.
  Upstream 10.23.0 is 898 commits ahead. Upload changes and object lifetime
  fixes warrant separate transfer, interruption and cleanup tests. The
  adapter checks the SDK version at compile time. Keep that guard and
  review it alongside any API migration. Sync, chat and media metadata
  are disabled in this build.
- [cpp-httplib](https://github.com/yhirose/cpp-httplib/releases/tag/v0.70.0)
  0.51.0, `d66d9a95997d51a8ba9822a611d1267757741535`.
  Upstream 0.70.0 includes changes to range requests, gzip and streamed
  payload handling. Separate server behavior from client-only changes.
  Exercise authorization, request size, streaming cancellation, timeouts
  and shutdown before changing this HTTP dependency independently.
- [nlohmann/json](https://github.com/nlohmann/json/releases/tag/v3.12.0)
  3.12.0, `55f93686c01528224f448c19128836e7df245f72`.
  The pinned revision matches the latest release reviewed.

Retain these revisions for this rebuild. The smoke covers startup and
shutdown with synthetic configuration. Live sign-in, transfers and
recovery under #69 remain pending. MEGA stays experimental.

```bash
for repo in meganz/sdk yhirose/cpp-httplib nlohmann/json
do
  gh api "repos/$repo/releases/latest" --jq '[.tag_name,.published_at,.html_url,.body]'
done
gh api repos/meganz/sdk/compare/51954a44aa3cfd8f0e2e5a82c23083d8cc250cc5...v10.23.0 --jq .ahead_by
git diff --exit-code d11b397 -- tools/mega-sdk-bridge
docker build --label org.opencontainers.image.revision=d11b397da33614369e9b0663e22f272374c53704 --tag omnia-reader/mega-sdk-bridge:issue96-d11b397 --file tools/mega-sdk-bridge/Dockerfile tools/mega-sdk-bridge
```

The local host lacked libsodium development files. The first uncached
container build was cancelled during compilation. The second build used
cached prerequisite layers and recompiled the SDK and Release service
with two jobs. Both stages use Ubuntu 24.04 base digest
`sha256:4fbb8e6a8395de5a7550b33509421a2bafbc0aab6c06ba2cef9ebffbc7092d90`.
The distribution package versions are resolved at build time.

## Failure and verified fix

That second build failed at mega_client.cpp:941. After removing a file,
cleanup passed the SDK's numeric parent handle to a function expecting a
Base64 string. A second diagnostic at the children lookup followed from
that type error. The adapter now validates and looks up numeric handles
directly. Encoded external handles keep their length check and decode
before using the same validation. Existing descendant and empty-folder
checks are unchanged. The core-only target excludes this translation unit.

The [linked-service workflow](https://github.com/Omnia-Reader/Omnia-Reader/actions/runs/49017102618/job/150769700208)
passed on 433999eb918a711c06deb82f67dbe45649ddd224. On Ubuntu 24.04
it built both Release targets and passed CTest 1/1. The smoke used image ID
`sha256:e0063a1630e2f26a171e0aa3f86037dd59b91dfcff2854125a18a17f9124e190`.
It verified the unauthenticated 401 response, stale temporary file cleanup
and exit code zero after SIGTERM. This is a local Docker image ID on the
hosted runner. No image was pushed, signed or deployed.

```bash
docker build --iidfile "$RUNNER_TEMP/bridge.id" \
  --label "org.opencontainers.image.revision=$GITHUB_SHA" \
  --file tools/mega-sdk-bridge/Dockerfile tools/mega-sdk-bridge
OMNIA_MEGA_BRIDGE_IMAGE="$(cat "$RUNNER_TEMP/bridge.id")" \
  sh tools/mega-sdk-bridge/scripts/smoke-container.sh
gh run view 49017102618 --log
```

The workflow now repeats on changes to the bridge or workflow. File
removal and empty-parent cleanup against the real provider remain
unverified.
