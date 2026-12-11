import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { createServer as createHttpsServer } from 'node:https';
import { SimulatedSyncGateway } from '../simulated-sync-gateway.ts';

// Test-only adapter: no real provider requests or credentials. The packaged
// application still uses its actual Rust broker and production sync services.
export async function startSimulatedHttpGateway({
  maxBodyBytes = 8 * 1024 * 1024,
  tls,
} = {}) {
  const fixture = new SimulatedSyncGateway('git', {
    avatarUrl: 'https://github.test/fixture-avatar.png',
  });
  const handle = (request, response) => {
    const path = new URL(request.url, 'http://127.0.0.1').pathname;
    if (!path.startsWith('/api/sync/github/')) {
      response.writeHead(404).end();
      request.resume();
      return;
    }
    let size = 0;
    const chunks = [];
    request.on('data', (chunk) => {
      size += chunk.length;
      if (size <= maxBodyBytes) chunks.push(chunk);
      else chunks.length = 0;
    });
    request.on('error', () => response.destroy());
    request.on('end', async () => {
      if (size > maxBodyBytes) {
        response.writeHead(413).end();
        return;
      }
      const body = Buffer.concat(chunks);
      try {
        await fixture.handle({
          request: () => ({
            url: () => new URL(request.url, 'http://127.0.0.1').href,
            method: () => request.method,
            headers: () => request.headers,
            postDataJSON: () => JSON.parse(body.toString('utf8')),
            postDataBuffer: () => body,
          }),
          fulfill: async ({
            status = 200,
            headers = {},
            contentType,
            body = '',
          }) => {
            response.writeHead(status, {
              ...headers,
              ...(status !== 204
                ? { 'content-length': String(Buffer.byteLength(body)) }
                : {}),
              ...(contentType ? { 'content-type': contentType } : {}),
              ...(['application/pdf', 'application/epub+zip'].includes(
                contentType,
              )
                ? {
                    'x-omnia-sha256': createHash('sha256')
                      .update(body)
                      .digest('hex'),
                  }
                : {}),
            });
            response.end(body);
          },
        });
      } catch {
        if (!response.headersSent) response.writeHead(400).end();
        else response.destroy();
      }
    });
  };
  const server = tls ? createHttpsServer(tls, handle) : createServer(handle);
  server.requestTimeout = 30_000;
  server.headersTimeout = 10_000;
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  return {
    origin: `${tls ? 'https' : 'http'}://127.0.0.1:${server.address().port}`,
    fixture,
    close: () =>
      new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
        server.closeAllConnections();
      }),
  };
}
