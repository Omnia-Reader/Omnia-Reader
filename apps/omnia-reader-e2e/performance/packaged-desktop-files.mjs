import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { constants } from 'node:fs';
import { open, readFile, realpath, writeFile } from 'node:fs/promises';
import { basename, dirname, join, relative } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { Readable } from 'node:stream';
import JSZip from 'jszip';
import { createWebDriverRequest } from './management-automation.mjs';

const TITLE = 'Isolated native picker';
const PROFILE_DIRECTORIES = {
  HOME: 'home',
  TMPDIR: 'tmp',
  XDG_CONFIG_HOME: 'config',
  XDG_DATA_HOME: 'data',
  XDG_RUNTIME_DIR: 'runtime',
  XDG_CACHE_HOME: 'cache',
};
const MAX_ARCHIVE = 1024 * 1024;
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');

export function assertFileSession(env) {
  const phase = env.OMNIA_PACKAGED_FILE_PHASE;
  assert.ok(
    phase === 'export' || phase === 'restore' || phase === 'seed',
    'unknown file action',
  );
  const owned = dirname(env.OMNIA_PACKAGED_DESKTOP_APPLICATION);
  assert.match(basename(owned), /^omnia-packaged-desktop-[a-zA-Z0-9]{6}$/);
  const root = join(owned, phase);
  for (const [key, name] of Object.entries(PROFILE_DIRECTORIES)) {
    assert.equal(env[key], join(root, name), 'expected private ' + key);
  }
  if (phase === 'restore')
    assert.match(env.OMNIA_PACKAGED_ARCHIVE_SHA256, /^[a-f0-9]{64}$/);
  assert.equal(env.WAYLAND_DISPLAY, undefined);
  assert.match(env.DISPLAY, /^:18[4-9]$/);
  assert.match(
    relative(env.TMPDIR, env.XAUTHORITY),
    /^xvfb-run\.[a-zA-Z0-9]+\/Xauthority$/,
  );
  return phase;
}

// Only the generated, small, one-book archive from this private run is in scope.
export async function verifyExportedPdf(bytes, pdf) {
  assert.ok(bytes.length > 0 && bytes.length <= MAX_ARCHIVE);
  const zip = await JSZip.loadAsync(bytes);
  async function entry(name, limit) {
    const file = zip.file(name);
    assert.ok(
      file && file.unsafeOriginalName === name,
      'missing canonical ' + name,
    );
    const chunks = [];
    let size = 0;
    for await (const chunk of new Readable().wrap(file.nodeStream())) {
      size += chunk.length;
      assert.ok(size <= limit, 'oversized ' + name);
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  }
  const manifest = JSON.parse(await entry('manifest.json', 64 * 1024));
  assert.equal(manifest.application, 'omnia-reader');
  assert.ok(Array.isArray(manifest.books) && manifest.books.length === 1);
  const [book] = manifest.books;
  const id = hash(pdf);
  assert.equal(book.path, 'books/' + id + '.pdf');
  assert.equal(book.sha256, 'sha256:' + id);
  assert.equal(book.record.id, book.sha256);
  assert.equal(book.record.format, 'pdf');
  assert.equal(book.record.size, pdf.length);
  assert.deepEqual(await entry(book.path, pdf.length), pdf);
}

export async function assertIsolatedFileSession() {
  const phase = assertFileSession(process.env);
  for (const key of Object.keys(PROFILE_DIRECTORIES)) {
    assert.equal(await realpath(process.env[key]), process.env[key]);
  }
  const { DISPLAY, XAUTHORITY } = process.env;
  // Refuse to send any keys unless the server for this display is our private Xvfb.
  const pid = (
    await readFile('/tmp/.X' + DISPLAY.slice(1) + '-lock', 'utf8')
  ).trim();
  assert.match(pid, /^\d+$/);
  const argv = (await readFile('/proc/' + pid + '/cmdline', 'utf8')).split(
    '\0',
  );
  assert.equal(basename(argv[0]), 'Xvfb');
  assert.ok(argv.includes(DISPLAY) && argv.includes('-auth'));
  assert.equal(argv[argv.indexOf('-auth') + 1], XAUTHORITY);
  return phase;
}

async function nativePicker(save, file) {
  await assertIsolatedFileSession();
  const run = (...args) =>
    execFileSync('xdotool', args, {
      encoding: 'utf8',
      timeout: 3000,
      env: { ...process.env, LD_LIBRARY_PATH: process.env.OMNIA_XDOTOOL_LIB },
    }).trim();
  const title = save ? 'Save File' : 'Open File';
  const id = run(
    'search',
    '--sync',
    '--onlyvisible',
    '--name',
    '^' + title + '$',
  );
  assert.match(id, /^\d+$/, 'expected one visible dialog');
  run('windowfocus', '--sync', id);
  const send = (...args) => {
    assert.equal(run('getwindowfocus', '-f'), id);
    run(...args);
  };
  send('key', save ? 'ctrl+a' : 'ctrl+l');
  await delay(300);
  send('type', '--delay', '5', '--', file);
  await delay(300);
  send('key', 'Return');
}

async function readArchive(file, pdf) {
  const handle = await open(
    file,
    constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK,
  );
  try {
    const stats = await handle.stat();
    assert.ok(stats.isFile() && stats.size <= MAX_ARCHIVE);
    const bytes = Buffer.alloc(stats.size);
    const { bytesRead } = await handle.read(bytes);
    assert.equal(bytesRead, stats.size);
    assert.equal((await handle.stat()).size, stats.size);
    await verifyExportedPdf(bytes, pdf);
    const digest = hash(bytes);
    if (process.env.OMNIA_PACKAGED_FILE_PHASE === 'restore')
      assert.equal(digest, process.env.OMNIA_PACKAGED_ARCHIVE_SHA256);
    return digest;
  } finally {
    await handle.close();
  }
}

export async function exercisePackagedFiles(automation) {
  const phase = assertFileSession(process.env);
  assert.notEqual(phase, 'seed', 'unexpected seed phase');
  const { createPdfFixture } = await import('../src/publication-fixtures.ts');
  const pdf = createPdfFixture(TITLE);
  const home = process.env.HOME;
  const archive = join(home, 'backup.omnia-backup');
  const wait = (script, description, args = []) =>
    automation.waitForScript(script, args, { timeoutMs: 20000, description });
  const click = async (selector, label) => {
    await wait(
      `const nodes=document.querySelectorAll(arguments[0]);
   return nodes.length===1 && !nodes[0].disabled &&
     nodes[0].textContent.trim().endsWith(arguments[1]);`,
      label,
      [selector, label],
    );
    await automation.click(selector);
  };
  const checkCard = () =>
    wait(
      `const cards=document.querySelectorAll('[data-testid=library-book]');
   return cards.length===1 &&
     cards[0].querySelector('h2')?.textContent.trim()===arguments[0] &&
     cards[0].querySelector('[data-format-badge=pdf]')?.getAttribute('aria-label')==='Read PDF';`,
      'one readable PDF',
      [TITLE],
    );
  await automation.assertLibraryReady();
  await wait(
    "return document.body.innerText.includes('Your library is empty') && !document.querySelector('[data-testid=library-book]');",
    'fresh empty profile',
  );
  if (phase === 'export') {
    const source = join(home, 'fixture.pdf');
    await writeFile(source, pdf, { flag: 'wx', mode: 0o600 });
    await click('main header > button', 'Import books');
    await nativePicker(false, source);
    await checkCard();
  }
  await automation.click('#primary-navigation nav a[href$="/settings"]');
  await wait(
    "return location.href==='tauri://localhost/settings' && document.querySelector('h1')?.textContent.trim()==='Settings';",
    'backup settings',
  );
  if (phase === 'export') {
    await click(
      'div:has(> #backup-archive-input) > button:first-of-type',
      'Export backup',
    );
    await nativePicker(true, archive);
    await wait(
      "return document.body.innerText.includes('Backup saved with 1 publication.');",
      'completed export',
    );
  } else {
    await readArchive(archive, pdf);
    const id = await automation.find('#backup-archive-input');
    await createWebDriverRequest(automation.endpoint)(
      'POST',
      '/session/' +
        automation.sessionId +
        '/element/' +
        encodeURIComponent(id) +
        '/value',
      { text: archive, value: [...archive] },
    );
    await wait(
      "return document.querySelector('#restore-preview-heading')?.textContent.trim()==='Restore preview' && document.body.innerText.includes('1 publication included · 1 new · 0 already on this device');",
      'one new publication',
    );
    await click(
      'section[aria-labelledby=restore-preview-heading] button:first-of-type',
      'Confirm restore',
    );
    await wait(
      "return document.body.innerText.includes('Backup restored: 1 added, 0 updated');",
      'completed clean restore',
    );
    await automation.click('#primary-navigation nav a[href$="/library"]');
    await automation.assertLibraryReady();
    await checkCard();
    await automation.click('[data-format-badge=pdf]');
    await wait(
      `return decodeURIComponent(location.pathname)==='/reader/sha256:'+arguments[0] &&
    document.querySelector('[data-testid=reader-page-status]')?.textContent.trim()==='Page 1 of 2' &&
    document.querySelector('.textLayer')?.textContent.includes('Omnia PDF Fixture - Page One');`,
      'restored exact PDF first page',
      [hash(pdf)],
    );
  }
  return {
    phase,
    pdfSha256: hash(pdf),
    archiveSha256: await readArchive(archive, pdf),
  };
}
