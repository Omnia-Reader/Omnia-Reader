import { execFile } from 'node:child_process';
import { resolve, sep } from 'node:path';
import { promisify } from 'node:util';
import { chromium, type BrowserContext, type TestInfo } from '@playwright/test';

const execute = promisify(execFile);

export interface BrowserProcessIdentity {
  readonly pid: number;
  readonly parentPid: number;
  readonly pgid: number;
  readonly sid: number;
}

export function assertOwnedBrowserProcess(
  observed: BrowserProcessIdentity,
  expectedPid: number,
  workerPid: number,
): void {
  const identifiers = [...Object.values(observed), expectedPid, workerPid];
  if (
    identifiers.some(
      (value) =>
        !Number.isSafeInteger(value) || value <= 1 || value > 0x7fffffff,
    ) ||
    observed.pid !== expectedPid ||
    observed.pid === workerPid ||
    observed.parentPid !== workerPid ||
    observed.pgid !== expectedPid ||
    observed.sid !== expectedPid
  ) {
    throw new Error(
      'Refusing termination: browser ownership or process-group isolation is unverified',
    );
  }
}

async function identifyBrowser(context: BrowserContext) {
  const browser = context.browser();
  if (!browser) throw new Error('The owned Chromium context has no browser');
  const cdp = await browser.newBrowserCDPSession();
  try {
    const result = await cdp.send('SystemInfo.getProcessInfo');
    const browserProcesses = result.processInfo.filter(
      ({ type }) => type === 'browser',
    );
    const processInfo = browserProcesses[0];
    if (browserProcesses.length !== 1 || !processInfo) {
      throw new Error('Expected exactly one process for the owned browser');
    }
    const pid = processInfo.id;
    if (!Number.isSafeInteger(pid) || pid <= 1 || pid === process.pid) {
      throw new Error('Refusing an unsafe browser process identity');
    }
    const { stdout } = await execute(
      'ps',
      ['-o', 'pid=,ppid=,pgid=,sid=', '-p', String(pid)],
      { encoding: 'utf8', timeout: 5000, maxBuffer: 4096 },
    );
    const fields = stdout.trim().split(/\s+/);
    const observed = {
      pid: Number(fields[0]),
      parentPid: Number(fields[1]),
      pgid: Number(fields[2]),
      sid: Number(fields[3]),
    };
    assertOwnedBrowserProcess(observed, pid, process.pid);
    return Object.freeze({ ...observed, browserVersion: browser.version() });
  } finally {
    await cdp.detach();
  }
}

/** Owns only the persistent browser launched here beneath this test's output. */
export async function launchOwnedChromiumProfile(
  testInfo: Pick<TestInfo, 'outputPath' | 'outputDir'>,
  baseURL: string,
) {
  if (process.platform !== 'linux')
    throw new Error('Actual process termination is Linux-only');
  const url = new URL(baseURL);
  if (
    !['http:', 'https:'].includes(url.protocol) ||
    !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  ) {
    throw new Error('Crash acceptance requires an isolated loopback preview');
  }
  const profile = resolve(testInfo.outputPath('chromium-crash-profile'));
  if (!profile.startsWith(resolve(testInfo.outputDir) + sep)) {
    throw new Error('The crash profile must belong to this test output');
  }
  const executablePath = process.env['PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'];
  const context = await chromium.launchPersistentContext(profile, {
    baseURL,
    headless: true,
    serviceWorkers: 'block',
    ...(executablePath ? { executablePath } : {}),
  });
  let terminated = false;
  try {
    const identity = await identifyBrowser(context);
    return {
      context,
      identity,
      profile,
      async terminate() {
        if (terminated)
          throw new Error('The owned browser was already terminated');
        const current = await identifyBrowser(context);
        if (current.pid !== identity.pid)
          throw new Error('The owned browser identity changed');
        const browser = context.browser();
        if (!browser) throw new Error('The owned browser is unavailable');
        await new Promise<void>((resolveDisconnected, reject) => {
          const disconnected = () => {
            clearTimeout(timeout);
            resolveDisconnected();
          };
          const timeout = setTimeout(() => {
            browser.removeListener('disconnected', disconnected);
            reject(new Error('The signalled browser did not disconnect'));
          }, 10_000);
          browser.once('disconnected', disconnected);
          try {
            process.kill(-identity.pgid, 'SIGKILL');
            terminated = true;
          } catch (error) {
            clearTimeout(timeout);
            browser.removeListener('disconnected', disconnected);
            reject(error);
          }
        });
        return {
          ...identity,
          signal: 'SIGKILL' as const,
          connectedAfter: browser.isConnected(),
        };
      },
      async close() {
        try {
          await context.close();
        } catch (error) {
          if (!terminated) throw error;
        }
      },
    };
  } catch (error) {
    await context.close();
    throw error;
  }
}
