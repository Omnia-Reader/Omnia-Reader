import { defineConfig, devices } from '@playwright/test';
import { nxE2EPreset } from '@nx/playwright/preset';
import { workspaceRoot } from '@nx/devkit';

// For CI, you may want to set BASE_URL to the deployed application.
const isolatedSmoke = process.env['OMNIA_PLAYWRIGHT_SMOKE'] === '1';
const baseURL = isolatedSmoke
  ? 'http://localhost:4301'
  : process.env['BASE_URL'] || 'http://localhost:4200';
const chromiumExecutablePath =
  process.env['PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'];
const webkitExecutablePath = process.env['PLAYWRIGHT_WEBKIT_EXECUTABLE_PATH'];
const firefoxE2EEnabled = process.env['FIREFOX_E2E'] === '1';
const mobileE2EEnabled = process.env['MOBILE_E2E'] === '1';
const liveGitHubE2EEnabled = process.env['LIVE_GITHUB_SYNC_E2E'] === '1';

/**
 * Read environment variables from file.
 * https://github.com/motdotla/dotenv
 */
// require('dotenv').config();

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  ...nxE2EPreset(__filename, { testDir: './src' }),
  testIgnore: '**/*.spec.mjs',
  // Local Playwright and Nx runs use the four physical cores available on the
  // development machine. CI overrides this with one worker per shard. Firefox
  // is temporarily opt-in through FIREFOX_E2E=1.
  fullyParallel: false,
  workers: process.env['CI'] ? 1 : 4,
  timeout: 60_000,
  // PDF.js canvas work and EPUB iframe population can exceed Playwright's
  // five-second assertion default in WebKit when the full browser matrix is
  // running. Keep the assertion budget below the test deadline so a genuine
  // renderer stall still fails with a focused locator error.
  expect: {
    timeout: 20_000,
  },
  webServer: liveGitHubE2EEnabled
    ? undefined
    : {
        command: isolatedSmoke
          ? 'node tools/serve-built-app.mjs dist/apps/omnia-reader-smoke/browser 4301'
          : 'node tools/serve-built-app.mjs dist/apps/omnia-reader/browser 4200',
        cwd: workspaceRoot,
        url: baseURL,
        reuseExistingServer: !isolatedSmoke && !process.env['CI'],
      },
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    baseURL,
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        launchOptions: chromiumExecutablePath
          ? { executablePath: chromiumExecutablePath }
          : undefined,
      },
    },

    ...(firefoxE2EEnabled
      ? [
          {
            name: 'firefox',
            use: { ...devices['Desktop Firefox'] },
          },
        ]
      : []),

    {
      name: 'webkit',
      use: {
        ...devices['Desktop Safari'],
        launchOptions: webkitExecutablePath
          ? { executablePath: webkitExecutablePath }
          : undefined,
      },
    },

    ...(mobileE2EEnabled
      ? [
          {
            name: 'mobile-chromium',
            testMatch: [
              '**/reader-smoke.spec.ts',
              '**/library-navigation.spec.ts',
            ],
            use: { ...devices['Pixel 5'] },
          },
          {
            name: 'mobile-webkit',
            testMatch: [
              '**/reader-smoke.spec.ts',
              '**/library-navigation.spec.ts',
            ],
            use: { ...devices['iPhone 12'] },
          },
        ]
      : []),

    // Uncomment for branded browsers
    /* {
      name: 'Microsoft Edge',
      use: { ...devices['Desktop Edge'], channel: 'msedge' },
    },
    {
      name: 'Google Chrome',
      use: { ...devices['Desktop Chrome'], channel: 'chrome' },
    } */
  ],
});
