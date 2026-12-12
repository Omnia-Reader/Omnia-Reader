# Initial bundle follow-up to the dependency refresh

Scope: sprint issue #19, within the approved first-release reliability work.
The existing dependency refresh history remains in plan.md.

## User outcome

Opening the library should not eagerly load the backup implementation used only
by Settings. Backup export/restore and reader startup must retain their current
behavior, security checks, and offline support.

## Requirements and acceptance

- Attribute the production initial bundle before changing code.
- Keep backup code in the existing data-access project, expose it through a
  dedicated public backup entrypoint, and update every repository consumer.
- Preserve archive schemas, validation, atomic restore, injection scope, and
  public UI. Do not change dependencies or increase bundle budgets.
- Demonstrate a smaller initial bundle using the same build configuration and
  compiler attribution; state any remaining budget warning.
- Verify application/data-access unit tests and lint, EPUB/PDF startup,
  clean-profile exported-archive restoration, and PWA offline behavior.
- Distinguish local evidence from hosted and native/device/provider acceptance.

This scope does not promise to eliminate the entire initial warning or alter
provider maturity. Other dependency groups remain separate work.

## Sprint T092–T097: independent dependency and artifact reviews

Evaluate renderer, archive, tooling, native/WebDriver and MEGA bridge groups
independently. Record exact locked/current versions and compatibility decisions
from current primary sources and actual applicable contracts. Keep source and
artifact provenance separate; private candidate overrides are evaluation inputs,
not changes to the development lockfile. Preserve locators, accessibility,
offline behavior, schemas 1–4, malformed-input rejection, cancellation and
bounded streaming. Add missing malformed-archive tests at the repository boundary.

Select updates only after their own gates pass. Preserve existing pins when
stable compatibility fails, with reproducible resolver evidence. Review and scan
exact native/bridge artifacts before signing; unavailable release/staging/runtime
gates stay pending. Do not infer cross-platform/provider promotion from local
unit tests, source SBOMs, package metadata or debug artifacts.
