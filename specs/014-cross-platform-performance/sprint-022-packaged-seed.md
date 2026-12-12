# Packaged Linux library preparation

Refs #90. On 2026-12-12, a private WebKitWebDriver session controlled the
unsigned Linux x64 AppImage from baad5ff9da1078ec2bb1c4d3a2c092bc256bce48
([Verify 49018858229](https://github.com/Omnia-Reader/Omnia-Reader/actions/runs/49018858229)).
The application matched its provenance and SHA-256
`2991ff2006abff33df01c91fab2bbe50a30c9f1c08b0f9e5e51b7888cc465a72`.
The original application process and both staged driver identities survived
the entire journey. Cleanup checks passed for the endpoints and application
process. The temporary root was removed.

## Observations

The initial transport check measured JSON arguments alone for the default
50-book batches at 276,324 to 331,273 bytes. Branch setup required 320,772
bytes. WebDriver accepts at most 65,536 bytes including the script and
request envelope. The packaged adapter keeps the original bound by using
seven books per batch and one branch per command. The branches have
disjoint ordinals. Any failure discards the disposable run.

The seeded database matched 1,000 logical books, 2,000 exact variants and
500 logical changes. The frozen workload digest was
`sha256:3b96ae12de176f7a74f055564362589ba05bfe4ebcfe4d42b58dded772577ee3`.
After preparing the branch fixtures and performing a WebDriver refresh, the
rendered count and card count both reached 1,040. Filtering by the title at
ordinal 900 produced a single matching card with identity
`logical:sha256:2a9659d18a58a68ef8df8706f784f54784a84b5359510343d014d9f17891cad5`.

The isolated desktop logged portal fallbacks, unavailable PipeWire and
keyring socket warnings. Xvfb reported a missing authority file during
shutdown. No account or provider was used. This supplemental check did
not exercise credential persistence, the fourteen management actions or
the five timing distributions. T032 and T047 remain open.

## Reproduction

Use Node 26.15.0, installed locked dependencies and the cached Playwright
Chromium. From the repository root run the following checks.

```bash
node --test apps/omnia-reader-e2e/performance/{management-automation,management-dataset,packaged-desktop-files,packaged-desktop-seed,packaged-desktop-spike,run-packaged-desktop}.spec.mjs
node node_modules/.bin/nx lint omnia-reader-e2e --skip-nx-cache --outputStyle=static
```

The focused suite passed 25 tests. The one skipped test requires a live
AppImage and passed separately with the following setup. Follow the
[packaged file probe](sprint-022-packaged-files.md#verification) for the
exact staged executables and isolated Xvfb and D-Bus launcher. In its
Node command make these substitutions before running it.

- Replace `for (const phase of ['export','restore'])` with
  `for (const phase of ['seed'])`.
- Use ports 42476 and 42477 in place of 42474 and 42475, respectively.

The phase selects a new private profile with no imported books. The
existing launcher verifies executable and lockfile hashes before starting
the probe and checks the binaries again after the probe exits.
