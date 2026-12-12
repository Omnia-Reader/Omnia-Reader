# Sprint T011 container verification

Candidate: `0b06a46bde805c3aac153cadaaac0764468754a2`.

The new `Verify` job runs the existing deterministic container smoke after the
web gate, using unique Compose project and image tags. It records immutable
image IDs and source/version labels, compares them with the running containers,
and uploads build/smoke logs and image metadata on success or failure.

## Local execution

On 2026-12-11, a clean `git archive HEAD` of the candidate was extracted into
`/tmp/omnia-container-source-UEWO1D`. No ignored environment files or credentials
were copied. `/tmp/omnia-sprint-container-run.cjs` executed the committed
workflow's shell steps with Node 26.15.0, Docker Compose, an isolated project
`omnia-sprint-1118586`, and loopback port 49183:

1. `npm run container:smoke:test` — 11 tests passed.
2. `docker compose --file deployment/compose.yaml build --parallel` — passed.
3. The workflow's `docker image inspect` and `smoke-contract.mjs image` checks
   — passed for both images.
4. `OMNIA_SMOKE_BUILD=0 npm run container:smoke` with the recorded expected image
   IDs, version, revision and isolated project — passed.
5. Scoped `docker compose --file deployment/compose.yaml down --remove-orphans`
   — removed the test containers and network. Post-run label-filtered container
   and network inventories were empty; the six pre-existing Firecrawl services
   remained running.

| Image   | Immutable image ID                                                        |
| ------- | ------------------------------------------------------------------------- |
| Web     | `sha256:71690d9dcf5f28e2f9501ea37d582bdced82a5cd30933246b9bb293e8be6a3fb` |
| Gateway | `sha256:722a11d36b693fc9b0507b6dd92e2ff7f59476b237d3b51c484339fe9458eab4` |

Both labels identify the exact candidate and version `omnia-sprint-1118586`.
Security/cache checks passed; `/healthz` and `/readyz` returned `status=ok`;
gateway shutdown reported `running=false`, `oomKilled=false`, `exitCode=0`.
The full log is `/tmp/omnia-sprint-container-local.log`; image metadata and
build/smoke logs are under the archive's `dist/container-smoke/` directory.

Additional checks: `npm run release:test` passed 67 tests. Workflow YAML parsing,
shell syntax checks for the smoke and new job steps, formatting, and
`git diff --check` passed. No actionable findings remained in the scoped review.

## First hosted failure and correction

[Job 150342780060](https://github.com/Omnia-Reader/Omnia-Reader/actions/runs/48886420795/job/150342780060)
on the exact candidate passed contract tests, image builds and image identity
checks, then failed because the Ubuntu host lacked `rg` (exit 127 at smoke
line 227). Cleanup succeeded, and the failure artifact was retained as
`container-smoke-48886420795-1` (artifact 16574267877). Full log:
`/tmp/omnia-sprint-container-hosted-first.log`.

The job now explicitly installs `ripgrep` before running the smoke. The local
host already had this tool; the local pass does not replace the required hosted
rerun of the corrected workflow.

## Hosted correction passed

Corrected candidate: `e45256456b0f40e809e5cf0bdfb8e3fe5c07e754`.
Both hosted container jobs passed on 2026-12-11:
[job 150346747957](https://github.com/Omnia-Reader/Omnia-Reader/actions/runs/48887497807/job/150346747957)
and [job 150346947363](https://github.com/Omnia-Reader/Omnia-Reader/actions/runs/48887506387/job/150346947363).
The first job's retained artifact is
[container-smoke-48887497807-1](https://github.com/Omnia-Reader/Omnia-Reader/actions/runs/48887497807/artifacts/16574174458).
Its logs explicitly confirm health/readiness `status=ok`, graceful exit 0,
security/cache assertions, and successful scoped cleanup.

The retained image metadata binds version `ci-48887497807-1` and the corrected
candidate to web image
`sha256:ab8d89de539becb9cd56344a968d93b072a052696622afe6c250fe2d8c9809e3`
and gateway image
`sha256:46b9496b02a490b09787dc3e7060944363a5a08da16d85c7f85f87ee30ab31a3`.
These are local immutable runtime image IDs, not registry manifest digests.
Downloaded evidence is in `/tmp/omnia-sprint-container-hosted-artifact/`; full
job log: `/tmp/omnia-sprint-container-hosted-green.log`.

T053/T089 are complete for the deterministic container gate.
[PR #102](https://github.com/Omnia-Reader/Omnia-Reader/pull/102) is ready for
review; shared-branch integration remains pending. Public HTTPS, real Redis
failure injection, live-provider behavior, signing, and promotion remain
separate unverified gates.

## Integration

The integrated [deterministic container job](https://github.com/Omnia-Reader/Omnia-Reader/actions/runs/48900475826/job/150391184538) passed on `01cb0c1`, which is now on `main`. HTTPS staging and live provider acceptance remain pending.
