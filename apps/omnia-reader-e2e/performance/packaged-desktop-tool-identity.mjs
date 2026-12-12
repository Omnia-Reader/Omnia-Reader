import { createHash } from 'node:crypto';
import { constants } from 'node:fs';
import { lstat, open, realpath } from 'node:fs/promises';
import { isAbsolute, join } from 'node:path';
import {
  EvidenceValidationError,
  assertPackagedDriverIdentity,
} from './performance-contract.mjs';

// The caller owns the AppImage's private temporary directory. Its cleanup
// removes the driver too, including partial copies when setup fails.
export async function preparePackagedDesktopDriver({
  sourcePath,
  ownedRoot,
  requirements,
  kind = 'tauriDriver',
}) {
  if (kind !== 'tauriDriver' && kind !== 'nativeDriver')
    throw new EvidenceValidationError('unknown packaged driver', 'kind');
  const label = kind === 'tauriDriver' ? 'tauri-driver' : 'WebKitWebDriver';
  const expected = assertPackagedDriverIdentity(
    requirements,
    'runtime.' + kind,
    '',
  );
  const root = await lstat(ownedRoot);
  if (
    !root.isDirectory() ||
    (root.mode & 0o077) !== 0 ||
    (await realpath(ownedRoot)) !== ownedRoot
  ) {
    throw new EvidenceValidationError(
      'must be a private real directory',
      'ownedRoot',
    );
  }
  const path = join(ownedRoot, label);
  const destination = await open(path, 'wx', 0o500);
  try {
    await verifyPackagedExecutable(
      sourcePath,
      expected,
      label + ' source',
      destination,
    );
  } finally {
    await destination.close();
  }
  return {
    path,
    async capture() {
      const actual = await verifyPackagedExecutable(path, expected, label);
      // Released builds of both drivers reject --version. Only the exact bytes
      // reviewed under this version in the committed profile can attest it.
      return {
        [kind + 'Version']: expected.version,
        [kind + 'Sha256']: actual.sha256,
        [kind + 'SizeBytes']: actual.sizeBytes,
      };
    },
  };
}

export async function verifyPackagedExecutable(
  path,
  expected,
  label,
  destination,
) {
  const initial = await lstat(path, { bigint: true });
  if (
    !isAbsolute(path) ||
    !initial.isFile() ||
    (initial.mode & 0o111n) === 0n ||
    (await realpath(path)) !== path
  ) {
    throw new EvidenceValidationError(
      'must be a real executable without symbolic links',
      label,
    );
  }
  if (initial.size !== BigInt(expected.sizeBytes)) {
    throw new EvidenceValidationError('executable size does not match', label);
  }
  const source = await open(
    path,
    constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK,
  );
  try {
    const assertUnchanged = (stats) => {
      if (
        !stats.isFile() ||
        ['dev', 'ino', 'size', 'mtimeNs', 'ctimeNs'].some(
          (key) => initial[key] !== stats[key],
        )
      ) {
        throw new EvidenceValidationError(
          'executable changed during verification',
          label,
        );
      }
    };
    assertUnchanged(await source.stat({ bigint: true }));
    const digest = createHash('sha256');
    const buffer = Buffer.allocUnsafe(1024 * 1024);
    let sizeBytes = 0;
    while (sizeBytes < expected.sizeBytes) {
      const length = Math.min(buffer.length, expected.sizeBytes - sizeBytes);
      const { bytesRead } = await source.read(buffer, 0, length, sizeBytes);
      if (!bytesRead)
        throw new EvidenceValidationError('executable ended early', label);
      const chunk = buffer.subarray(0, bytesRead);
      digest.update(chunk);
      if (destination) await destination.writeFile(chunk);
      sizeBytes += bytesRead;
    }
    const sha256 = 'sha256:' + digest.digest('hex');
    if (sha256 !== expected.sha256) {
      throw new EvidenceValidationError(
        'executable digest does not match',
        label,
      );
    }
    assertUnchanged(await source.stat({ bigint: true }));
    assertUnchanged(await lstat(path, { bigint: true }));
    return { sha256, sizeBytes };
  } finally {
    await source.close();
  }
}
