# Large archive desktop observation for #76

Measure the default browser download fallback and restore from a local
file into a separate empty Chromium context. Use four distinct EPUBs
with 32 MiB of stored binary padding each. Check the original and restored
publication hashes and lengths against generated inputs. Measure wall
time, including archive preview and confirmation on restore, and sample
renderer JavaScript heap without forcing garbage collection. Keep the
archive in the temporary browser profile. These observations exclude
worker and browser-process memory and do not set a performance budget.
The constrained Android portion is deferred.

## Desktop run

The [raw observation](sprint-022-large-backup.json) comes from Linux x64,
Node 26.15.0, Playwright 1.66, Chromium 160.0.8195.19 and the clean
[production build](sprint-022-resource-profile.md) for
d11b397da33614369e9b0663e22f272374c53704. The manifest SHA-256 was
`e0f44f763bf97c7e4cc41146ee347895bc53da8cc8b2edd0253a79fde09de1c5`.

The test passed on the first attempt. All four 33,601,386-byte publications
matched before export and after restore. The archive was 134,427,264 bytes.

| Phase   | Wall time | Samples | Initial heap bytes | Highest observed bytes | Final heap bytes |
| ------- | --------: | ------: | -----------------: | ---------------------: | ---------------: |
| Export  |  36.389 s |     144 |        186,904,500 |            191,624,680 |      186,960,232 |
| Restore |  36.293 s |     136 |          6,469,884 |              7,314,360 |        6,369,816 |

The source context had just imported and read the files for hashing. The
restore context started empty. Sampling every 250 ms plus protocol latency
can miss short peaks. Concurrent builds and tests put heavy load on this
host. Use these numbers only as a functional observation. Fresh random
padding changes publication digests across runs.

```bash
node node_modules/.bin/nx lint omnia-reader-e2e --outputStyle=static
node tools/serve-built-app.mjs dist/apps/omnia-reader-resource-candidate/browser 4499
# In another terminal
TMPDIR=/dev/shm LARGE_BACKUP_PROFILE=1 BASE_URL=http://localhost:4499 PLAYWRIGHT_JSON_OUTPUT_NAME=$PWD/dist/omnia76.json PLAYWRIGHT_BROWSERS_PATH=/tmp/omnia-playwright-166 PLAYWRIGHT_HTML_OPEN=never node node_modules/.bin/playwright test -c apps/omnia-reader-e2e/playwright.config.ts large-backup-profile.spec.ts --project=chromium --workers=1 --retries=0 --trace=off --output=dist/omnia76-results --reporter=line,json
```
