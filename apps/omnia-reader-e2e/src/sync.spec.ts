import { libraryFormatAction } from './library-format-menu';
import { expect, test, type Page } from '@playwright/test';
import { createPdfFixture } from './publication-fixtures';
import {
  assertClosedMatrix,
  canonicalInventoryFields,
  compatibilityMatrixRows,
  recoveryMatrixRows,
  rowsOwnedBy,
} from './recovery-compatibility-matrix';
import { SimulatedSyncGateway } from './simulated-sync-gateway';
import {
  canonicalRecoveryInventory,
  clearStoredPublicationBinaries,
  inventoryWithoutAvailability,
} from './canonical-recovery-inventory';
import {
  importSyncPublication,
  monitorSyncBrowserFailures,
  selectSyncProvider,
} from './sync-test-helpers';

// Browser routing is the provider boundary in this suite. A production service
// worker must not satisfy `/api/sync/**` before the simulated gateway sees it.
test.use({ serviceWorkers: 'block' });

test('keeps connected sync settings minimal and keyboard accessible', async ({
  context,
  page,
}) => {
  await new SimulatedSyncGateway('git').install(context);
  await page.goto('/settings/sync');
  await selectSyncProvider(page, /^Git \+ LFS/);
  await page.reload();
  const toggle = page.getByTestId('connection-settings-toggle');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByTestId('sync-provider-git')).toBeHidden();
  await expect(
    page.getByRole('button', { name: 'Sync books and progress' }),
  ).toBeVisible();
  await page.screenshot({
    path: test.info().outputPath('minimal-sync-desktop.png'),
    fullPage: true,
  });
  await page.setViewportSize({ width: 360, height: 800 });
  await page.reload();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await page.screenshot({
    path: test.info().outputPath('minimal-sync-mobile.png'),
    fullPage: true,
    animations: 'disabled',
  });
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('sync-provider-git')).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('sync-provider-git')).toBeHidden();
  await expect(toggle).toBeFocused();
  await page.getByRole('button', { name: 'Sync books and progress' }).click();
  await expect(page.getByRole('status')).toContainText('Sync complete:');
  const details = page.getByTestId('last-sync-result');
  await expect(details.locator('dl')).toBeHidden();
  await details.locator('summary').focus();
  await page.keyboard.press('Enter');
  await expect(details.locator('dl')).toBeVisible();
});

test('records all interrupted-transfer recovery and logical sync compatibility rows', async () => {
  assertClosedMatrix(compatibilityMatrixRows, 14);
  const recoveryRows = rowsOwnedBy(recoveryMatrixRows, 'sync');
  const compatibilityRows = rowsOwnedBy(compatibilityMatrixRows, 'sync');
  expect(recoveryRows).toHaveLength(12);
  expect(
    recoveryRows.filter(
      ({ recoveryPoint }) => recoveryPoint === 'interrupted-upload',
    ),
  ).toHaveLength(6);
  expect(
    recoveryRows.filter(
      ({ recoveryPoint }) => recoveryPoint === 'interrupted-download',
    ),
  ).toHaveLength(6);
  expect(compatibilityRows).toHaveLength(7);
  expect(
    compatibilityRows.every(
      ({ providers }) => providers?.join(',') === 'git,mega',
    ),
  ).toBe(true);
});

test('keeps synchronization status and setup one click from the app toolbar', async ({
  page,
}) => {
  await page.goto('/library');

  const syncStatus = page.getByTestId('global-sync-status');
  await expect(syncStatus).toHaveAttribute(
    'aria-label',
    /Set up sync\..*View sync details\./,
  );
  await expect(syncStatus).toHaveAttribute(
    'title',
    /Set up Git synchronization/,
  );

  await syncStatus.click();
  await expect(page).toHaveURL('/settings/sync');
});

test('offers GitHub App installation before account authorization', async ({
  context,
  page,
}) => {
  const gateway = new SimulatedSyncGateway('git', { authenticated: false });
  await gateway.install(context);

  await page.goto('/settings/sync');
  await page.getByRole('button', { name: /^Git \+ LFS/ }).click();

  await expect(
    page.getByRole('link', { name: '1. Install or manage GitHub App' }),
  ).toHaveAttribute(
    'href',
    'https://github.test/apps/omnia-reader/installations/new',
  );
  await expect(
    page.getByRole('button', { name: '2. Authorize GitHub account' }),
  ).toBeEnabled();
});

test('returns a cancelled GitHub authorization to Sync Settings', async ({
  page,
}) => {
  await page.goto('/settings/sync?syncAuth=github-denied');

  await expect(page.getByRole('alert')).toContainText(
    'GitHub authorization was cancelled. Your local library is unchanged.',
  );
  await expect(page).toHaveURL('/settings/sync');
});

test('creates and selects a private GitHub synchronization repository', async ({
  context,
  page,
}) => {
  const gateway = new SimulatedSyncGateway('git', {
    existingGitRepository: false,
  });
  await gateway.install(context);

  await page.goto('/settings/sync');
  await page.getByRole('button', { name: /^Git \+ LFS/ }).click();
  await expect(page.getByText('Connected to GitHub as')).toBeVisible();
  await page
    .getByRole('textbox', { name: 'Repository name' })
    .fill('omnia-reader-private');
  await page.getByRole('button', { name: 'Create private repository' }).click();

  await expect(
    page.getByText(
      'Created and selected private repository omnia-e2e/omnia-reader-private',
      { exact: false },
    ),
  ).toBeVisible();
  await page.getByTestId('connection-settings-toggle').click();
  await expect(page.locator('select').first()).toHaveValue('2');
  await expect(
    page.getByRole('heading', { name: 'Create a sync repository' }),
  ).toHaveCount(0);
  await expect(
    page.getByRole('link', { name: 'Manage repository access' }),
  ).toBeVisible();
});

test('restores GitHub setup and presents it consistently across Settings and the toolbar', async ({
  context,
  page,
}) => {
  const gateway = new SimulatedSyncGateway('git', {
    selectedGitRepository: false,
  });
  await gateway.install(context);

  await page.goto('/settings/sync');
  await page.getByRole('button', { name: /^Git \+ LFS/ }).click();

  await page.getByTestId('connection-settings-toggle').click();
  await expect(
    page.getByRole('link', { name: 'Open repository' }),
  ).toHaveAttribute('href', 'https://github.com/omnia-reader/e2e-library');
  await expect(page.getByText('Connected to GitHub as')).toBeVisible();
  await expect(page.locator('select').first()).toHaveValue('1');

  await page.goto('/settings');
  await expect(page.getByTestId('sync-connection-summary')).toContainText(
    'GitHub is connected as omnia-e2e',
  );
  await expect(page.getByTestId('sync-connection-summary')).toContainText(
    'omnia-reader/e2e-library',
  );
  await expect(
    page.getByRole('link', { name: 'Manage library sync' }),
  ).toBeVisible();

  await page.goto('/library');
  await expect(page.getByTestId('global-sync-status')).toHaveAttribute(
    'title',
    /omnia-reader\/e2e-library/,
  );
});

test('preserves successful Git sync details across an application reload', async ({
  context,
  page,
}) => {
  const gateway = new SimulatedSyncGateway('git');
  await gateway.install(context);

  await page.goto('/settings/sync');
  await selectSyncProvider(page, /^Git \+ LFS/);
  await page.getByRole('button', { name: 'Sync books and progress' }).click();
  await expect(page.getByRole('status')).toContainText('Sync complete:', {
    timeout: 30_000,
  });

  const result = page.getByTestId('last-sync-result');
  await expect(result).toContainText('Sync details');
  await expect(result).toContainText('Received');
  await expect(result).toContainText('Sent');
  await expect
    .poll(() =>
      page.evaluate(() => {
        const value = localStorage.getItem(
          'omnia-reader.auto-sync.v1.history.git',
        );
        if (!value) {
          return null;
        }
        const history = JSON.parse(value) as {
          lastSuccessAt?: unknown;
          lastResult?: unknown;
        };
        return {
          hasTimestamp: typeof history.lastSuccessAt === 'string',
          hasResult:
            !!history.lastResult && typeof history.lastResult === 'object',
        };
      }),
    )
    .toEqual({ hasTimestamp: true, hasResult: true });

  await page.reload();

  await expect(result).toBeVisible();
  await expect(result).toContainText('Sync details');
  await page.getByTestId('connection-settings-toggle').click();
  await expect(page.getByTestId('github-library-status')).toContainText(
    'Library is up to date',
  );
});

test('runs full manual Git reconciliation after upgrading an old checkpoint', async ({
  context,
  page,
}) => {
  const gateway = new SimulatedSyncGateway('git');
  gateway.seedDocument('.omnia-reader/v1/obsolete-a.tmp', 'obsolete');
  gateway.seedDocument('.omnia-reader/v1/obsolete-b.tmp', 'obsolete');
  await gateway.install(context);
  await context.addInitScript(() =>
    localStorage.setItem(
      'omnia-reader.sync-checkpoint',
      JSON.stringify({ schemaVersion: 5, git: '1:main:e2e-r2' }),
    ),
  );

  await page.goto('/settings/sync');
  await selectSyncProvider(page, /^Git \+ LFS/);
  const sync = page.getByRole('button', { name: 'Sync books and progress' });

  await expect(sync).toBeEnabled({ timeout: 30_000 });
  await expect
    .poll(
      () =>
        gateway
          .requestHistory()
          .filter((request) => request === 'DELETE /entries').length,
      { timeout: 30_000 },
    )
    .toBe(1);
  expect(
    gateway
      .documentPaths()
      .some((path) => path.startsWith('.omnia-reader/v1/')),
  ).toBe(false);
  expect(
    gateway
      .documentPaths()
      .filter((path) => path.startsWith('.omnia-reader/logical-books/')),
  ).toEqual(['.omnia-reader/logical-books/state.json']);
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          JSON.parse(
            localStorage.getItem('omnia-reader.sync-checkpoint') ?? '{}',
          ).schemaVersion,
      ),
    )
    .toBe(6);
  await page.evaluate(() =>
    localStorage.removeItem('omnia-reader.sync-checkpoint'),
  );
  gateway.clearRequestHistory();
  await sync.click();
  await expect(page.getByRole('status')).toContainText('Sync complete:', {
    timeout: 30_000,
  });
  const firstSyncRequests = gateway.requestHistory();
  expect(
    firstSyncRequests.some(
      (request) => request === 'GET /files?prefix=.omnia-reader%2Flibrary',
    ),
  ).toBe(true);
  expect(
    firstSyncRequests.filter(
      (request) => request === 'GET /entries?prefix=.omnia-reader%2Fv1',
    ),
  ).toHaveLength(1);
  gateway.clearRequestHistory();
  const completedAt = await gitSyncSuccessTimestamp(page);
  await sync.click();
  await expect
    .poll(() => gitSyncSuccessTimestamp(page), { timeout: 30_000 })
    .not.toBe(completedAt);
  await expect(page.getByRole('status')).toContainText('Sync complete:');

  expect(gateway.requestHistory()).toContain(
    'GET /files?prefix=.omnia-reader%2Flibrary',
  );
});

async function gitSyncSuccessTimestamp(page: Page): Promise<string | null> {
  return page.evaluate(() => {
    const value = localStorage.getItem('omnia-reader.auto-sync.v1.history.git');
    if (!value) {
      return null;
    }
    const history = JSON.parse(value) as { lastSuccessAt?: unknown };
    return typeof history.lastSuccessAt === 'string'
      ? history.lastSuccessAt
      : null;
  });
}

test('recovers a stale GitHub repository selection after write access is revoked', async ({
  context,
  page,
}) => {
  const gateway = new SimulatedSyncGateway('git');
  await gateway.install(context);
  await page.goto('/settings/sync');
  await selectSyncProvider(page, /^Git \+ LFS/);
  await expect(page.getByTestId('automatic-sync-status')).toContainText(
    'Last synced',
  );
  gateway.revokeSelectedRepository();
  await page.getByTestId('connection-settings-toggle').press('Enter');
  await page
    .getByRole('button', { name: 'Refresh repositories' })
    .press('Enter');
  const repositories = page.getByRole('combobox', {
    name: 'Git/LFS repository',
  });
  await expect(repositories.locator('option[value="1"]')).toBeDisabled();
  await expect(repositories.locator('option[value="1"]')).toHaveText(
    'omnia-reader/e2e-library (read-only)',
  );
  await repositories.selectOption('2');
  await expect(
    page.getByRole('status').filter({ hasText: 'Sync repository set to' }),
  ).toContainText('Sync repository set to omnia-reader/replacement-library');
  await expect(page.getByTestId('github-library-status')).toContainText(
    'Library is up to date',
  );
  await expect(
    page.getByRole('link', { name: 'Open repository', exact: true }),
  ).toHaveAttribute(
    'href',
    'https://github.com/omnia-reader/replacement-library',
  );
});

test('recovers a stale MEGA folder selection after write access is revoked', async ({
  context,
  page,
}) => {
  const gateway = new SimulatedSyncGateway('mega');
  await gateway.install(context);
  await page.goto('/settings/sync');
  await selectSyncProvider(page, /^MEGA/);
  await expect(page.getByTestId('automatic-sync-status')).toContainText(
    'Last synced',
  );
  gateway.revokeSelectedFolder();
  await page.reload();
  const toggle = page.getByTestId('connection-settings-toggle');
  await toggle.press('Enter');
  const folders = page.getByRole('combobox', {
    name: 'MEGA application folder',
  });
  await expect(folders.locator('option[value="e2e-folder"]')).toBeDisabled();
  await expect(folders.locator('option[value="e2e-folder"]')).toHaveText(
    '/Omnia Reader (read-only)',
  );
  await folders.selectOption('replacement-folder');
  await expect(
    page.getByRole('status').filter({ hasText: 'MEGA sync folder set to' }),
  ).toContainText('MEGA sync folder set to /Replacement.');
  await expect(page.getByTestId('automatic-sync-status')).toContainText(
    'Last synced',
  );
  await expect(page.getByTestId('global-sync-status')).toHaveAttribute(
    'aria-label',
    /MEGA: Synced\..*\/Replacement\./,
  );
});

test('recovers when GitHub forbids repository creation', async ({
  context,
  page,
}) => {
  const gateway = new SimulatedSyncGateway('git', {
    forbidRepositoryCreation: true,
    existingGitRepository: false,
  });
  await gateway.install(context);

  await page.goto('/settings/sync');
  await page.getByRole('button', { name: /^Git \+ LFS/ }).click();
  await page
    .getByRole('textbox', { name: 'Repository name' })
    .fill('omnia-reader-private');
  await page.getByRole('button', { name: 'Create private repository' }).click();

  const alert = page.getByRole('alert');
  await expect(alert).toContainText(
    'Grant the App Contents read and write access',
  );
  await expect(alert).toContainText('Administration read and write access');
  await expect(alert).toContainText('Your local library is unchanged');
  await expect(alert).not.toContainText('Provider-controlled');
  await expect(page.getByTestId('github-permission-recovery')).toHaveAttribute(
    'href',
    'https://github.test/apps/omnia-reader/installations/new',
  );
});

test('offers reconnection when GitHub authorization is revoked', async ({
  context,
  page,
}) => {
  const gateway = new SimulatedSyncGateway('git', {
    expireGitHubAuthorizationOnRepositories: true,
  });
  await gateway.install(context);

  await page.goto('/settings/sync');
  await page.getByRole('button', { name: /^Git \+ LFS/ }).click();

  const alert = page.getByRole('alert');
  await expect(alert).toContainText(
    'Your provider session expired. Connect again to sync.',
  );
  await expect(alert).not.toContainText('Provider-controlled');
  await expect(
    page.getByRole('button', { name: '2. Authorize GitHub account' }),
  ).toBeEnabled();
  await expect(page.getByTestId('global-sync-status')).toHaveAttribute(
    'aria-label',
    /Connect GitHub\..*remain queued/,
  );
});

test('backs off safely when GitHub rate limits repository access', async ({
  context,
  page,
}) => {
  const gateway = new SimulatedSyncGateway('git', {
    rateLimitGitHubRepositories: true,
  });
  await gateway.install(context);

  await page.goto('/settings/sync');
  await page.getByRole('button', { name: /^Git \+ LFS/ }).click();

  const alert = page.getByRole('alert');
  await expect(alert).toContainText(
    'GitHub is temporarily rate limiting synchronization',
  );
  await expect(alert).toContainText('Try again in about 2 minutes');
  await expect(alert).toContainText('pending changes remain safe');
  await expect(alert).not.toContainText('Provider-controlled');
  await expect(page.getByTestId('github-permission-recovery')).toHaveCount(0);
});

test('cancels an automatic publication upload without losing queued local work', async ({
  context,
  page,
}) => {
  const publication = await createPdfFixture();
  const gateway = new SimulatedSyncGateway('mega', {
    holdFirstObjectUpload: true,
    expectedPublication: publication,
  });
  await gateway.install(context);

  try {
    await page.goto('/settings/sync');
    await page.getByRole('button', { name: /^MEGA/ }).click();
    await expect(
      page.getByRole('button', { name: 'Sync books and progress' }),
    ).toBeEnabled();
    await page.getByRole('link', { name: 'Library', exact: true }).click();

    await importSyncPublication(
      page,
      'automatic-cancel.pdf',
      'application/pdf',
      publication,
      'Omnia PDF Fixture',
    );
    await gateway.waitForObjectUploadStart();

    const globalSyncStatus = page.getByTestId('global-sync-status');
    await expect(globalSyncStatus).toHaveAttribute(
      'aria-label',
      /MEGA: Syncing(?: \d+%)?\..*View sync details\./,
    );

    await page.getByRole('link', { name: 'Settings' }).click();
    await page.getByRole('link', { name: 'Manage library sync' }).click();

    const automaticStatus = page.getByTestId('automatic-sync-status');
    await expect(
      automaticStatus.getByRole('button', {
        name: 'Cancel automatic sync',
      }),
    ).toBeVisible();
    await expect(
      automaticStatus.getByText(/Uploading publication:/),
    ).toBeVisible();
    await expect(automaticStatus.locator('progress')).toBeVisible();
    await expect(
      page.getByText(/\d+ changes? waiting to sync\./),
    ).toBeVisible();

    await automaticStatus
      .getByRole('button', { name: 'Cancel automatic sync' })
      .press('Enter');
    gateway.releaseObjectUpload();

    await expect(automaticStatus).toContainText(
      'Automatic synchronization cancelled',
    );
    await expect(automaticStatus).toContainText(
      'Local changes are safe and remain queued',
    );
    await expect(globalSyncStatus).toHaveAttribute(
      'aria-label',
      /MEGA: Sync cancelled\..*Destination: \/Omnia Reader\..*remain queued.*Resume sync/,
    );
    await expect(
      page.getByText(/\d+ changes? waiting to sync\./),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Sync books and progress' }),
    ).toBeEnabled();
    await expect(automaticStatus).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(
      automaticStatus.getByRole('button', { name: 'Resume sync', exact: true }),
    ).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(automaticStatus).toBeFocused();
    await expect.poll(() => gateway.objectPaths()).toHaveLength(1);
    await expect(globalSyncStatus).toHaveAttribute(
      'aria-label',
      /MEGA: Synced\./,
    );
    await expect(page.getByText(/\d+ changes? waiting to sync\./)).toHaveCount(
      0,
    );
  } finally {
    gateway.releaseObjectUpload();
  }
});

test('identifies the sync destination and automatic recovery while offline', async ({
  context,
  page,
}) => {
  const gateway = new SimulatedSyncGateway('mega');
  await gateway.install(context);
  await page.goto('/settings/sync');
  await selectSyncProvider(page, /^MEGA/);
  await expect(
    page.getByRole('button', { name: 'Sync books and progress' }),
  ).toBeEnabled();
  await context.setOffline(true);
  const toolbar = page.getByTestId('global-sync-status');
  await expect(toolbar).toHaveAttribute(
    'aria-label',
    /MEGA: Sync paused\..*Destination: \/Omnia Reader\..*remain queued.*when connectivity returns/,
  );
  await expect(page.getByTestId('automatic-sync-status')).toContainText(
    'will retry when connectivity returns',
  );
  await context.setOffline(false);
  await expect(toolbar).not.toHaveAttribute('aria-label', /Sync paused/);
});

test('retries an interrupted exact synchronized-source recovery without losing local state', async ({
  context,
  page,
}) => {
  const objectDownloads = await verifySynchronizedRecoveryRetry(context, page, {
    interruptFirstObjectDownload: true,
    expectedError: 'Simulated interrupted publication download',
  });
  expect(objectDownloads).toBe(2);
});

test('rejects a corrupted synchronized source and restores exact bytes on retry', async ({
  context,
  page,
}) => {
  const objectDownloads = await verifySynchronizedRecoveryRetry(context, page, {
    corruptFirstObjectDownload: true,
    expectedError: 'Replacement publication failed exact-source validation',
  });
  expect(objectDownloads).toBe(2);
});

async function verifySynchronizedRecoveryRetry(
  context: BrowserContext,
  page: Page,
  failure: {
    interruptFirstObjectDownload?: boolean;
    corruptFirstObjectDownload?: boolean;
    expectedError: string;
  },
): Promise<number> {
  const publication = await createPdfFixture();
  const gateway = new SimulatedSyncGateway('mega', {
    expectedPublication: publication,
    ...(failure.interruptFirstObjectDownload
      ? { interruptFirstObjectDownload: true }
      : {}),
    ...(failure.corruptFirstObjectDownload
      ? { corruptFirstObjectDownload: true }
      : {}),
  });
  await gateway.install(context);

  await page.goto('/');
  await importSyncPublication(
    page,
    'synchronized-recovery.pdf',
    'application/pdf',
    publication,
    'Omnia PDF Fixture',
  );
  await page.goto('/settings/sync');
  await selectSyncProvider(page, /^MEGA/);
  await page.getByRole('button', { name: 'Sync books and progress' }).click();
  await expect(page.getByRole('status')).toContainText('Sync complete:', {
    timeout: 30_000,
  });
  expect(gateway.objectPaths()).toHaveLength(1);

  await page.goto('/');
  await clearStoredPublicationBinaries(page);
  await page.reload();
  const openRecovery = () =>
    libraryFormatAction(
      page,
      'Omnia PDF Fixture',
      'PDF',
      'Download synchronized PDF for Omnia PDF Fixture',
    );
  const recovery = await openRecovery();
  await expect(recovery).toBeVisible();
  const inventoryBeforeFailure = await canonicalRecoveryInventory(page);
  await recovery.click();
  await expect(page.getByRole('alert')).toContainText(failure.expectedError);
  await expect(page.getByTestId('library-status')).toHaveCount(0);
  const retry = await openRecovery();
  await expect(retry).toBeEnabled();
  await expect(
    page.getByTestId('library-book').filter({ hasText: 'Omnia PDF Fixture' }),
  ).toBeVisible();
  const inventoryAfterFailure = await canonicalRecoveryInventory(page);
  expect(Object.keys(inventoryBeforeFailure).sort()).toEqual(
    [...canonicalInventoryFields].sort(),
  );
  expect(inventoryAfterFailure).toEqual(inventoryBeforeFailure);

  await retry.click();
  await expect(
    page.getByRole('status').filter({
      hasText: 'PDF for “Omnia PDF Fixture” was restored from synchronization.',
    }),
  ).toBeVisible();
  const inventoryAfterRecovery = await canonicalRecoveryInventory(page);
  expect(inventoryWithoutAvailability(inventoryAfterRecovery)).toEqual(
    inventoryWithoutAvailability(inventoryBeforeFailure),
  );
  expect(inventoryBeforeFailure['availability']).toEqual([]);
  const exactPublications = inventoryBeforeFailure[
    'exactHashesAndSizes'
  ] as readonly { id?: unknown }[];
  expect(exactPublications).toHaveLength(1);
  expect(inventoryAfterRecovery['availability']).toEqual([
    expect.objectContaining({
      bookId: exactPublications[0]?.id,
      storage: expect.stringMatching(/^(indexeddb|opfs)$/),
    }),
  ]);
  await page
    .getByTestId('library-book')
    .filter({ hasText: 'Omnia PDF Fixture' })
    .getByRole('button', { name: /^(?:(?:Read|Resume) )?PDF\b/ })
    .click();
  await expect(
    page.locator('.pdfViewer .page[data-page-number="1"] canvas'),
  ).toBeVisible();
  return gateway.requestHistory().filter((request) => request === 'GET /object')
    .length;
}

for (const provider of ['git', 'mega'] as const) {
  for (const alreadyRecovered of [false, true]) {
    test(`does not resurrect a backup absent from canonical library membership (provider=${provider}, alreadyRecovered=${alreadyRecovered})`, async ({
      context,
      page,
      browser,
    }) => {
      test.setTimeout(90_000);
      const publication = await createPdfFixture();
      const gateway = new SimulatedSyncGateway(provider, {
        expectedPublication: publication,
      });
      await gateway.install(context);
      await page.goto('/');
      await importSyncPublication(
        page,
        'orphan.pdf',
        'application/pdf',
        publication,
        'Omnia PDF Fixture',
      );
      await page.goto('/settings/sync');
      await selectSyncProvider(
        page,
        provider === 'git' ? /^Git \+ LFS/ : /^MEGA/,
      );
      await page
        .getByRole('button', { name: 'Sync books and progress' })
        .click();
      await expect(page.getByRole('status')).toContainText('Sync complete:', {
        timeout: 30_000,
      });
      const priorState = JSON.parse(
        gateway.documentContent('.omnia-reader/logical-books/state.json') ??
          '{}',
      );
      for (const entry of priorState.variants) {
        entry.clock = {
          deviceId: 'backup-recovery',
          changeId: `change:backup-recovery:${entry.variant.id.slice(7)}`,
          createdAt: entry.variant.importedAt,
        };
      }
      for (const entry of priorState.books) {
        const variantId = Object.values(entry.book.variants)[0] as string;
        entry.clock = {
          deviceId: 'backup-recovery',
          changeId: `change:backup-recovery:${variantId.slice(7)}`,
          createdAt: entry.book.importedAt,
        };
      }
      priorState.heads = [
        ...new Set(
          [
            ...priorState.books,
            ...priorState.variants,
            ...priorState.removedBooks,
            ...priorState.removedVariants,
            ...priorState.preferences,
            ...priorState.reconciliations,
          ].map((entry) => entry.clock.changeId),
        ),
      ].sort();
      await page.close();
      gateway.seedDocument(
        '.omnia-reader/logical-books/state.json',
        JSON.stringify(
          alreadyRecovered
            ? priorState
            : {
                schemaVersion: 1,
                heads: [],
                books: [],
                removedBooks: [],
                variants: [],
                removedVariants: [],
                preferences: [],
                reconciliations: [],
              },
        ),
      );
      const fresh = await browser.newContext();
      try {
        await gateway.install(fresh);
        const restored = await fresh.newPage();
        await restored.clock.install();
        await restored.goto('/settings/sync');
        await selectSyncProvider(
          restored,
          provider === 'git' ? /^Git \+ LFS/ : /^MEGA/,
        );
        await restored
          .getByRole('button', { name: 'Sync books and progress' })
          .click();
        await expect(restored.getByRole('status')).toContainText(
          'Sync complete:',
          {
            timeout: 30_000,
          },
        );
        await restored
          .getByRole('link', { name: 'Library', exact: true })
          .click();
        await expect(
          restored.getByText('Omnia PDF Fixture', { exact: true }),
        ).toHaveCount(0);
        const state = JSON.parse(
          gateway.documentContent('.omnia-reader/logical-books/state.json') ??
            '{}',
        );
        expect(state.books).toHaveLength(0);
        expect(state.variants).toHaveLength(0);
        await restored
          .getByRole('link', { name: /(?:MEGA|GitHub):.*View sync details/ })
          .click();
        await expect(
          restored.getByRole('button', { name: 'Sync books and progress' }),
        ).toBeEnabled();
        await expect
          .poll(() =>
            restored.evaluate(
              (provider) =>
                JSON.parse(
                  localStorage.getItem(
                    `omnia-reader.auto-sync.v1.history.${provider}`,
                  ) ?? '{}',
                ).lastResult?.maintenancePending,
              provider,
            ),
          )
          .toBe(true);
        await restored.clock.fastForward(5 * 60_000 + 1_000);
        await restored.clock.runFor(1_000);
        await expect
          .poll(
            () =>
              gateway
                .documentPaths()
                .some((path) => path.endsWith('/book.json')),
            { timeout: 30_000 },
          )
          .toBe(false);
        await expect(
          restored.getByRole('heading', {
            name: 'Remote book backups',
            exact: true,
          }),
        ).toHaveCount(0);
        await expectExcludedBook(restored, priorState.variants[0].variant.id);
        expect(
          gateway.documentPaths().some((path) => path.endsWith('/book.json')),
        ).toBe(false);
        expect(
          gateway.objectPaths().some((path) => path.endsWith('/orphan.pdf')),
        ).toBe(false);
        await restored
          .getByRole('button', { name: 'Sync books and progress' })
          .click();
        await expect(restored.getByRole('status')).toContainText(
          'Sync complete:',
        );
        await restored
          .getByRole('link', { name: 'Library', exact: true })
          .click();
        await expect(
          restored.getByText('Omnia PDF Fixture', { exact: true }),
        ).toHaveCount(0);
      } finally {
        await fresh.close();
      }
    });
  }
}

test('deletes a synchronized publication locally and remotely', async ({
  context,
  page,
}) => {
  test.setTimeout(60_000);
  const publication = await createPdfFixture();
  const gateway = new SimulatedSyncGateway('mega', {
    expectedPublication: publication,
  });
  await gateway.install(context);
  const browserFailures = monitorSyncBrowserFailures(page);

  await page.goto('/');
  await importSyncPublication(
    page,
    'local-removal.pdf',
    'application/pdf',
    publication,
    'Omnia PDF Fixture',
  );

  await page.goto('/settings/sync');
  await selectSyncProvider(page, /^MEGA/);
  await page.getByRole('button', { name: 'Sync books and progress' }).click();
  await expect(page.getByRole('status')).toContainText('Sync complete:', {
    timeout: 30_000,
  });
  const manifestPath = gateway
    .documentPaths()
    .find((path) => path.endsWith('/book.json'));
  const objectPath = gateway
    .objectPaths()
    .find((path) => path.includes('/library/') && path.endsWith('.pdf'));
  expect(manifestPath).toBeDefined();
  expect(objectPath).toBeDefined();
  expect(objectPath).toMatch(
    /^\.omnia-reader\/library\/local-removal--[a-f0-9]{12}\/local-removal\.pdf$/,
  );

  await page.goto('/');
  await (
    await libraryFormatAction(
      page,
      'Omnia PDF Fixture',
      'PDF',
      'Remove PDF for Omnia PDF Fixture',
    )
  ).click();
  const confirmation = page.getByRole('dialog');
  await expect(
    confirmation.getByRole('heading', { name: 'At the next successful sync' }),
  ).toBeVisible();
  await expect(confirmation).toContainText(
    'its remote publication file is deleted during the next synchronization',
  );
  await confirmation.getByRole('button', { name: 'Remove book' }).click();
  await expect(
    page.getByText('Omnia PDF Fixture', { exact: true }),
  ).toHaveCount(0);

  await page.goto('/settings/sync');
  await expect(
    page.getByRole('button', { name: 'Sync books and progress' }),
  ).toBeEnabled();
  await page.getByRole('button', { name: 'Sync books and progress' }).click();
  await expect(page.getByRole('status')).toContainText('Sync complete:', {
    timeout: 30_000,
  });

  await page.reload();
  await page.getByRole('button', { name: 'Sync books and progress' }).click();
  await expect(page.getByRole('status')).toContainText('Sync complete:', {
    timeout: 30_000,
  });
  await page.goto('/');
  await expect(
    page.getByText('Omnia PDF Fixture', { exact: true }),
  ).toHaveCount(0);
  expect(gateway.documentPaths()).not.toContain(manifestPath);
  expect(gateway.objectPaths()).not.toContain(objectPath);
  const deletionPath = gateway
    .documentPaths()
    .find((path) => path.includes('/.deletions/books/'));
  expect(deletionPath).toBeDefined();
  expect(
    JSON.parse(gateway.documentContent(deletionPath as string) ?? '{}'),
  ).toMatchObject({
    schemaVersion: 2,
    deleted: true,
  });
  const readmePath = gateway
    .documentPaths()
    .find((path) => path.endsWith('/README.md'));
  expect(readmePath).toBeDefined();
  expect(gateway.documentContent(readmePath as string)).not.toContain(
    'Omnia PDF Fixture',
  );
  expect(browserFailures()).toEqual([]);
});

async function expectExcludedBook(page: Page, bookId: string): Promise<void> {
  await expect
    .poll(() =>
      page.evaluate(() => {
        const value = localStorage.getItem('omnia-reader.sync-excluded-books');
        return value ? (JSON.parse(value)['bookIds'] as string[]) : [];
      }),
    )
    .toContain(bookId);
}
