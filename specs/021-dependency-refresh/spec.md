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
