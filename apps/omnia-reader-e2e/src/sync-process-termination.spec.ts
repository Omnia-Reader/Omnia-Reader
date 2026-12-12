import { createHash } from 'node:crypto';
import {
  expect,
  test,
  type BrowserContext,
  type CDPSession,
  type Page,
} from '@playwright/test';
import { launchOwnedChromiumProfile } from './owned-chromium-profile';
import {
  SimulatedSyncGateway,
  type SimulatedSyncProvider,
} from './simulated-sync-gateway';
import { createPdfFixture } from './publication-fixtures';
import {
  canonicalRecoveryInventory,
  publicationBinaryEvidence,
} from './canonical-recovery-inventory';
import { importSyncPublication, selectSyncProvider } from './sync-test-helpers';
import { openLibraryPublication } from './reader-state-helpers';

type Boundary = 'object-commit' | 'manifest-commit' | 'before-acknowledgement';
type RemoteCommit = { kind: 'object' | 'document'; path: string };
interface StoredOperation {
  id: string;
  entity: string;
  entityId: string;
  payload?: { locator?: { locations?: { position?: number } } };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((success, failure) => {
    resolve = success;
    reject = failure;
  });
  return { promise, resolve, reject };
}

async function boundaryDeadline<T>(promise: Promise<T>): Promise<T> {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_resolve, reject) => {
        timeout = setTimeout(
          () =>
            reject(
              new Error('The requested termination boundary was not reached'),
            ),
          30_000,
        );
      }),
    ]);
  } finally {
    clearTimeout(timeout);
  }
}

function terminationBoundary(boundary: Boundary) {
  const reached = deferred<Record<string, unknown>>();
  const commits: RemoteCommit[] = [];
  let armed = true;
  let release: ((respond: boolean) => void) | undefined;
  let debuggerSession: CDPSession | undefined;
  return {
    commits,
    reached: reached.promise,
    async onCommit(commit: RemoteCommit): Promise<boolean> {
      commits.push(commit);
      const matches =
        boundary === 'object-commit'
          ? commit.kind === 'object'
          : boundary === 'manifest-commit' &&
            commit.kind === 'document' &&
            commit.path.endsWith('/book.json');
      if (!armed || !matches) return true;
      armed = false;
      return new Promise<boolean>((resolve) => {
        release = resolve;
        reached.resolve(commit);
      });
    },
    async configure(context: BrowserContext) {
      if (boundary !== 'before-acknowledgement') return;
      await context.addInitScript(() => {
        const original = IDBObjectStore.prototype.delete;
        IDBObjectStore.prototype.delete = function (key) {
          const state = window as Window & {
            __pauseAckId?: string;
            __ackAtDeleteId?: string;
          };
          if (
            this.name === 'operations' &&
            state.__pauseAckId &&
            String(key) === state.__pauseAckId
          ) {
            state.__ackAtDeleteId = state.__pauseAckId;
            state.__pauseAckId = undefined;
            // eslint-disable-next-line no-debugger -- Observe the exact test-owned ack boundary before SIGKILL.
            debugger;
          }
          return original.call(this, key);
        };
      });
    },
    async watchAcknowledgement(
      context: BrowserContext,
      page: Page,
      operationId: string,
    ) {
      if (boundary !== 'before-acknowledgement') return;
      const session = await context.newCDPSession(page);
      debuggerSession = session;
      await session.send('Debugger.enable');
      session.once('Debugger.paused', (event) => {
        void (async () => {
          const frame = event.callFrames[0];
          if (!frame) throw new Error('The ack pause has no call frame');
          const value = await session.send('Debugger.evaluateOnCallFrame', {
            callFrameId: frame.callFrameId,
            expression: 'window.__ackAtDeleteId',
            returnByValue: true,
          });
          if (value.result.value !== operationId)
            throw new Error(
              'The pause did not identify the expected journal operation',
            );
          reached.resolve({
            kind: 'acknowledgement',
            operationId,
            reason: event.reason,
          });
        })().catch(reached.reject);
      });
      await page.evaluate((id) => {
        (window as Window & { __pauseAckId?: string }).__pauseAckId = id;
      }, operationId);
    },
    discardResponse() {
      release?.(false);
      release = undefined;
    },
    async close() {
      release?.(false);
      release = undefined;
      await debuggerSession?.send('Debugger.resume').catch(() => undefined);
      await debuggerSession?.detach().catch(() => undefined);
    },
  };
}

function journal(inventory: Record<string, unknown>): StoredOperation[] {
  return (
    inventory['pendingJournalOperations'] as { journal: StoredOperation[] }
  ).journal;
}

function readingState(inventory: Record<string, unknown>) {
  return (
    inventory['progress'] as {
      bookId: string;
      format: string;
      locator: unknown;
    }[]
  ).map(({ bookId, format, locator }) => ({ bookId, format, locator }));
}

function membership(inventory: Record<string, unknown>) {
  return (
    inventory['membership'] as {
      id: string;
      variants: Record<string, string>;
    }[]
  ).map(({ id, variants }) => ({ id, variants }));
}

async function prepareSource(page: Page, pdf: Buffer, bookId: string) {
  await page.goto('/library');
  await importSyncPublication(
    page,
    'termination.pdf',
    'application/pdf',
    pdf,
    'Omnia PDF Fixture',
  );
  await openLibraryPublication(page, 'Omnia PDF Fixture', {
    navigateToLibrary: false,
  });
  await expect(
    page.locator('.pdfViewer .page[data-page-number="1"] canvas'),
  ).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByTestId('reader-page-status')).toHaveText(
    'Page 2 of 2',
  );
  await expect
    .poll(async () =>
      journal(await canonicalRecoveryInventory(page)).some(
        (operation) =>
          operation.entity === 'progress' &&
          operation.payload?.locator?.locations?.position === 2,
      ),
    )
    .toBe(true);
  const before = await canonicalRecoveryInventory(page);
  const bookOperation = journal(before).find(
    (operation) => operation.entity === 'book' && operation.entityId === bookId,
  );
  if (!bookOperation)
    throw new Error('The imported publication has no durable book operation');
  return { before, bookOperation };
}

async function triggerSynchronization(
  page: Page,
  provider: SimulatedSyncProvider,
) {
  await selectSyncProvider(page, provider === 'git' ? /^Git \+ LFS/ : /^MEGA/);
  await page.getByRole('button', { name: 'Sync books and progress' }).click();
}

function requirePreview(baseURL: string | undefined) {
  if (!baseURL) throw new Error('A loopback production preview is required');
  return baseURL;
}

for (const provider of ['git', 'mega'] as const) {
  for (const boundary of [
    'object-commit',
    'manifest-commit',
    'before-acknowledgement',
  ] as const) {
    test(`recovers ${provider} after actual SIGKILL at ${boundary}`, async ({
      browserName,
      baseURL,
    }, testInfo) => {
      // eslint-disable-next-line playwright/no-skipped-test
      test.skip(
        process.platform !== 'linux' || browserName !== 'chromium',
        'Actual isolated process-group termination is qualified on Linux Chromium',
      );
      test.setTimeout(120_000);
      const url = requirePreview(baseURL);
      const pdf = createPdfFixture();
      const sha256 = createHash('sha256').update(pdf).digest('hex');
      const bookId = `sha256:${sha256}`;
      const expectedBinary = [{ bookId, size: pdf.length, sha256 }];
      const controller = terminationBoundary(boundary);
      const gateway = new SimulatedSyncGateway(provider, {
        expectedPublication: pdf,
        onCommit: controller.onCommit,
      });
      const original = await launchOwnedChromiumProfile(testInfo, url);
      let recovered:
        | Awaited<ReturnType<typeof launchOwnedChromiumProfile>>
        | undefined;
      let trigger: Promise<void> | undefined;
      try {
        await gateway.install(original.context);
        await controller.configure(original.context);
        const page = await original.context.newPage();
        await page.bringToFront();
        const { before, bookOperation } = await prepareSource(
          page,
          pdf,
          bookId,
        );
        expect(await publicationBinaryEvidence(page)).toEqual(expectedBinary);
        await page.goto('/settings/sync');
        await controller.watchAcknowledgement(
          original.context,
          page,
          bookOperation.id,
        );
        trigger = triggerSynchronization(page, provider);
        const triggerFailure = new Promise<never>((_resolve, reject) => {
          void trigger?.catch(reject);
        });
        const observedBoundary = await boundaryDeadline(
          Promise.race([controller.reached, triggerFailure]),
        );
        const termination = await original.terminate();
        expect(termination.signal).toBe('SIGKILL');
        expect(termination.connectedAfter).toBe(false);
        controller.discardResponse();
        await trigger.catch(() => undefined);
        await original.close();

        recovered = await launchOwnedChromiumProfile(testInfo, url);
        expect(recovered.identity.pid).not.toBe(original.identity.pid);
        expect(recovered.profile).toBe(original.profile);
        await gateway.install(recovered.context);
        const restored = await recovered.context.newPage();
        await restored.bringToFront();
        const probe = new URL('/__omnia_crash_storage_probe__', url).href;
        await recovered.context.route(probe, (route) =>
          route.fulfill({
            contentType: 'text/html',
            body: '<!doctype html><title>Persisted crash state</title>',
          }),
        );
        await restored.goto(probe);
        const retained = await canonicalRecoveryInventory(restored);
        expect(journal(retained).map(({ id }) => id)).toContain(
          bookOperation.id,
        );
        expect(membership(retained)).toEqual(membership(before));
        expect(readingState(retained)).toEqual(readingState(before));
        expect(await publicationBinaryEvidence(restored)).toEqual(
          expectedBinary,
        );
        await restored.goto('/settings/sync');
        await triggerSynchronization(restored, provider);
        await expect(
          restored.getByRole('status').filter({ hasText: 'Sync complete:' }),
        ).toBeVisible({ timeout: 30_000 });
        await expect
          .poll(
            async () =>
              (await canonicalRecoveryInventory(restored))[
                'pendingJournalOperations'
              ],
          )
          .toEqual({ journal: [], logicalChangeOutbox: [] });
        const recoveredBeforeReaderOpen =
          await canonicalRecoveryInventory(restored);
        expect(gateway.objectPaths()).toHaveLength(1);
        expect(
          gateway.documentPaths().filter((path) => path.endsWith('/book.json')),
        ).toHaveLength(1);
        expect(
          controller.commits.filter(({ kind }) => kind === 'object'),
        ).toHaveLength(1);
        expect(
          controller.commits.filter(
            ({ kind, path }) =>
              kind === 'document' && path.endsWith('/book.json'),
          ),
        ).toHaveLength(1);
        expect(await publicationBinaryEvidence(restored)).toEqual(
          expectedBinary,
        );
        await openLibraryPublication(restored, 'Omnia PDF Fixture');
        await expect(restored.getByTestId('reader-page-status')).toHaveText(
          'Page 2 of 2',
        );
        await expect(
          restored.locator('.pdfViewer .page[data-page-number="2"] canvas'),
        ).toBeVisible();
        await testInfo.attach('actual-process-termination', {
          contentType: 'application/json',
          body: JSON.stringify(
            {
              provider,
              providerMode: 'simulated',
              boundary,
              observedBoundary,
              termination,
              restartedProcess: recovered.identity,
              bookOperationId: bookOperation.id,
              retainedJournalIds: journal(retained).map(({ id }) => id),
              retainedReadingState: readingState(retained),
              recoveredPendingWork:
                recoveredBeforeReaderOpen['pendingJournalOperations'],
              binary: expectedBinary,
              commits: controller.commits,
            },
            null,
            2,
          ),
        });
      } finally {
        await controller.close();
        await trigger?.catch(() => undefined);
        await recovered?.close();
        await original.close();
      }
    });
  }
}
