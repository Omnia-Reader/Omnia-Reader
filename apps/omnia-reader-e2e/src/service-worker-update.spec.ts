import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import {
  chromium,
  expect,
  test,
  type Page,
  type BrowserContext,
} from '@playwright/test';
import { createEpubFixture, createPdfFixture } from './publication-fixtures';
import {
  canonicalRecoveryInventory,
  publicationBinaryEvidence,
} from './canonical-recovery-inventory';
import { openLibraryPublication } from './reader-state-helpers';

// Change only the shell marker and its manifest hash. All executable assets
// remain those of the immutable production build, served through this origin.
async function updateOrigin(baseURL: string) {
  const [htmlResponse, manifestResponse] = await Promise.all([
    fetch(new URL('/index.html', baseURL)),
    fetch(new URL('/ngsw.json', baseURL)),
  ]);
  if (!htmlResponse.ok || !manifestResponse.ok) {
    throw new Error(
      'Production shell and service-worker manifest are required',
    );
  }
  const html = await htmlResponse.text();
  const originalManifest = await manifestResponse.text();
  const source = JSON.parse(originalManifest);
  const versions = ['A', 'B'].map((version, index) => {
    const shell = html.replace(
      '</head>',
      `<meta name="pwa-update-test-version" content="${version}"></head>`,
    );
    if (shell === html) throw new Error('Missing HTML head for update marker');
    const manifest = JSON.stringify({
      ...source,
      timestamp: source.timestamp + index + 1,
      appData: { ...source.appData, pwaUpdateFixture: version },
      hashTable: {
        ...source.hashTable,
        '/index.html': createHash('sha1').update(shell).digest('hex'),
      },
    });
    return {
      shell,
      manifest,
      hash: createHash('sha1').update(manifest).digest('hex'),
    };
  });
  let current = versions[0];
  const server = createServer(async (request, response) => {
    try {
      const target = new URL(request.url ?? '/', baseURL);
      // Restrict the fixture proxy to this immutable preview origin.
      if (target.origin !== new URL(baseURL).origin) {
        response.writeHead(400).end();
        return;
      }
      const upstream = await fetch(target);
      const headers = Object.fromEntries(upstream.headers);
      for (const header of [
        'transfer-encoding',
        'content-encoding',
        'connection',
      ]) {
        delete headers[header];
      }
      const body =
        target.pathname === '/ngsw.json'
          ? Buffer.from(current.manifest)
          : headers['content-type']?.includes('text/html')
            ? Buffer.from(current.shell)
            : Buffer.from(await upstream.arrayBuffer());
      headers['content-length'] = String(body.length);
      headers['cache-control'] = 'no-store';
      response.writeHead(upstream.status, headers).end(body);
    } catch (error) {
      response.writeHead(500).end(String(error));
    }
  });
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const address = server.address();
  if (!address || typeof address === 'string')
    throw new Error('No fixture port');
  return {
    url: `http://127.0.0.1:${address.port}`,
    hashes: versions.map(({ hash }) => hash),
    sourceManifestSha256: createHash('sha256')
      .update(originalManifest)
      .digest('hex'),
    publishUpdate: () => {
      current = versions[1];
    },
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
        server.closeAllConnections();
      }),
  };
}

async function pdfPreferences(page: Page) {
  return page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('omnia-reader');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise<unknown>((resolve, reject) => {
        const request = database
          .transaction('preferences')
          .objectStore('preferences')
          .get('pdf');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    } finally {
      database.close();
    }
  });
}

async function queuedPdfProgress(page: Page) {
  const inventory = await canonicalRecoveryInventory(page);
  const pending = inventory['pendingJournalOperations'] as {
    journal: {
      id: string;
      payload?: { locator?: { locations?: { position?: number } } };
    }[];
  };
  return pending.journal
    .filter(
      (operation) => operation.payload?.locator?.locations?.position === 2,
    )
    .map(({ id }) => id)
    .sort();
}

// The installed Angular worker protocol supplies an observable VERSION_READY
// before reload. No application update behavior is mocked or activated early.
async function checkForUpdate(page: Page) {
  return page.evaluate(
    () =>
      new Promise<{
        currentVersion: { hash: string };
        latestVersion: { hash: string };
      }>((resolve, reject) => {
        const nonce = 770078;
        const timeout = setTimeout(() => {
          cleanup();
          reject(new Error('Service-worker update did not become ready'));
        }, 40_000);
        const cleanup = () => {
          clearTimeout(timeout);
          navigator.serviceWorker.removeEventListener('message', receive);
        };
        const receive = (event: MessageEvent) => {
          if (event.data?.type === 'VERSION_READY') {
            cleanup();
            resolve(event.data);
          } else if (
            event.data?.type === 'OPERATION_COMPLETED' &&
            event.data.nonce === nonce &&
            event.data.error
          ) {
            cleanup();
            reject(new Error(event.data.error));
          }
        };
        navigator.serviceWorker.addEventListener('message', receive);
        const controller = navigator.serviceWorker.controller;
        if (!controller) {
          cleanup();
          reject(new Error('Reader is not service-worker controlled'));
          return;
        }
        controller.postMessage({ action: 'CHECK_FOR_UPDATES', nonce });
      }),
  );
}

test('retains queued progress across an update and cold-starts updated library offline', async ({
  baseURL,
}, testInfo) => {
  // eslint-disable-next-line playwright/no-skipped-test
  test.skip(
    process.env['PWA_E2E'] !== '1' || testInfo.project.name !== 'chromium',
    'Requires the production service worker and persistent Chromium profile',
  );
  test.setTimeout(120_000);
  const origin = await updateOrigin(requirePreview(baseURL));
  const profile = testInfo.outputPath('updated-pwa-profile');
  const launch = () => launchProfile(profile, origin.url);
  let context: Awaited<ReturnType<typeof launch>> | undefined;
  try {
    context = await launch();
    let page = await existingOrNewPage(context);
    await page.goto('/library');
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload();
    await expect
      .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller))
      .toBe(true);
    const marker = () => page.locator('meta[name="pwa-update-test-version"]');
    await expect(marker()).toHaveAttribute('content', 'A');
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'Import books' }).click();
    await (
      await chooser
    ).setFiles([
      {
        name: 'update.pdf',
        mimeType: 'application/pdf',
        buffer: createPdfFixture(),
      },
      {
        name: 'update.epub',
        mimeType: 'application/epub+zip',
        buffer: await createEpubFixture(),
      },
    ]);
    await expect(page.getByTestId('library-book')).toHaveCount(2);
    await openLibraryPublication(page, 'Omnia PDF Fixture');
    await expect(
      page.locator('.pdfViewer .page[data-page-number="1"] canvas'),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Open reader settings' }).click();
    await page.getByRole('button', { name: 'Custom', exact: true }).click();
    await page.getByRole('slider', { name: 'Custom zoom' }).fill('140');
    await expect
      .poll(() => pdfPreferences(page))
      .toMatchObject({ zoomMode: 'custom', zoomPercent: 140 });
    await page.getByRole('button', { name: 'Close reader settings' }).click();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByTestId('reader-page-status')).toHaveText(
      'Page 2 of 2',
    );
    await expect.poll(() => queuedPdfProgress(page)).not.toEqual([]);
    const queued = await queuedPdfProgress(page);
    const binaries = await publicationBinaryEvidence(page);
    expect(binaries).toHaveLength(2);
    origin.publishUpdate();
    const ready = await checkForUpdate(page);
    expect(ready.currentVersion.hash).toBe(origin.hashes[0]);
    expect(ready.latestVersion.hash).toBe(origin.hashes[1]);
    await expect(marker()).toHaveAttribute('content', 'A');
    await page.reload();
    await expect(marker()).toHaveAttribute('content', 'B');
    await expect(page.getByTestId('reader-page-status')).toHaveText(
      'Page 2 of 2',
    );
    expect(await queuedPdfProgress(page)).toEqual(
      expect.arrayContaining(queued),
    );
    expect(await publicationBinaryEvidence(page)).toEqual(binaries);
    await context.close();
    context = undefined;
    context = await launch();
    await context.setOffline(true);
    page = await existingOrNewPage(context);
    await page.goto('/library');
    await expect(marker()).toHaveAttribute('content', 'B');
    await expect(page.getByTestId('library-book')).toHaveCount(2);
    await openLibraryPublication(page, 'Omnia EPUB Fixture', {
      navigateToLibrary: false,
    });
    await expect(
      page
        .frameLocator('iframe')
        .getByRole('heading', { name: 'Chapter One', exact: true }),
    ).toBeVisible();
    await openLibraryPublication(page, 'Omnia PDF Fixture');
    await expect(page.getByTestId('reader-page-status')).toHaveText(
      'Page 2 of 2',
    );
    await expect(
      page.locator('.pdfViewer .page[data-page-number="2"] canvas'),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Open reader settings' }).click();
    await expect(page.getByRole('slider', { name: 'Custom zoom' })).toHaveValue(
      '140',
    );
    expect(await pdfPreferences(page)).toMatchObject({
      zoomMode: 'custom',
      zoomPercent: 140,
    });
    expect(await queuedPdfProgress(page)).toEqual(
      expect.arrayContaining(queued),
    );
    expect(await publicationBinaryEvidence(page)).toEqual(binaries);
    await testInfo.attach('service-worker-update', {
      contentType: 'application/json',
      body: JSON.stringify({
        sourceManifestSha256: origin.sourceManifestSha256,
        versions: origin.hashes,
        ready,
        queued,
        binaries,
      }),
    });
  } finally {
    try {
      await context?.close();
    } finally {
      await origin.close();
    }
  }
});

function requirePreview(baseURL: string | undefined): string {
  if (!baseURL) throw new Error('Production preview URL is required');
  return baseURL;
}

function launchProfile(profile: string, baseURL: string) {
  const executablePath = process.env['PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH'];
  return chromium.launchPersistentContext(profile, {
    baseURL,
    headless: true,
    serviceWorkers: 'allow',
    ...(executablePath ? { executablePath } : {}),
  });
}

function existingOrNewPage(context: BrowserContext): Page | Promise<Page> {
  return context.pages()[0] ?? context.newPage();
}
