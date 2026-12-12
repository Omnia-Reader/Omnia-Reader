/* eslint-disable playwright/expect-expect -- Node tests assert through node:assert. */
/* eslint-disable playwright/no-conditional-in-test -- Live ownership and cleanup branches are the behavior under test. */

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { constants as fileConstants } from 'node:fs';
import { lstat, open, readdir, readlink, realpath } from 'node:fs/promises';
import { isAbsolute } from 'node:path';
import test from 'node:test';
import { connectExternalTauriAutomation } from './management-automation.mjs';
import {
  exercisePackagedLibrary,
  terminateOwnedProcessGroup,
} from './run-packaged-desktop.mjs';

const MAXIMUM_ARTIFACT_BYTES = 256 * 1024 * 1024;
const MAXIMUM_DIAGNOSTIC_BYTES = 32 * 1024;
const SERVER_WAIT_MS = 10_000;

const filePhase = Object.hasOwn(process.env, 'OMNIA_PACKAGED_FILE_PHASE');
const configuration = liveConfiguration();

test(
  'external WebDriver controls one exact unmodified release artifact',
  {
    skip: filePhase ? false : configuration.skipReason,
    timeout: filePhase ? 120_000 : 60_000,
  },
  async (context) => {
    const files = filePhase
      ? await import('./packaged-desktop-files.mjs')
      : undefined;
    if (files) {
      assert.equal(
        configuration.skipReason,
        undefined,
        'missing packaged file prerequisites',
      );
      await files.assertIsolatedFileSession();
    }
    const applicationBefore = await exactExecutableIdentity(
      configuration.application,
      'release application',
    );
    assert.deepEqual(
      await executablePids(configuration.application),
      [],
      'Refusing to attach while another exact release application is running',
    );
    const driverIdentities = () =>
      Promise.all([
        exactExecutableIdentity(configuration.tauriDriver, 'tauri-driver'),
        exactExecutableIdentity(configuration.nativeDriver, 'native WebDriver'),
      ]);
    const driversBefore = await driverIdentities();

    const nativeEndpoint = 'http://127.0.0.1:' + configuration.nativePort;
    assert.equal(
      await endpointAvailable(nativeEndpoint),
      false,
      'Refusing to attach to an existing native driver',
    );
    const endpoint = `http://127.0.0.1:${configuration.port}`;
    assert.equal(
      await endpointAvailable(endpoint),
      false,
      `Refusing to use an existing WebDriver endpoint at ${endpoint}`,
    );

    const diagnostics = boundedDiagnostics();
    const driver = spawn(
      configuration.tauriDriver,
      [
        '--port',
        String(configuration.port),
        '--native-port',
        String(configuration.nativePort),
        '--native-driver',
        configuration.nativeDriver,
      ],
      {
        detached: true,
        env: { ...process.env },
        stdio: ['ignore', 'pipe', 'pipe'],
      },
    );
    driver.stdout.on('data', diagnostics.append);
    driver.stderr.on('data', diagnostics.append);

    let failure;
    let automation;
    try {
      await waitForEndpoint(endpoint, driver);
      automation = await connectExternalTauriAutomation({
        endpoint,
        applicationPath: configuration.application,
      });
      assert.match(automation.sessionId, /^[0-9a-f-]{16,}$/i);
      await automation.assertLibraryReady();
      const applicationPids = await executablePids(configuration.application);
      assert.equal(
        applicationPids.length,
        1,
        `Expected one exact release application process, found ${applicationPids.length}`,
      );

      if (files && process.env.OMNIA_PACKAGED_FILE_PHASE === 'seed') {
        const { exercisePackagedSeed } = await import(
          './packaged-desktop-seed.mjs'
        );
        context.diagnostic(
          JSON.stringify(await exercisePackagedSeed(automation)),
        );
      } else if (files) {
        context.diagnostic(
          JSON.stringify(await files.exercisePackagedFiles(automation)),
        );
      } else {
        await exercisePackagedLibrary(automation);
      }
      assert.deepEqual(
        await executablePids(configuration.application),
        applicationPids,
        'The verified process must survive the semantic action',
      );
      const applicationAfter = await exactExecutableIdentity(
        configuration.application,
        'release application',
      );
      assert.deepEqual(
        applicationAfter,
        applicationBefore,
        'The release application changed while external WebDriver controlled it',
      );
      assert.deepEqual(await driverIdentities(), driversBefore);
      context.diagnostic(
        `controlled ${configuration.application} as pid ${applicationPids[0]} (${applicationBefore.size} bytes, sha256:${applicationBefore.sha256})`,
      );
    } catch (error) {
      failure = new Error(
        `${error instanceof Error ? error.message : String(error)}\nOwned driver diagnostics:\n${diagnostics.value()}`,
        { cause: error },
      );
    } finally {
      const cleanupErrors = [];
      await automation?.close().catch((error) => cleanupErrors.push(error));
      await terminateOwnedProcessGroup(driver).catch((error) =>
        cleanupErrors.push(error),
      );
      await waitForCleanup(
        endpoint,
        nativeEndpoint,
        configuration.application,
      ).catch((error) => cleanupErrors.push(error));
      if (cleanupErrors.length > 0) {
        const cleanupFailure = new AggregateError(
          cleanupErrors,
          'Owned packaged-desktop spike cleanup failed',
        );
        failure = failure
          ? new AggregateError(
              [failure, cleanupFailure],
              'Packaged-desktop spike and cleanup failed',
            )
          : cleanupFailure;
      }
    }
    if (failure) throw failure;
  },
);

function liveConfiguration() {
  const application = process.env['OMNIA_PACKAGED_DESKTOP_APPLICATION'];
  const tauriDriver = process.env['OMNIA_TAURI_DRIVER'];
  const nativeDriver = process.env['OMNIA_WEBKIT_WEBDRIVER'];
  const missing = [
    ['OMNIA_PACKAGED_DESKTOP_APPLICATION', application],
    ['OMNIA_TAURI_DRIVER', tauriDriver],
    ['OMNIA_WEBKIT_WEBDRIVER', nativeDriver],
  ]
    .filter(([, value]) => !value)
    .map(([name]) => name);
  const skipReason =
    process.platform !== 'linux'
      ? 'external Tauri WebDriver spike is supported only on Linux'
      : missing.length > 0
        ? `UNVERIFIED: set explicit live paths: ${missing.join(', ')}`
        : undefined;

  return {
    application,
    tauriDriver,
    nativeDriver,
    port: boundedPort(process.env['OMNIA_TAURI_DRIVER_PORT'], 4444),
    nativePort: boundedPort(process.env['OMNIA_WEBKIT_WEBDRIVER_PORT'], 4445),
    skipReason,
  };
}

function boundedPort(value, fallback) {
  const port = value === undefined ? fallback : Number(value);
  assert.ok(
    Number.isSafeInteger(port) && port >= 1024 && port <= 65_535,
    `Invalid unprivileged TCP port: ${String(value)}`,
  );
  return port;
}

async function exactExecutableIdentity(path, label) {
  assert.equal(typeof path, 'string', `${label} path is required`);
  assert.ok(isAbsolute(path), `${label} path must be absolute`);
  const pathBefore = await lstat(path);
  assert.ok(pathBefore.isFile(), `${label} must be a regular file`);
  assert.equal(
    await realpath(path),
    path,
    `${label} must not be a symbolic link`,
  );
  const handle = await open(
    path,
    fileConstants.O_RDONLY | fileConstants.O_NOFOLLOW,
  );
  const hash = createHash('sha256');
  let metadata;
  try {
    metadata = await handle.stat();
    assert.ok(metadata.isFile(), `${label} must be a regular file`);
    assert.ok(metadata.mode & 0o111, `${label} must be executable`);
    assert.ok(
      metadata.size > 0 && metadata.size <= MAXIMUM_ARTIFACT_BYTES,
      `${label} size is outside the bounded range`,
    );
    assert.equal(metadata.dev, pathBefore.dev, `${label} device changed`);
    assert.equal(metadata.ino, pathBefore.ino, `${label} inode changed`);
    for await (const chunk of handle.createReadStream({ autoClose: false })) {
      hash.update(chunk);
    }
  } finally {
    await handle.close().catch(() => undefined);
  }
  const pathAfter = await lstat(path);
  assert.equal(pathAfter.dev, metadata.dev, `${label} device changed`);
  assert.equal(pathAfter.ino, metadata.ino, `${label} inode changed`);
  assert.equal(pathAfter.size, metadata.size, `${label} size changed`);
  assert.equal(pathAfter.mtimeMs, metadata.mtimeMs, `${label} changed`);
  return {
    device: metadata.dev,
    inode: metadata.ino,
    mode: metadata.mode,
    size: metadata.size,
    modifiedMs: metadata.mtimeMs,
    sha256: hash.digest('hex'),
  };
}

async function waitForEndpoint(endpoint, child) {
  const deadline = Date.now() + SERVER_WAIT_MS;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(`tauri-driver exited before startup (${child.exitCode})`);
    }
    if (await endpointAvailable(endpoint)) return;
    await delay(100);
  }
  throw new Error(`Timed out waiting for owned tauri-driver at ${endpoint}`);
}

async function endpointAvailable(endpoint) {
  try {
    const response = await fetch(`${endpoint}/status`, {
      signal: AbortSignal.timeout(250),
    });
    return response.ok;
  } catch {
    return false;
  }
}

async function waitForCleanup(endpoint, nativeEndpoint, application) {
  const deadline = Date.now() + 5_000;
  do {
    if (
      !(await endpointAvailable(endpoint)) &&
      !(await endpointAvailable(nativeEndpoint)) &&
      (await executablePids(application)).length === 0
    ) {
      return;
    }
    await delay(100);
  } while (Date.now() < deadline);
  throw new Error(
    `Owned cleanup left endpoint=${await endpointAvailable(endpoint)} applicationPids=${JSON.stringify(await executablePids(application))}`,
  );
}

async function executablePids(executable) {
  const entries = await readdir('/proc');
  assert.ok(entries.length <= 65_536, 'Process table exceeds the bounded scan');
  const pids = [];
  for (const entry of entries) {
    if (!/^\d+$/.test(entry)) continue;
    try {
      if ((await readlink(`/proc/${entry}/exe`)) === executable) {
        pids.push(Number(entry));
      }
    } catch (error) {
      if (
        !error ||
        typeof error !== 'object' ||
        !['EACCES', 'ENOENT', 'EPERM'].includes(error.code)
      ) {
        throw error;
      }
    }
  }
  return pids.sort((left, right) => left - right);
}

function boundedDiagnostics() {
  let output = '';
  return {
    append(chunk) {
      output = `${output}${String(chunk)}`.slice(-MAXIMUM_DIAGNOSTIC_BYTES);
    },
    value() {
      return output.trim() || '(no output)';
    },
  };
}

function delay(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}
