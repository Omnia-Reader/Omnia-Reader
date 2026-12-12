# Signed staging rehearsal for #98

## Intent

Exercise promotion and rollback in an isolated protected staging environment
without building, retagging, invoking canary or changing production. An
operator must be able to distinguish validated staging receipts from a real
production decision. Live staging remains unavailable.

## Plan

1. Test dispatch isolation, refusal of untrusted manifest bytes, wrong
   identities, unaccepted rollback targets and invalid signatures. Reject
   these before either deployment request.
2. Select two immutable artifacts by run and artifact ID. Bind their JSON
   bytes to independently reviewed SHA-256 values in protected staging.
   Run trusted main tooling, including the pinned signature verifier.
3. Promote the signed candidate and restore the distinct accepted baseline
   through a dedicated staging driver. Attempt recovery even if the first
   response is lost. Any failed or missing receipt fails the rehearsal.
4. Retain the combined sanitized report separately from ordinary checkpoints.
   Run the release contract suite locally without credentials or deployment.

## Local evidence on 2026-12-12

The initial tests failed on the missing staging operation, missing manual
job and unchecked manifest hash. With Node 26.15.0 and the locked dependencies,
all 25 focused tests and 75 release tests passed. The focused set is included
in the larger suite. Parsing the workflow with the local YAML parser and
checking the rehearsal shell with `bash -n` also passed.

```bash
node --test tools/release/{sync-promotion,sync-release-workflow,verify-sync-evidence}.spec.mjs
npm run release:test
```

The tests used synthetic evidence and an in-memory driver. They cover
candidate and digest drift, absent pins, signature failure, a failed
promotion, lost responses and incorrect rollback receipts. The new job
checks out the workflow commit on main even when an image predates the
rehearsal tooling. Both requests are scoped to staging.

See the [protected staging procedure](../../docs/release-and-rollback.md#rehearse-signed-digests-in-staging).
The staging runner, signed artifacts, protected inputs, actual signature
verification and deployed recovery remain unverified. No workflow ran.
The checks do not qualify the canary or authorize a production release.
