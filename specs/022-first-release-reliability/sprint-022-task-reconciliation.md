# Spec Kit evidence reconciliation for #99

This audit uses the published source tree at
`d11b397da33614369e9b0663e22f272374c53704`. The two later evidence commits
`2fef809` and `82d27e5` describe that same candidate. Counts below describe the
snapshot before reconciliation, not today's issue tracker. A checked task can
cover implementation while a separate acceptance task stays open.

## Reproduce the inventory

```bash
candidate=d11b397da33614369e9b0663e22f272374c53704
git ls-tree -r --name-only "$candidate" specs | grep '/tasks.md$' |
while read -r path; do
  git show "$candidate:$path" | grep '^-[ ]\[ \] ' | sed "s|^|$path |"
done
```

Counting only lines starting with `- [ ] ` yields 122 entries in six files.
This includes unnumbered follow-ups and the sprint index. It does not imply
122 distinct GitHub issues. The new dependency evaluations in Spec 021 were
added after the snapshot in `1168f06`.

| Spec | Open at snapshot | Disposition                                                                                                                                                                 |
| ---- | ---------------: | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 001  |               61 | T058, T060 and T085 have scoped evidence below. Keep the remaining 58 open.                                                                                                 |
| 014  |               19 | Two unnumbered resource checks have [#89 observations](../014-cross-platform-performance/sprint-022-resource-profile.md) in `82d27e5`. Keep the 17 numbered gates separate. |
| 015  |               11 | T087 has Linux evidence. Ten broader or independent gates remain.                                                                                                           |
| 020  |                1 | [Hosted retry artifact](../020-dev-verification/sprint-022-hosted-reproduction.md) verified in `2fef809`.                                                                   |
| 022  |               29 | Each sprint item follows its own issue and receipt. This audit alone only resolves the reconciliation work.                                                                 |
| 034  |                1 | Manual assistive-technology acceptance remains outstanding.                                                                                                                 |

## Evidence supporting scoped closure

- **001 T058.** Recovery and per-edition operations in
  `046c076a2b166621048038dba1a9935c62f7ba98` and post-commit handoff in
  `ba638e2968b03a411aae6dcd14457ef30e4f9232` cover membership mutation,
  cancellation, exact-source replacement, remote descriptor eligibility and
  individual exports. The association service waits for repository success
  before publishing membership changes. Source repair does not create a new
  membership. The [repair journey](../001-multi-format-books/quota-repair-verification.md)
  at `97261266ad01ec15704871e813489d5361efd1c4` reopens a repaired PDF after
  restarting the same profile.
- **001 T060.** The library page and view tests at the snapshot cover
  badge order, independently rounded progress, preferred and fallback opens,
  pending and unavailable formats, recovery eligibility, cancellation and
  export. The [keyboard journey](../001-multi-format-books/keyboard-format-verification.md)
  recorded in `26fbdb61add23bf3ace87180e5b6899ae170d9f4` used the production
  preview from `0d83ab082811384d710c7ebecacf480b154bc874` to check keyboard handling and
  exact PDF export alongside the sibling edition. This covers the UI wiring.
  The exhaustive recovery matrix and manual accessibility checks remain open.
- **001 T085.** [Hosted verification job 150753960384](https://github.com/Omnia-Reader/Omnia-Reader/actions/runs/49012194153/job/150753960384)
  at the snapshot passed both `library-data-access:test` and `omnia-reader:test`
  and lint for `library-data-access`, `omnia-reader` and `omnia-reader-e2e`.
  The job ran those targets in the broader commands below. The earlier
  [backup preflight receipt](../035-backup-preflight/verification.md) at
  `b65601b09fc5c2435696eb58d9e7e3583335c3a8` also records 84 data-access and
  224 application tests, lint and 30 browser cases. Those counts belong to
  the earlier revision.
- **015 T087.** The [Linux lifecycle receipt](../015-sync-stability/sprint-022-native-linux-evidence.md)
  identifies harness `b59bd44ede8a29a859fc2c301a20c7b66512373b` and the
  extracted debug Debian package with SHA-256
  `0e87778e831634c4a435339707a2fd2806cd7ecd0bd0899928181a291964827a`.
  The test uses a synthetic HTTPS fixture, verifies exact PDF bytes in a fresh
  profile and checks page two, progress and note recovery after a hard kill.
  GitHub job `150391184664` at
  `01cb0c1c7816e8acd1ba0231e5b6ffcebe7f7be3` independently passed the
  native desktop lifecycle step. This does not qualify a signed release or
  a credentialed provider.

```bash
nx run-many -t test -p omnia-reader reader-domain reader-core reader-epub reader-pdf library-data-access platform
nx run-many -t lint -p omnia-reader omnia-reader-e2e reader-domain reader-core reader-epub reader-pdf library-data-access platform
gh api repos/Omnia-Reader/Omnia-Reader/actions/jobs/150753960384/logs
gh api repos/Omnia-Reader/Omnia-Reader/actions/jobs/150391184664
```

## Remaining evidence boundaries

### Spec 001

- T020–T022, T032–T034 and T042–T056 require the specified regression cases
  and combinations. Passing suites do not reconstruct a failing baseline.
  For T046–T055 and T066–T069, reconcile the earlier change/checkpoint
  design with T121's logical state file before judging equivalence.
- T030–T031, T041, T076–T079, T086 and T093–T094 require the named browser
  commands, combinations and assertions. Focused Playwright runs establish
  only the journeys they exercised.
- T080–T084 need the full schema-4 cases, staged content validation, health
  derivation and a differentiable, wrapped multi-conflict report through
  corrected retry. Digest and size checks, individual conflict tests and a
  single-conflict browser retry do not demonstrate all of these together.
- T095–T096 and T107 require before/after assertions for 48 recovery rows and
  14 compatibility rows. T132 records inventory cardinality. A list of IDs
  cannot establish execution, and the six post-commit crash rows cover a
  subset.
- T099, T101 and T104–T106 require reviewed platform identities and primary
  workloads. T111–T115 require the participant protocol, credentialed provider
  migration, release packages, physical device and assistive-technology matrix.
- T116–T120 depend on final scope, review, documentation decisions and
  repository-wide verification. Formatting the changed files is a narrower
  check.

### Specs 014, 015 and 020

- **014 T022, T032–T047.** The desktop reader resource sample records two
  warmups and ten measured cycles per format. It cannot certify mobile Chrome,
  a packaged desktop driver, Android instrumentation, four-platform aggregation
  or the final review.
- **015 T038, T040, T088, T090–T095 and T074.** Preserve Windows and Apple
  Silicon runtime gates, deferred Android work, packaged coverage, Redis,
  provider credentials and protected HTTPS staging. Keep dependent aggregate,
  mandatory evidence and promotion checks open until prerequisites pass.
- **020 trace retention.** Chromium artifact `16633720055` contains the first
  failed legacy EPUB attempt in run `49012194153`. The retry passed.
  Retaining the trace satisfies the upload check while the intermittent panel
  dismissal and any zero-retry criterion remain separate.
