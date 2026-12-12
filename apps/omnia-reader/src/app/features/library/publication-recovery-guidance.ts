import type { VariantAvailability } from '@omnia-reader/reader/domain';

const guidanceByCause = {
  missing:
    'The file is missing from this device. Restore a copy of the exact edition.',
  evicted:
    'This device no longer stores the file. Restore a copy of the exact edition.',
  inaccessible:
    'The app cannot access this file. Check storage permissions, then reopen the library.',
  incomplete:
    'The saved file is incomplete. Replace it with a complete copy of this edition.',
  'integrity-invalid':
    'The file failed its integrity check and was set aside. Replace it with a trusted copy of this edition.',
  unsupported:
    'The saved file could not be opened safely. Try the original file for this edition.',
  'malformed-reference':
    'The saved file location is damaged. Replace the file with a copy of this exact edition.',
} satisfies Record<
  Extract<VariantAvailability, { cause: string }>['cause'],
  string
>;

export function publicationRecoveryGuidance(
  availability: VariantAvailability | undefined,
): string {
  if (
    availability?.status === 'unavailable' ||
    availability?.status === 'quarantined'
  ) {
    return guidanceByCause[availability.cause];
  }
  return '';
}
