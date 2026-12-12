/* eslint-disable playwright/expect-expect -- Node tests use node:assert. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import JSZip from 'jszip';
import {
  assertFileSession,
  verifyExportedPdf,
} from './packaged-desktop-files.mjs';

test('rejects inherited displays, profiles and unknown packaged file actions', () => {
  const root = '/owned/omnia-packaged-desktop-abc123/export';
  const env = {
    OMNIA_PACKAGED_FILE_PHASE: 'export',
    OMNIA_PACKAGED_DESKTOP_APPLICATION:
      '/owned/omnia-packaged-desktop-abc123/Reader.AppImage',
    HOME: root + '/home',
    TMPDIR: root + '/tmp',
    XDG_CONFIG_HOME: root + '/config',
    XDG_CACHE_HOME: root + '/cache',
    XDG_DATA_HOME: root + '/data',
    XDG_RUNTIME_DIR: root + '/runtime',
    DISPLAY: ':185',
    XAUTHORITY: root + '/tmp/xvfb-run.123456/Xauthority',
  };
  assert.equal(assertFileSession(env), 'export');
  for (const change of [
    { DISPLAY: ':0' },
    { XAUTHORITY: '/home/user/.Xauthority' },
    { HOME: '/home/user' },
    { XDG_DATA_HOME: '/user/data' },
    { OMNIA_PACKAGED_FILE_PHASE: 'other' },
    { OMNIA_PACKAGED_FILE_PHASE: 'restore' },
    { WAYLAND_DISPLAY: 'wayland-0' },
  ]) {
    assert.throws(() => assertFileSession({ ...env, ...change }));
  }
});

test('accepts one exact exported publication and rejects partial, wrong and oversized data', async () => {
  const pdf = Buffer.from('synthetic');
  const hash = createHash('sha256').update(pdf).digest('hex');
  const name = 'books/' + hash + '.pdf';
  const id = 'sha256:' + hash;
  const entry = {
    path: name,
    sha256: id,
    record: { id, format: 'pdf', size: pdf.length },
  };
  const archive = async (books, bytes = pdf) =>
    new JSZip()
      .file(
        'manifest.json',
        JSON.stringify({ application: 'omnia-reader', books }),
      )
      .file(name, bytes)
      .generateAsync({ type: 'nodebuffer' });
  await verifyExportedPdf(await archive([entry]), pdf);
  for (const bytes of [
    await archive([]),
    await archive([entry, entry]),
    await archive([{ ...entry, sha256: 'other' }]),
    await archive([entry], Buffer.from('incorrect')),
    await archive([entry], Buffer.alloc(50000)),
    Buffer.from('incomplete'),
  ]) {
    await assert.rejects(verifyExportedPdf(bytes, pdf));
  }
});
