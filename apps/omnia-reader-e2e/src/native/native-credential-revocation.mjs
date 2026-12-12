import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { createServer } from 'node:https';
import { once } from 'node:events';

export function createCredentialFixture() {
  const name = 'omnia_synthetic';
  const cookie = name + '=' + randomBytes(32).toString('hex');
  const attributes = '; Path=/; Secure; HttpOnly; SameSite=Lax';
  let phase = 'issue';
  let seen = false;
  let invalid = false;

  function verify() {
    assert.ok(!invalid, 'unexpected cookie in ' + phase);
    assert.ok(seen, 'missing request in ' + phase);
  }

  return {
    respond(actual) {
      const expected =
        phase === 'cleared' || (phase === 'issue' && !seen)
          ? undefined
          : cookie;
      if (actual !== expected) {
        invalid = true;
        return { status: 403 };
      }
      seen = true;
      if (phase === 'cleared') return { status: 401 };
      if (phase === 'revoke')
        return {
          status: 401,
          setCookie: name + '=; Max-Age=0' + attributes,
        };
      return {
        status: 200,
        setCookie: phase === 'issue' ? cookie + attributes : undefined,
      };
    },
    advance(next) {
      verify();
      phase = next;
      seen = false;
    },
    verify,
  };
}

async function probe(driver, origin, expected) {
  await driver.waitForScript(
    'return !!window.__TAURI_INTERNALS__?.invoke',
    [],
    30000,
    'native broker',
  );
  const result = await driver.executeAsync(
    `
    const [origin, done] = arguments;
    const invoke = window.__TAURI_INTERNALS__.invoke;
    async function protectedStore() {
      const status = await invoke('sync_broker_status');
      return status.gatewayOrigin === origin && status.persistenceMode === 'protected'
        && status.persistenceVersion === 1 && status.restartRequiresReauthentication === false;
    }
    (async () => {
      if (!(await protectedStore())) return 'protected store unavailable';
      let outcome;
      try {
        const session = await invoke('sync_github_session', { requestId: crypto.randomUUID() });
        outcome = session.authenticated === true ? 'authenticated' : 'signed-out';
      } catch (error) {
        outcome = error?.code === 'authentication-required' ? 'authentication-required' : 'broker error';
      }
      return (await protectedStore()) ? outcome : 'protected store lost';
    })().then(done, () => done('status unavailable'));
  `,
    [origin],
  );
  assert.equal(result, expected);
}

export async function verifyCredentialRevocation(tls, launch) {
  const fixture = createCredentialFixture();
  const server = createServer(tls, (request, response) => {
    request.resume();
    if (
      request.method !== 'GET' ||
      request.url !== '/api/sync/github/session'
    ) {
      response.writeHead(404).end();
      return;
    }
    const { status, setCookie } = fixture.respond(request.headers.cookie);
    if (setCookie) response.setHeader('Set-Cookie', setCookie);
    const body = JSON.stringify(
      status === 200
        ? {
            configured: true,
            authenticated: true,
            installationUrl: 'https://github.test/installation',
            user: {
              id: 1,
              login: 'synthetic',
              avatarUrl: 'https://github.test/avatar',
            },
          }
        : {},
    );
    response
      .writeHead(status, {
        'content-type': 'application/json',
        'content-length': Buffer.byteLength(body),
      })
      .end(body);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const origin = 'https://127.0.0.1:' + server.address().port;
    await launch(origin, (driver) => probe(driver, origin, 'authenticated'));
    fixture.advance('restart');
    console.log('Protected broker accepted a synthetic session.');
    await launch(origin, async (driver) => {
      await probe(driver, origin, 'authenticated');
      fixture.advance('revoke');
      console.log('First restart restored the exact session.');
      await probe(driver, origin, 'authentication-required');
    });
    fixture.advance('cleared');
    console.log('Revocation returned authentication-required.');
    await launch(origin, (driver) =>
      probe(driver, origin, 'authentication-required'),
    );
    fixture.verify();
    console.log('Second restart sent no revoked session.');
  } finally {
    server.close();
    server.closeAllConnections();
  }
}
