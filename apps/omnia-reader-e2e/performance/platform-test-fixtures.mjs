import { attachProfileSetDigest } from './performance-contract.mjs';
import { PLATFORM_PROFILE_IDS } from './platform-contract.mjs';
import {
  BRANCH_IDS,
  COUNTER_IDS,
  DISTRIBUTION_IDS,
  profileSetFixture,
} from './test-fixtures.mjs';

export function profileSetV1Fixture() {
  return profileSetFixture();
}

export function profileSetV2Fixture() {
  const v1 = profileSetFixture();
  return attachProfileSetDigest({
    ...v1,
    schemaVersion: 2,
    profileSetId: 'multi-format-performance-v2',
    measurement: {
      ...v1.measurement,
      branchIds: [...BRANCH_IDS],
      distributionIds: [...DISTRIBUTION_IDS],
      zeroToleranceCounters: [...COUNTER_IDS],
    },
    profiles: PLATFORM_PROFILE_IDS[2].map((id) => ({
      id,
      platform: id.replace(/-v2$/, ''),
      driver: `run-${id.replace(/-v2$/, '')}`,
      qualification: 'complete',
      unresolvedRequirements: [],
      requirements: {
        ...(id === 'packaged-desktop-v2'
          ? {
              'artifact.kind': 'linux-appimage',
              'artifact.sha256': 'sha256:' + 'e'.repeat(64),
              'artifact.sizeBytes': 16_020_112,
              'runtime.tauriDriverVersion': '2.0.5',
              'runtime.tauriDriverSha256': 'sha256:' + 'f'.repeat(64),
              'runtime.tauriDriverSizeBytes': 1_234_567,
              'runtime.nativeDriverVersion': '2.52.3',
              'runtime.nativeDriverSha256': 'sha256:' + 'a'.repeat(64),
              'runtime.nativeDriverSizeBytes': 1_729_000,
            }
          : {}),
        'dataset.recipeDigest': v1.dataset.recipeDigest,
        'environment.profileMarker': id,
        'source.nodeVersion': 'v26.5.0',
        'source.packageLockSha256': `sha256:${'b'.repeat(64)}`,
      },
    })),
  });
}
