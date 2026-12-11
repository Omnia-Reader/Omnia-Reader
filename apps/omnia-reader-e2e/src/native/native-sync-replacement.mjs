import assert from 'node:assert/strict';

export const NATIVE_SYNC_NOTE = 'Packaged Linux replacement-profile note.';

export async function createNativeSyncAnnotation(driver) {
  await driver.waitForElement(
    '.pdfViewer .page[data-page-number="2"] .textLayer',
  );
  await driver.execute(`
    const layer = document.querySelector('.pdfViewer .page[data-page-number="2"] .textLayer');
    const walker = document.createTreeWalker(layer, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode()) && !node.textContent.includes('Page Two')) {}
    if (!node) throw new Error('PDF fixture text is unavailable');
    const range = document.createRange();
    const start = node.textContent.indexOf('Page Two');
    range.setStart(node, start); range.setEnd(node, start + 8);
    const selection = document.getSelection();
    selection.removeAllRanges(); selection.addRange(range);
    document.dispatchEvent(new Event('selectionchange'));
    const rect = range.getBoundingClientRect();
    layer.dispatchEvent(new MouseEvent('contextmenu', {bubbles:true, cancelable:true,
      clientX:rect.left + rect.width / 2, clientY:rect.top + rect.height / 2, button:2}));
  `);
  await driver.waitForElement('[data-testid="annotation-dashboard"]');
  await driver.click(
    await driver.waitForElement(
      '//*[@data-testid="annotation-dashboard"]//button[@aria-label="Add note"]',
      20_000,
      'xpath',
    ),
  );
  await driver.waitForElement('[data-testid="annotation-dashboard"] textarea');
  await driver.execute(
    `
    const input = document.querySelector('[data-testid="annotation-dashboard"] textarea');
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(input, arguments[0]);
    input.dispatchEvent(new Event('input', {bubbles:true}));
  `,
    [NATIVE_SYNC_NOTE],
  );
  await driver.click(
    await driver.waitForElement(
      '//*[@data-testid="annotation-dashboard"]//button[@aria-label="Highlight"]',
      20_000,
      'xpath',
    ),
  );
  await driver.click(
    await driver.waitForElement(
      '//*[@data-testid="annotation-dashboard"]//button[@aria-label="Close"]',
      20_000,
      'xpath',
    ),
  );
}

export async function synchronizeNativeProfile(driver) {
  await driver.click(
    await driver.waitForElement('[data-testid="global-sync-status"]'),
  );
  await driver.waitForExactText('Library sync');
  await driver.waitForScript(
    `return !document.body.textContent.includes('Checking sync connection…')`,
    [],
    30_000,
    'native connection readiness',
  );
  await driver.execute(`
    const toggle = document.querySelector('[data-testid="connection-settings-toggle"]');
    if (toggle?.getAttribute('aria-expanded') === 'false') toggle.click();
  `);
  await driver.click(
    await driver.waitForElement('[data-testid="sync-provider-git"]', 20_000),
  );
  await driver.waitForScript(
    `return [...document.querySelectorAll('button')].some(
    button => button.textContent.trim() === 'Sync books and progress' && !button.disabled
  )`,
    [],
    60_000,
    'enabled native sync action',
  );
  await driver.click(await driver.waitForExactText('Sync books and progress'));
  await driver.waitForScript(
    `return document.querySelector('[role="alert"]') || [...document.querySelectorAll('[role="status"]')].some(
    element => element.textContent.includes('Sync complete:')
  )`,
    [],
    60_000,
    'completed native synchronization',
  );
  const error = await driver.execute(
    'return document.querySelector(\'[role="alert"]\')?.textContent.trim() ?? null',
  );
  assert.equal(error, null, 'Native synchronization must succeed');
}

export async function nativeSyncInventory(driver, bookId) {
  const result = await driver.executeAsync(
    `
    const [bookId, done] = arguments;
    (${readNativeSyncInventory.toString()})(bookId).then(done,
      error => done({error:String(error)}));
  `,
    [bookId],
  );
  assert.equal(result?.error, undefined, 'Native inventory must be readable');
  return result;
}

export function assertNativeSyncInventory(inventory, { bookId, sha256, size }) {
  assert.deepEqual(inventory.binary, { bookId, sha256, size });
  assert.equal(inventory.progress?.locator?.locations?.position, 2);
  assert.ok(
    inventory.annotations.some(
      (annotation) =>
        annotation.note === NATIVE_SYNC_NOTE && !annotation.deletedAt,
    ),
    'The synchronized note must be present',
  );
}

// Executed inside the real packaged webview. This only reads storage; importing,
// annotating and synchronization use the public UI and production services.
async function readNativeSyncInventory(bookId) {
  const empty = { binary: null, progress: null, annotations: [] };
  if (
    !(await indexedDB.databases()).some(
      (database) => database.name === 'omnia-reader',
    )
  )
    return empty;
  const database = await new Promise((resolve, reject) => {
    const request = indexedDB.open('omnia-reader');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  const read = (store) =>
    new Promise((resolve, reject) => {
      if (!database.objectStoreNames.contains(store)) {
        resolve([]);
        return;
      }
      const request = database
        .transaction(store, 'readonly')
        .objectStore(store)
        .getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  let records;
  try {
    records = await Promise.all(
      ['binaries', 'progress', 'annotations'].map(read),
    );
  } finally {
    database.close();
  }
  const record = records[0].find((record) => record.bookId === bookId);
  let binary = null;
  if (record) {
    let bytes;
    if (record.storage === 'opfs') {
      const directory = await (
        await navigator.storage.getDirectory()
      ).getDirectoryHandle('publications-v1');
      bytes = await (
        await (await directory.getFileHandle(record.opfsFileName)).getFile()
      ).arrayBuffer();
    } else if (record.blob instanceof Blob)
      bytes = await record.blob.arrayBuffer();
    else if (record.bytes instanceof ArrayBuffer) bytes = record.bytes;
    else throw new Error('Native publication bytes unavailable');
    const hash = await crypto.subtle.digest('SHA-256', bytes);
    binary = {
      bookId,
      size: bytes.byteLength,
      sha256: [...new Uint8Array(hash)]
        .map((byte) => byte.toString(16).padStart(2, '0'))
        .join(''),
    };
  }
  return {
    binary,
    progress: records[1].find((record) => record.bookId === bookId) ?? null,
    annotations: records[2].filter((record) => record.bookId === bookId),
  };
}
