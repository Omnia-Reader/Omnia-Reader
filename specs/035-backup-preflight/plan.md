# Implementation plan

Separate validation and preview preparation from applying the already
validated backup. Retain the validated data and current logical revision
within the prepared restore operation. Recheck that revision at confirmation
and preserve the existing atomic repository check at commit.

The settings UI presents the preview before restore. The existing direct
service import uses the same preparation and commit path. Add service and
browser regressions before enabling the UI, update restore journeys to
confirm explicitly, and record exact artifact evidence.
