import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { firefox } from '@playwright/test';

export function verifyFirefox({
  executablePath = firefox.executablePath(),
  exists = existsSync,
  run = spawnSync,
  log = console.log,
} = {}) {
  if (!executablePath || !exists(executablePath)) {
    log(
      'Firefox critical subset unavailable: the matching Playwright binary is not installed. ' +
        'Run npx playwright install --with-deps firefox, then npm run verify:local.',
    );
    return 0;
  }
  log('Running the critical Firefox reader and library subset.');
  const result = run(
    process.execPath,
    [
      fileURLToPath(
        new URL('../node_modules/@playwright/test/cli.js', import.meta.url),
      ),
      'test',
      '--config',
      'apps/omnia-reader-e2e/playwright.config.ts',
      '--project=firefox',
      '--workers=1',
      '--retries=0',
      '--trace=retain-on-failure',
      'reader-smoke.spec.ts',
      'library-navigation.spec.ts',
    ],
    {
      cwd: fileURLToPath(new URL('../', import.meta.url)),
      env: { ...process.env, FIREFOX_E2E: '1', PLAYWRIGHT_HTML_OPEN: 'never' },
      stdio: 'inherit',
    },
  );
  if (result.error) throw result.error;
  return result.status ?? 1;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
)
  process.exitCode = verifyFirefox();
