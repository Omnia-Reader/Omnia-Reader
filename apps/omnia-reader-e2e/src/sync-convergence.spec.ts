import {
  syncTestStep,
  type SyncTestDevice,
  type SyncTestStage,
} from './sync-test-step';
import { createHash } from 'node:crypto';
import {
  expect,
  test,
  type Browser,
  type BrowserContext,
  type Locator,
  type Page,
} from '@playwright/test';
import {
  canonicalRecoveryInventory,
  publicationBinaryEvidence,
} from './canonical-recovery-inventory';
import { createEpubFixture, createPdfFixture } from './publication-fixtures';
import {
  activateControlWithKeyboard,
  createEpubHighlight,
  createPdfHighlight,
  expectReaderRoute,
  openLibraryPublication,
} from './reader-state-helpers';
import {
  SimulatedSyncGateway,
  type SimulatedSyncProvider,
} from './simulated-sync-gateway';
import {
  importSyncPublication,
  monitorSyncBrowserFailures,
  selectSyncProvider,
} from './sync-test-helpers';

test.use({ serviceWorkers: 'block' });

interface SyncScenario {
  provider: SimulatedSyncProvider;
  providerButtonName: RegExp;
  name: string;
  mimeType: string;
  publicationExtension: '.pdf' | '.epub';
  title: string;
  publication: () => Buffer | Promise<Buffer>;
  navigate: (page: Page) => Promise<void>;
  createHighlight: (page: Page) => Promise<void>;
  highlightText: string;
  annotationNote: string;
  navigateToSecondDeviceState: (page: Page) => Promise<void>;
  createSecondDeviceHighlight: (page: Page) => Promise<void>;
  secondDeviceHighlightText: string;
  secondDeviceAnnotationNote: string;
  expectRestoredLocation: (page: Page) => Promise<void>;
  prepareSuccessfulSync: (
    page: Page,
    gateway: SimulatedSyncGateway,
  ) => Promise<void>;
  expectSuccessfulSync: (page: Page) => Promise<void>;
}

type PublicationScenario = Omit<
  SyncScenario,
  | 'provider'
  | 'providerButtonName'
  | 'prepareSuccessfulSync'
  | 'expectSuccessfulSync'
>;

const publicationScenarios: readonly PublicationScenario[] = [
  {
    name: 'sync-fixture.pdf',
    mimeType: 'application/pdf',
    publicationExtension: '.pdf',
    title: 'Omnia PDF Fixture',
    publication: () => createPdfFixture(),
    navigate: async (page) => {
      await page.keyboard.press('ArrowDown');
      await expect
        .poll(() => storedProgressPage(page), { timeout: 20_000 })
        .toBe(2);
    },
    createHighlight: (page) =>
      createPdfHighlight(page, 2, 'Page Two', 'Synchronized PDF annotation.'),
    highlightText: 'Page Two',
    annotationNote: 'Synchronized PDF annotation.',
    navigateToSecondDeviceState: async (page) => {
      await page.keyboard.press('ArrowUp');
      await expect(
        page.locator('.pdfViewer .page[data-page-number="1"] canvas'),
      ).toBeVisible({ timeout: 20_000 });
      await expect
        .poll(() => storedProgressPage(page), { timeout: 20_000 })
        .toBe(1);
    },
    createSecondDeviceHighlight: (page) =>
      createPdfHighlight(page, 1, 'Page One', 'Second device PDF annotation.'),
    secondDeviceHighlightText: 'Page One',
    secondDeviceAnnotationNote: 'Second device PDF annotation.',
    expectRestoredLocation: async (page) => {
      await expect(
        page.locator('.pdfViewer .page[data-page-number="2"] canvas'),
      ).toBeVisible({ timeout: 20_000 });
      await expect
        .poll(() => storedProgressPage(page), { timeout: 20_000 })
        .toBe(2);
    },
  },
  {
    name: 'sync-fixture.epub',
    mimeType: 'application/epub+zip',
    publicationExtension: '.epub',
    title: 'Omnia EPUB Fixture',
    publication: () => createEpubFixture(),
    navigate: async (page) => {
      await ensureTableOfContentsOpen(page);
      await page.getByRole('button', { name: /^\d+\s+Chapter Two$/ }).click();
      await expectEpubChapter(page, 'Chapter Two');
      await expect(
        page.getByRole('complementary', { name: 'Table of contents' }),
      ).toBeHidden();
      await expect
        .poll(() => storedProgressHref(page), { timeout: 20_000 })
        .toContain('chapter-2.xhtml');
    },
    createHighlight: (page) =>
      createEpubHighlight(
        page,
        'second EPUB fixture',
        'Synchronized EPUB annotation.',
      ),
    highlightText: 'second EPUB fixture',
    annotationNote: 'Synchronized EPUB annotation.',
    navigateToSecondDeviceState: async (page) => {
      await ensureTableOfContentsOpen(page);
      await page.getByRole('button', { name: /^\d+\s+Chapter One$/ }).click();
      await expectEpubChapter(page, 'Chapter One');
      await expect(
        page.getByRole('complementary', { name: 'Table of contents' }),
      ).toBeHidden();
      await expect
        .poll(() => storedProgressHref(page), { timeout: 20_000 })
        .toContain('chapter-1.xhtml');
    },
    createSecondDeviceHighlight: (page) =>
      createEpubHighlight(
        page,
        'first EPUB fixture',
        'Second device EPUB annotation.',
      ),
    secondDeviceHighlightText: 'first EPUB fixture',
    secondDeviceAnnotationNote: 'Second device EPUB annotation.',
    expectRestoredLocation: async (page) => {
      await expectEpubChapter(page, 'Chapter Two');
      await expect
        .poll(() => storedProgressHref(page), { timeout: 20_000 })
        .toContain('chapter-2.xhtml');
    },
  },
];

const providers: readonly Pick<
  SyncScenario,
  'provider' | 'providerButtonName'
>[] = [
  { provider: 'git', providerButtonName: /^Git \+ LFS/ },
  { provider: 'mega', providerButtonName: /^MEGA/ },
];

const scenarios: readonly SyncScenario[] = providers.flatMap((provider) =>
  publicationScenarios.map((publication) => ({
    ...publication,
    ...provider,
    prepareSuccessfulSync:
      provider.provider === 'git'
        ? verifyInterruptedGitUpload
        : noSyncPreparation,
    expectSuccessfulSync:
      provider.provider === 'git'
        ? expectRetriedGitConflict
        : noSyncStatusAssertion,
  })),
);
let completedConvergenceScenarios = 0;

test.afterAll(() => {
  if (process.env['REMOTE_SYNC_E2E'] === '1') {
    expect(completedConvergenceScenarios).toBe(scenarios.length);
  }
});

test('covers every provider and publication format in the two-device convergence matrix', () => {
  expect(
    scenarios.map(({ provider, mimeType }) => `${provider}:${mimeType}`).sort(),
  ).toEqual(
    [
      'git:application/epub+zip',
      'git:application/pdf',
      'mega:application/epub+zip',
      'mega:application/pdf',
    ].sort(),
  );
});

test('keeps an active transfer and success history scoped to its selected destination', async ({
  context,
  page,
}) => {
  const publication = await createPdfFixture();
  const git = new SimulatedSyncGateway('git', {
    holdFirstObjectUpload: true,
    expectedPublication: publication,
  });
  const mega = new SimulatedSyncGateway('mega', {
    expectedPublication: publication,
  });
  await git.install(context);
  await mega.install(context);

  await page.goto('/');
  await importSyncPublication(
    page,
    'destination-isolation.pdf',
    'application/pdf',
    publication,
    'Omnia PDF Fixture',
  );
  await page.goto('/settings/sync');
  await expect(
    page.getByRole('heading', { name: 'Library sync', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: /^Git \+ LFS/ }).click();
  await git.waitForObjectUploadStart();
  try {
    await page.getByTestId('connection-settings-toggle').click();
    await expect(page.getByRole('button', { name: /^MEGA/ })).toBeDisabled();
    expect(mega.requestHistory()).toEqual([]);
    expect(mega.documentPaths()).toEqual([]);
    expect(mega.objectPaths()).toEqual([]);
  } finally {
    git.releaseObjectUpload();
  }
  await expect(page.getByTestId('github-library-status')).toContainText(
    'Library is up to date',
    { timeout: 30_000 },
  );
  await expect
    .poll(() => git.objectPaths().length, { timeout: 20_000 })
    .toBe(1);
  expect(mega.requestHistory()).toEqual([]);
  expect(mega.documentPaths()).toEqual([]);
  expect(mega.objectPaths()).toEqual([]);
  expect(
    await page.evaluate(() => ({
      git: localStorage.getItem('omnia-reader.auto-sync.v1.history.git'),
      mega: localStorage.getItem('omnia-reader.auto-sync.v1.history.mega'),
    })),
  ).toEqual({ git: expect.any(String), mega: null });
});

test('shows the persisted retry time after a GitHub 429 and resumes queued work after reconnect', async ({
  context,
  page,
}) => {
  const publication = createPdfFixture();
  const git = new SimulatedSyncGateway('git', {
    expectedPublication: publication,
    rateLimitGitHubRepositories: true,
  });
  await git.install(context);
  await page.clock.install();
  await page.goto('/library');
  await importSyncPublication(
    page,
    'retry-after.pdf',
    'application/pdf',
    publication,
    'Omnia PDF Fixture',
  );
  await page.goto('/settings/sync');
  const requested = await page.evaluate(() => Date.now());
  await page.getByRole('button', { name: /^Git \+ LFS/ }).press('Enter');
  await expect(page.getByRole('alert')).toContainText(
    'Try again in about 2 minutes',
  );
  const readDeadline = () =>
    page.evaluate(() =>
      Number(localStorage.getItem('omnia-reader.auto-sync.v1.retry-after.git')),
    );
  const deadline = await readDeadline();
  expect(deadline).toBeGreaterThanOrEqual(requested + 120_000);
  expect(deadline).toBeLessThanOrEqual(
    await page.evaluate(() => Date.now() + 120_000),
  );
  await page.reload();
  const automatic = page.getByTestId('automatic-sync-status');
  await expect(automatic).toContainText('Next attempt');
  const expectedTime = await page.evaluate(
    (timestamp) => new Date(timestamp).toLocaleTimeString('en-US'),
    deadline,
  );
  await expect(automatic).toContainText(expectedTime);
  const firstMessage = await automatic.textContent();
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      get: () => false,
    });
    window.dispatchEvent(new Event('offline'));
  });
  await expect(automatic).toContainText('Offline.');
  await expect(automatic).not.toContainText('Next attempt');
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      get: () => true,
    });
    window.dispatchEvent(new Event('online'));
  });
  await expect(automatic).toHaveText(firstMessage ?? '');
  expect(await readDeadline()).toBe(deadline);
  const pending = page.getByText(/\d+ changes? waiting to sync\./);
  await expect(pending).toBeVisible();
  const syncNow = page.getByRole('button', { name: 'Sync books and progress' });
  await expect(syncNow).toBeDisabled();
  expect(
    git.requestHistory().filter((request) => request === 'GET /repositories'),
  ).toHaveLength(1);
  expect(git.objectPaths()).toEqual([]);
  expect(git.documentPaths()).toEqual([]);
  await page.clock.fastForward(120_000);
  await expect(automatic).toContainText('Last synced');
  await expect(pending).toHaveCount(0);
  await expect(syncNow).toBeEnabled();
  expect(git.objectPaths()).toHaveLength(1);
  expect(await readDeadline()).toBe(0);
});

test('switches providers with queued reading changes and preserves separate success histories', async ({
  context,
  page,
}) => {
  const publication = createPdfFixture();
  const git = new SimulatedSyncGateway('git', {
    expectedPublication: publication,
  });
  const mega = new SimulatedSyncGateway('mega', {
    expectedPublication: publication,
  });
  await git.install(context);
  await mega.install(context);
  await page.goto('/library');
  await importSyncPublication(
    page,
    'provider-switch.pdf',
    'application/pdf',
    publication,
    'Omnia PDF Fixture',
  );
  await page.goto('/settings/sync');
  await selectSyncProvider(page, /^Git \+ LFS/);
  const automatic = page.getByTestId('automatic-sync-status');
  await expect(automatic).toContainText('Last synced');
  await openLibraryPublication(page, 'Omnia PDF Fixture');
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      get: () => false,
    });
    window.dispatchEvent(new Event('offline'));
  });
  await addBookmark(page);
  const toSettings = page.getByTestId('global-sync-status');
  await toSettings.press('Enter');
  await expect(page.getByText(/\d+ changes? waiting to sync\./)).toBeVisible();
  const gitHistory = await page.evaluate(() =>
    localStorage.getItem('omnia-reader.auto-sync.v1.history.git'),
  );
  expect(gitHistory).not.toBeNull();

  await selectSyncProvider(page, /^MEGA/);
  await expect(automatic).toContainText('Offline.');
  await expect(automatic).not.toContainText('Last synced');
  expect(mega.objectPaths()).toEqual([]);
  expect(
    await page.evaluate(() =>
      localStorage.getItem('omnia-reader.auto-sync.v1.history.mega'),
    ),
  ).toBeNull();

  await page.evaluate(() => {
    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      get: () => true,
    });
    window.dispatchEvent(new Event('online'));
  });
  await expect(automatic).toContainText('Last synced', { timeout: 30_000 });
  expect(
    mega.documentPaths().some((path) => path.includes('/bookmarks/')),
  ).toBe(true);
  const histories = await page.evaluate(() => ({
    git: localStorage.getItem('omnia-reader.auto-sync.v1.history.git'),
    mega: localStorage.getItem('omnia-reader.auto-sync.v1.history.mega'),
  }));
  expect(histories.git).toBe(gitHistory);
  expect(histories.mega).not.toBeNull();
  await selectSyncProvider(page, /^Git \+ LFS/);
  await expect(page.getByTestId('github-library-status')).toContainText(
    'Library is up to date',
    { timeout: 30_000 },
  );
  await expect
    .poll(() =>
      git.documentPaths().some((path) => path.includes('/bookmarks/')),
    )
    .toBe(true);
  expect(
    await page.evaluate(() =>
      localStorage.getItem('omnia-reader.auto-sync.v1.history.mega'),
    ),
  ).toBe(histories.mega);
});

for (const scenario of scenarios) {
  test(`synchronizes an exact ${scenario.mimeType} publication and reader state between two devices through ${scenario.provider}`, async ({
    browser,
  }) => {
    // eslint-disable-next-line playwright/no-skipped-test
    test.skip(
      process.env['REMOTE_SYNC_E2E'] !== '1',
      'Run the extended two-device provider convergence suite explicitly',
    );
    test.setTimeout(120_000);
    const evidence = await synchronizeBetweenTwoDevices(browser, scenario);
    expect(evidence.documentPaths).toContain('.omnia-reader/manifest.json');
    completedConvergenceScenarios += 1;
  });
}

async function synchronizeBetweenTwoDevices(
  browser: Browser,
  scenario: SyncScenario,
): Promise<{ documentPaths: readonly string[] }> {
  const runStage = <T>(
    device: SyncTestDevice,
    stage: SyncTestStage,
    body: () => Promise<T>,
  ) =>
    syncTestStep(
      {
        browser,
        provider: scenario.provider,
        publicationFormat:
          scenario.publicationExtension === '.pdf' ? 'pdf' : 'epub',
        device,
        stage,
      },
      body,
    );
  const publication = await runStage('first-device', 'prepare', async () =>
    scenario.publication(),
  );
  const gateway = new SimulatedSyncGateway(scenario.provider, {
    interruptFirstObjectUpload: scenario.provider === 'git',
    conflictFirstBookManifestWrite: scenario.provider === 'git',
    expectedPublication: publication,
  });
  const firstDevice = await runStage('first-device', 'connect', () =>
    createDevice(browser, gateway),
  );
  const firstDeviceFailures = monitorSyncBrowserFailures(firstDevice.page);
  try {
    await runStage('first-device', 'prepare', async () => {
      await firstDevice.page.goto('/');
      await expect(
        firstDevice.page.getByRole('heading', { name: 'Library', exact: true }),
      ).toBeVisible();
      await importSyncPublication(
        firstDevice.page,
        scenario.name,
        scenario.mimeType,
        publication,
        scenario.title,
      );
      await openLibraryPublication(firstDevice.page, scenario.title, {
        navigateToLibrary: false,
        keyboard: true,
      });
      await expectInitialReaderLocation(firstDevice.page, scenario);
      await scenario.navigate(firstDevice.page);
      await createReaderState(firstDevice.page, scenario);
    });

    await runStage('first-device', 'connect', async () => {
      await firstDevice.page.goto('/settings/sync');
      await selectSyncProvider(firstDevice.page, scenario.providerButtonName);
    });

    const syncButton = firstDevice.page.getByRole('button', {
      name: 'Sync books and progress',
    });

    await runStage('first-device', 'transfer', async () => {
      await scenario.prepareSuccessfulSync(firstDevice.page, gateway);
      await activateControlWithKeyboard(syncButton);
      await expect(
        firstDevice.page
          .getByRole('status')
          .filter({ hasText: 'Sync complete:' }),
      ).toContainText('Sync complete:', { timeout: 30_000 });
      await scenario.expectSuccessfulSync(firstDevice.page);
      await expect(
        firstDevice.page.getByText(/\d+ changes? waiting to sync\./),
      ).toHaveCount(0);
      expect(
        gateway.documentPaths().some((path) => path.endsWith('/book.json')),
      ).toBe(true);
      expect(
        gateway.documentPaths().some((path) => path.includes('/progress/')),
      ).toBe(true);
      expect(
        gateway.documentPaths().some((path) => path.includes('/bookmarks/')),
      ).toBe(true);
      expect(
        gateway.documentPaths().some((path) => path.includes('/annotations/')),
      ).toBe(true);
      expect(gateway.documentPaths()).toContain(
        '.omnia-reader/preferences/state.json',
      );
      expect(
        gateway
          .objectPaths()
          .some((path) => path.endsWith(scenario.publicationExtension)),
      ).toBe(true);
    });

    const secondDevice = await runStage('second-device', 'connect', () =>
      createDevice(browser, gateway),
    );
    const secondDeviceFailures = monitorSyncBrowserFailures(secondDevice.page);
    try {
      await runStage('second-device', 'connect', async () => {
        await secondDevice.page.goto('/settings/sync');
        await selectSyncProvider(
          secondDevice.page,
          scenario.providerButtonName,
        );
      });

      await runStage('second-device', 'transfer', async () => {
        await activateControlWithKeyboard(
          secondDevice.page.getByRole('button', {
            name: 'Sync books and progress',
          }),
        );
        await expect(
          secondDevice.page
            .getByRole('status')
            .filter({ hasText: 'Sync complete:' }),
        ).toContainText('Sync complete:', { timeout: 30_000 });

        await openLibraryPublication(secondDevice.page, scenario.title, {
          keyboard: true,
        });
        await expect(
          secondDevice.page.getByText(scenario.title, { exact: true }),
        ).toBeVisible();
        await scenario.expectRestoredLocation(secondDevice.page);
        await expectRestoredReaderState(secondDevice.page, scenario);
        await scenario.navigateToSecondDeviceState(secondDevice.page);
        await createSecondDeviceReaderState(secondDevice.page, scenario);

        await synchronizeConfiguredDevice(secondDevice.page);
        expect(
          gateway.documentPaths().filter((path) => path.includes('/progress/')),
        ).toHaveLength(2);
        expect(
          gateway
            .documentPaths()
            .filter((path) => path.includes('/bookmarks/')),
        ).toHaveLength(2);
        expect(
          gateway
            .documentPaths()
            .filter((path) => path.includes('/annotations/')),
        ).toHaveLength(2);
      });

      await runStage('first-device', 'converge', async () => {
        await synchronizeConfiguredDevice(firstDevice.page);
        await openLibraryPublication(firstDevice.page, scenario.title, {
          keyboard: true,
        });
        await expectConvergedReaderState(firstDevice.page, scenario);
      });

      await runStage('second-device', 'converge', async () => {
        await secondDevice.page.bringToFront();
        await openLibraryPublication(secondDevice.page, scenario.title, {
          keyboard: true,
        });
        await expectConvergedReaderState(secondDevice.page, scenario);
      });

      const concurrentUpdateNote = await runStage(
        'first-device',
        'tombstone',
        async () => {
          await firstDevice.page.bringToFront();
          return updateSecondDeviceContribution(firstDevice.page, scenario);
        },
      );
      await runStage('second-device', 'tombstone', async () => {
        await secondDevice.page.bringToFront();
        await deleteSecondDeviceContributions(secondDevice.page, scenario);
      });

      await runStage('first-device', 'tombstone', () =>
        synchronizeConfiguredDevice(firstDevice.page),
      );
      await runStage('second-device', 'tombstone', () =>
        synchronizeConfiguredDevice(secondDevice.page),
      );
      await runStage('first-device', 'tombstone', () =>
        synchronizeConfiguredDevice(firstDevice.page),
      );
      const authoritativeInventory = await runStage(
        'first-device',
        'tombstone',
        async () => {
          await openLibraryPublication(firstDevice.page, scenario.title, {
            keyboard: true,
          });
          await expectTombstonedReaderState(
            firstDevice.page,
            scenario,
            concurrentUpdateNote,
          );
          return canonicalRecoveryInventory(firstDevice.page);
        },
      );
      await runStage('replacement-device', 'replacement', () =>
        verifyCleanReplacementDevice(
          browser,
          gateway,
          scenario,
          publication,
          authoritativeInventory,
          concurrentUpdateNote,
        ),
      );
    } finally {
      await secondDevice.context.close();
    }

    await runStage('first-device', 'diagnostics', async () => {
      expect(firstDeviceFailures()).toEqual([]);
    });
    await runStage('second-device', 'diagnostics', async () => {
      expect(secondDeviceFailures()).toEqual([]);
    });
    return { documentPaths: gateway.documentPaths() };
  } finally {
    await firstDevice.context.close();
  }
}

async function updateSecondDeviceContribution(
  page: Page,
  scenario: SyncScenario,
): Promise<string> {
  const updatedNote = `Concurrent update: ${scenario.secondDeviceAnnotationNote}`;
  await page
    .getByRole('button', { name: 'Toggle highlights and notes' })
    .click();
  const annotations = page.getByRole('complementary', {
    name: 'Highlights and notes',
  });
  const contribution = annotations
    .locator('article')
    .filter({ hasText: scenario.secondDeviceAnnotationNote });
  await contribution.getByRole('button', { name: 'Edit annotation' }).click();
  const editor = page.getByTestId('annotation-dashboard');
  const note = editor.getByRole('textbox', { name: 'Note' });
  await note.fill(updatedNote);
  await note.press('Control+Enter');
  await expect(editor).toBeHidden();
  await page
    .getByRole('button', { name: 'Toggle highlights and notes' })
    .click();
  await expect(annotations.getByText(updatedNote)).toBeVisible();
  await page
    .getByRole('button', { name: 'Toggle highlights and notes' })
    .click();
  return updatedNote;
}

async function deleteSecondDeviceContributions(
  page: Page,
  scenario: SyncScenario,
): Promise<void> {
  await scenario.navigateToSecondDeviceState(page);
  await page.getByRole('button', { name: 'Toggle bookmarks' }).click();
  const bookmarks = page.getByRole('complementary', { name: 'Bookmarks' });
  const removeCurrent = bookmarks.getByRole('button', {
    name: 'Remove bookmark at current location',
  });
  await expect(removeCurrent).toBeVisible();
  await removeCurrent.click();
  await expect(
    bookmarks.getByRole('button', {
      name: 'Add bookmark at current location',
    }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Toggle bookmarks' }).click();

  await page
    .getByRole('button', { name: 'Toggle highlights and notes' })
    .click();
  const annotations = page.getByRole('complementary', {
    name: 'Highlights and notes',
  });
  const contribution = annotations
    .locator('article')
    .filter({ hasText: scenario.secondDeviceAnnotationNote });
  await expect(contribution).toHaveCount(1);
  await contribution.getByRole('button', { name: 'Delete annotation' }).click();
  await expect(contribution).toHaveCount(0);
  await page
    .getByRole('button', { name: 'Toggle highlights and notes' })
    .click();
}

async function expectTombstonedReaderState(
  page: Page,
  scenario: SyncScenario,
  concurrentUpdateNote: string,
): Promise<void> {
  await expectReaderRoute(page);
  await expectBookmarkCount(page, 1);
  await page
    .getByRole('button', { name: 'Toggle highlights and notes' })
    .click();
  const annotations = page.getByRole('complementary', {
    name: 'Highlights and notes',
  });
  await expect(annotations.getByText(scenario.highlightText)).toBeVisible();
  await expect(annotations.getByText(scenario.annotationNote)).toBeVisible();
  await expect(
    annotations.getByText(scenario.secondDeviceAnnotationNote),
  ).toHaveCount(0);
  await expect(annotations.getByText(concurrentUpdateNote)).toHaveCount(0);
  await page
    .getByRole('button', { name: 'Toggle highlights and notes' })
    .click();
}

async function verifyCleanReplacementDevice(
  browser: Browser,
  gateway: SimulatedSyncGateway,
  scenario: SyncScenario,
  publication: Buffer,
  authoritativeInventory: Record<string, unknown>,
  concurrentUpdateNote: string,
): Promise<void> {
  const replacement = await createDevice(browser, gateway);
  const failures = monitorSyncBrowserFailures(replacement.page);
  try {
    await replacement.page.goto('/settings/sync');
    await selectSyncProvider(replacement.page, scenario.providerButtonName);
    await activateControlWithKeyboard(
      replacement.page.getByRole('button', {
        name: 'Sync books and progress',
      }),
    );
    await expect(
      replacement.page
        .getByRole('status')
        .filter({ hasText: 'Sync complete:' }),
    ).toContainText('Sync complete:', { timeout: 30_000 });

    const inventory = await canonicalRecoveryInventory(replacement.page);
    expect(replacementState(inventory)).toEqual(
      replacementState(authoritativeInventory),
    );
    expectInventoryCardinality(inventory);

    const sha256 = createHash('sha256').update(publication).digest('hex');
    expect(await publicationBinaryEvidence(replacement.page)).toEqual([
      {
        bookId: `sha256:${sha256}`,
        size: publication.byteLength,
        sha256,
      },
    ]);

    await openLibraryPublication(replacement.page, scenario.title, {
      keyboard: true,
    });
    await expectTombstonedReaderState(
      replacement.page,
      scenario,
      concurrentUpdateNote,
    );
    expect(failures()).toEqual([]);
  } finally {
    await replacement.context.close();
  }
}

function replacementState(
  inventory: Record<string, unknown>,
): Record<string, unknown> {
  return {
    // Reader opening refreshes this local metadata timestamp even when the
    // synchronized membership and publication metadata are unchanged.
    membership: inventoryRecords(inventory, 'membership').map((record) =>
      Object.fromEntries(
        Object.entries(record).filter(
          ([field, value]) => field !== 'updatedAt' && value !== undefined,
        ),
      ),
    ),
    exactHashesAndSizes: inventory['exactHashesAndSizes'],
    progress: inventory['progress'],
    progressDocuments: inventory['progressDocuments'],
    bookmarks: inventory['bookmarks'],
    annotations: inventory['annotations'],
    tombstones: inventory['tombstones'],
  };
}

function expectInventoryCardinality(inventory: Record<string, unknown>): void {
  expect(inventoryRecords(inventory, 'membership')).toHaveLength(1);
  expect(inventoryRecords(inventory, 'exactHashesAndSizes')).toHaveLength(1);
  expect(inventoryRecords(inventory, 'progress')).toHaveLength(1);
  expect(inventoryRecords(inventory, 'bookmarks')).toHaveLength(2);
  expect(inventoryRecords(inventory, 'annotations')).toHaveLength(2);
  expect(inventoryRecords(inventory, 'tombstones')).toHaveLength(2);
  expect(
    inventoryRecords(inventory, 'bookmarks').filter(
      (record) => typeof record['deletedAt'] === 'string',
    ),
  ).toHaveLength(1);
  expect(
    inventoryRecords(inventory, 'annotations').filter(
      (record) => typeof record['deletedAt'] === 'string',
    ),
  ).toHaveLength(1);
}

function inventoryRecords(
  inventory: Record<string, unknown>,
  field: string,
): readonly Record<string, unknown>[] {
  const records = inventory[field];
  expect(Array.isArray(records), `${field} must be an array`).toBe(true);
  return records as readonly Record<string, unknown>[];
}

async function createReaderState(
  page: Page,
  scenario: SyncScenario,
): Promise<void> {
  await expectReaderRoute(page);
  await setInitialReaderPreferences(page, scenario);
  await addBookmark(page);
  await scenario.createHighlight(page);
  await expectAnnotations(page, [
    scenario.highlightText,
    scenario.annotationNote,
  ]);
}

async function createSecondDeviceReaderState(
  page: Page,
  scenario: SyncScenario,
): Promise<void> {
  await expectReaderRoute(page);
  await setSecondDeviceReaderPreferences(page, scenario);
  await addBookmark(page);
  await scenario.createSecondDeviceHighlight(page);
  await expectAnnotations(page, [
    scenario.secondDeviceHighlightText,
    scenario.secondDeviceAnnotationNote,
  ]);
}

async function addBookmark(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Toggle bookmarks' }).click();
  const bookmarks = page.getByRole('complementary', { name: 'Bookmarks' });
  await bookmarks
    .getByRole('button', { name: 'Add bookmark at current location' })
    .click();
  await expect(
    bookmarks.getByRole('button', {
      name: 'Remove bookmark at current location',
    }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Toggle bookmarks' }).click();
}

async function expectAnnotations(
  page: Page,
  expectedTexts: readonly string[],
): Promise<void> {
  await page
    .getByRole('button', { name: 'Toggle highlights and notes' })
    .click();
  const annotations = page.getByRole('complementary', {
    name: 'Highlights and notes',
  });
  for (const expectedText of expectedTexts) {
    await expect(annotations.getByText(expectedText)).toBeVisible();
  }
  await page
    .getByRole('button', { name: 'Toggle highlights and notes' })
    .click();
}

async function expectRestoredReaderState(
  page: Page,
  scenario: SyncScenario,
): Promise<void> {
  await expectReaderRoute(page);
  await expectInitialReaderPreferences(page, scenario);
  await expectBookmarkCount(page, 1);
  await expectAnnotations(page, [
    scenario.highlightText,
    scenario.annotationNote,
  ]);
}

async function expectConvergedReaderState(
  page: Page,
  scenario: SyncScenario,
): Promise<void> {
  await expectReaderRoute(page);
  await expectConvergedReaderPreferences(page, scenario);
  await expectBookmarkCount(page, 2);
  await expectAnnotations(page, [
    scenario.highlightText,
    scenario.annotationNote,
    scenario.secondDeviceHighlightText,
    scenario.secondDeviceAnnotationNote,
  ]);
}

async function setInitialReaderPreferences(
  page: Page,
  scenario: SyncScenario,
): Promise<void> {
  const settings = await openReaderSettings(page);
  if (scenario.mimeType === 'application/epub+zip') {
    await settings.getByLabel('Theme').selectOption('dark');
    await settings.getByLabel('Font family').selectOption('sans-serif');
    await settings.getByRole('slider', { name: 'Font size' }).fill('125');
  } else {
    await settings.getByRole('button', { name: 'Custom' }).click();
    await settings.getByRole('slider', { name: 'Custom zoom' }).fill('125');
    await settings.getByRole('button', { name: 'Rotate right' }).click();
  }
  await closeReaderSettings(settings);
}

async function setSecondDeviceReaderPreferences(
  page: Page,
  scenario: SyncScenario,
): Promise<void> {
  const settings = await openReaderSettings(page);
  if (scenario.mimeType === 'application/epub+zip') {
    await settings.getByRole('slider', { name: 'Line height' }).fill('1.8');
    await settings.getByLabel('Page presentation').selectOption('none');
  } else {
    await settings.getByRole('button', { name: 'Rotate right' }).click();
  }
  await closeReaderSettings(settings);
}

async function expectInitialReaderPreferences(
  page: Page,
  scenario: SyncScenario,
): Promise<void> {
  const settings = await openReaderSettings(page);
  if (scenario.mimeType === 'application/epub+zip') {
    await expect(settings.getByLabel('Theme')).toHaveValue('dark');
    await expect(settings.getByLabel('Font family')).toHaveValue('sans-serif');
    await expect(
      settings.getByRole('slider', { name: 'Font size' }),
    ).toHaveValue('125');
  } else {
    await expect(
      settings.getByRole('button', { name: 'Custom' }),
    ).toHaveAttribute('aria-pressed', 'true');
    await expect(
      settings.getByRole('slider', { name: 'Custom zoom' }),
    ).toHaveValue('125');
    await expect(settings.getByText('Current rotation: 90°')).toBeVisible();
  }
  await closeReaderSettings(settings);
}

async function expectConvergedReaderPreferences(
  page: Page,
  scenario: SyncScenario,
): Promise<void> {
  const settings = await openReaderSettings(page);
  if (scenario.mimeType === 'application/epub+zip') {
    await expect(settings.getByLabel('Theme')).toHaveValue('dark');
    await expect(settings.getByLabel('Font family')).toHaveValue('sans-serif');
    await expect(
      settings.getByRole('slider', { name: 'Font size' }),
    ).toHaveValue('125');
    await expect(
      settings.getByRole('slider', { name: 'Line height' }),
    ).toHaveValue('1.8');
    await expect(settings.getByLabel('Page presentation')).toHaveValue('none');
  } else {
    await expect(
      settings.getByRole('button', { name: 'Custom' }),
    ).toHaveAttribute('aria-pressed', 'true');
    await expect(
      settings.getByRole('slider', { name: 'Custom zoom' }),
    ).toHaveValue('125');
    await expect(settings.getByText('Current rotation: 180°')).toBeVisible();
  }
  await closeReaderSettings(settings);
}

async function openReaderSettings(page: Page) {
  await activateControlWithKeyboard(
    page.getByRole('button', { name: 'Open reader settings' }),
  );
  const settings = page.getByRole('complementary', {
    name: 'Reader settings',
  });
  await expect(settings).toBeVisible();
  return settings;
}

async function closeReaderSettings(settings: Locator): Promise<void> {
  await activateControlWithKeyboard(
    settings.getByRole('button', { name: 'Close reader settings' }),
  );
  await expect(settings).toBeHidden();
}

async function expectBookmarkCount(page: Page, count: number): Promise<void> {
  const toggle = page.getByRole('button', { name: 'Toggle bookmarks' });
  await activateControlWithKeyboard(toggle);
  const bookmarks = page.getByRole('complementary', { name: 'Bookmarks' });
  await expect(
    bookmarks.getByRole('button', { name: /^Delete bookmark / }),
  ).toHaveCount(count);
  await activateControlWithKeyboard(toggle);
}

async function synchronizeConfiguredDevice(page: Page): Promise<void> {
  await page.bringToFront();
  await activateControlWithKeyboard(page.getByTestId('global-sync-status'));
  await expect(page).toHaveURL(/\/settings\/sync$/);
  await activateControlWithKeyboard(
    page.getByRole('button', { name: 'Sync books and progress' }),
  );
  await expect(
    page.getByRole('status').filter({ hasText: 'Sync complete:' }),
  ).toContainText('Sync complete:', {
    timeout: 30_000,
  });
  await expect(page.getByText(/\d+ changes? waiting to sync\./)).toHaveCount(0);
}

async function verifyInterruptedGitUpload(
  page: Page,
  gateway: SimulatedSyncGateway,
): Promise<void> {
  const automaticStatus = page.getByTestId('automatic-sync-status');
  await expect(automaticStatus).toContainText('Automatic sync needs attention');
  await expect(automaticStatus).toContainText(
    'Simulated interrupted publication upload',
  );
  expect(
    gateway.documentPaths().some((path) => path.endsWith('/book.json')),
  ).toBe(false);
  expect(gateway.objectPaths()).toEqual([]);
}

function noSyncPreparation(): Promise<void> {
  return Promise.resolve();
}

async function expectRetriedGitConflict(page: Page): Promise<void> {
  await expect(page.getByRole('status')).toContainText('1 conflicts retried');
}

function noSyncStatusAssertion(): Promise<void> {
  return Promise.resolve();
}

async function createDevice(
  browser: Browser,
  gateway: SimulatedSyncGateway,
): Promise<{ context: BrowserContext; page: Page }> {
  const context = await browser.newContext({ serviceWorkers: 'block' });
  await gateway.install(context);
  const page = await context.newPage();
  await page.bringToFront();
  return { context, page };
}

async function expectInitialReaderLocation(
  page: Page,
  scenario: Pick<SyncScenario, 'mimeType' | 'title'>,
): Promise<void> {
  await expectReaderRoute(page);
  await expect(page.getByText(scenario.title, { exact: true })).toBeVisible({
    timeout: 20_000,
  });
  if (scenario.mimeType === 'application/pdf') {
    await expect(
      page.locator('.pdfViewer .page[data-page-number="1"] canvas'),
    ).toBeVisible({ timeout: 20_000 });
  } else {
    await expectEpubChapter(page, 'Chapter One');
  }
}

async function expectEpubChapter(page: Page, chapter: string): Promise<void> {
  await expect(
    page
      .getByTestId('publication-viewport')
      .frameLocator('iframe')
      .getByRole('heading', { name: chapter, exact: true }),
  ).toBeVisible({ timeout: 20_000 });
}

async function ensureTableOfContentsOpen(page: Page): Promise<void> {
  const toggle = page.getByRole('button', {
    name: 'Toggle table of contents',
  });
  if ((await toggle.getAttribute('aria-expanded')) !== 'true') {
    await toggle.click();
  }
  await expect(
    page.getByRole('complementary', { name: 'Table of contents' }),
  ).toBeVisible();
}

async function storedProgressPage(page: Page): Promise<number | null> {
  return (await storedProgress(page))?.locator?.locations?.position ?? null;
}

async function storedProgressHref(page: Page): Promise<string | null> {
  return (await storedProgress(page))?.locator?.href ?? null;
}

async function storedProgress(page: Page): Promise<{
  locator?: {
    href?: string;
    locations?: { position?: number };
  };
} | null> {
  return page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('omnia-reader');
      request.addEventListener('success', () => resolve(request.result));
      request.addEventListener('error', () => reject(request.error));
    });
    const progress = await new Promise<{
      locator?: {
        href?: string;
        locations?: { position?: number };
      };
    } | null>((resolve, reject) => {
      const request = database
        .transaction('progress', 'readonly')
        .objectStore('progress')
        .getAll();
      request.addEventListener('success', () =>
        resolve(request.result[0] ?? null),
      );
      request.addEventListener('error', () => reject(request.error));
    });
    database.close();
    return progress;
  });
}
