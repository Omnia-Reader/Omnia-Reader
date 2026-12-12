/* eslint-disable playwright/expect-expect */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { SimulatedSyncGateway } from '../simulated-sync-gateway.ts';
import { startSimulatedHttpGateway } from './simulated-http-gateway.mjs';

test('native HTTP fixture preserves binary bytes and document revisions', async () => {
  const gateway = await startSimulatedHttpGateway();
  try {
    const root = `${gateway.origin}/api/sync/github`;
    assert.equal(
      (await (await fetch(`${root}/session`)).json()).authenticated,
      true,
    );
    const bytes = Buffer.from([0, 255, 13, 10, 128, 42]);
    const sha256 = createHash('sha256').update(bytes).digest('hex');
    const path = `.omnia-reader/objects/sha256/${sha256}`;
    const url = `${root}/lfs/object?path=${encodeURIComponent(path)}`;
    const uploaded = await fetch(url, {
      method: 'PUT',
      headers: {
        'content-type': 'application/pdf',
        'x-omnia-size': String(bytes.length),
        'x-omnia-sha256': sha256,
      },
      body: bytes,
    });
    assert.equal(uploaded.status, 200);
    assert.equal((await uploaded.json()).sha256, sha256);
    const downloaded = await fetch(url);
    assert.equal(
      downloaded.headers.get('content-length'),
      String(bytes.length),
    );
    assert.equal(downloaded.headers.get('x-omnia-sha256'), sha256);
    assert.deepEqual(Buffer.from(await downloaded.arrayBuffer()), bytes);
    const document = {
      path: '.omnia-reader/test.json',
      content: '{"fixture":true}',
    };
    const written = await fetch(`${root}/file`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(document),
    });
    assert.equal(written.status, 200);
    assert.equal((await written.json()).content, document.content);
    const stale = await fetch(`${root}/file`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(document),
    });
    assert.equal(stale.status, 409);
  } finally {
    await gateway.close();
  }
  await assert.rejects(fetch(`${gateway.origin}/api/sync/github/session`));
});

test('native HTTP fixture confines routes and rejects oversized and malformed bodies', async () => {
  const gateway = await startSimulatedHttpGateway({ maxBodyBytes: 64 });
  try {
    assert.equal((await fetch(`${gateway.origin}/outside`)).status, 404);
    assert.equal(
      (
        await fetch(`${gateway.origin}/api/sync/github/file`, {
          method: 'PUT',
          body: 'x'.repeat(65),
        })
      ).status,
      413,
    );
    assert.equal(
      (
        await fetch(`${gateway.origin}/api/sync/github/file`, {
          method: 'PUT',
          body: '{',
        })
      ).status,
      400,
    );
    assert.equal(
      (await fetch(`${gateway.origin}/api/sync/github/session`)).status,
      200,
    );
  } finally {
    await gateway.close();
  }
});

test('native HTTPS fixture requires explicit trust in its ephemeral CA', async () => {
  const { mkdtemp, rm } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { get } = await import('node:https');
  const { createNativeTestCertificate } = await import(
    './native-test-certificate.mjs'
  );
  const directory = await mkdtemp(join(tmpdir(), 'omnia-tls-fixture-'));
  let gateway;
  try {
    const tls = await createNativeTestCertificate(directory);
    gateway = await startSimulatedHttpGateway({ tls });
    const request = (ca) =>
      new Promise((resolve, reject) => {
        get(`${gateway.origin}/api/sync/github/session`, { ca }, (response) => {
          let body = '';
          response.on('data', (chunk) => (body += chunk));
          response.on('end', () => resolve(JSON.parse(body)));
        }).on('error', reject);
      });
    await assert.rejects(request(undefined));
    assert.equal((await request(tls.ca)).authenticated, true);
  } finally {
    await gateway?.close();
    await rm(directory, { recursive: true, force: true });
  }
});

test('route fixture accepts only exact registered publications when WebKit hides the body', async () => {
  const publications = [
    Buffer.from('first edition'),
    Buffer.from('second edition'),
  ];
  const gateway = new SimulatedSyncGateway('git', {
    expectedPublications: publications,
  });
  const upload = async (declared, intercepted = null) => {
    const sha256 = createHash('sha256').update(declared).digest('hex');
    let result;
    await gateway.handle({
      request: () => ({
        url: () =>
          `https://fixture.test/api/sync/github/lfs/object?path=${encodeURIComponent(`.omnia-reader/objects/sha256/${sha256}`)}`,
        method: () => 'PUT',
        headers: () => ({
          'x-omnia-size': String(declared.length),
          'x-omnia-sha256': sha256,
          'content-type': 'application/pdf',
        }),
        postDataBuffer: () => intercepted,
        postDataJSON: () => ({}),
      }),
      fulfill: async (response) => {
        result = response;
      },
    });
    return result;
  };
  for (const publication of publications) {
    const response = await upload(publication);
    assert.equal(response.status, 200);
    assert.equal(
      JSON.parse(response.body).sha256,
      createHash('sha256').update(publication).digest('hex'),
    );
  }
  assert.equal((await upload(Buffer.from('unregistered'))).status, 400);
  assert.equal(
    (await upload(publications[0], Buffer.from('tampered actual body'))).status,
    400,
  );
  assert.equal(gateway.objectPaths().length, 2);
});

async function assertPostCommitBoundary(kind) {
  const bytes = Buffer.from('committed crash fixture');
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  const path =
    kind === 'object'
      ? `.omnia-reader/objects/sha256/${sha256}`
      : '.omnia-reader/crash-boundary.json';
  const commits = [];
  const gateway = new SimulatedSyncGateway('git', {
    onCommit: async (commit) => {
      commits.push(commit);
      if (kind === 'object') assert.ok(gateway.objectPaths().includes(path));
      else assert.equal(gateway.documentContent(path), '{"committed":true}');
      return false;
    },
  });
  let response;
  await gateway.handle({
    request: () => ({
      url: () =>
        kind === 'object'
          ? `https://fixture.test/api/sync/github/lfs/object?path=${encodeURIComponent(path)}`
          : 'https://fixture.test/api/sync/github/file',
      method: () => 'PUT',
      headers: () => ({
        'x-omnia-size': String(bytes.length),
        'x-omnia-sha256': sha256,
        'content-type': 'application/pdf',
      }),
      postDataBuffer: () => bytes,
      postDataJSON: () => ({ path, content: '{"committed":true}' }),
    }),
    fulfill: async (value) => {
      response = value;
    },
  });
  assert.deepEqual(commits, [{ kind, path }]);
  assert.equal(response, undefined);
}

for (const kind of ['object', 'document']) {
  test(`remote ${kind} boundary is observed after commit and can discard its response`, async () => {
    await assertPostCommitBoundary(kind);
  });
}
