import { execFile } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);

// A fresh CA and leaf are used only by the isolated test processes. No machine
// trust store is modified, and production certificate verification stays on.
export async function createNativeTestCertificate(directory) {
  const caPath = join(directory, 'ca.pem');
  const caKey = join(directory, 'ca.key');
  const certPath = join(directory, 'server.pem');
  const keyPath = join(directory, 'server.key');
  const csr = join(directory, 'server.csr');
  const extensions = join(directory, 'server.ext');
  await run('openssl', [
    'req',
    '-x509',
    '-newkey',
    'rsa:2048',
    '-nodes',
    '-days',
    '1',
    '-subj',
    '/CN=Omnia isolated native test CA',
    '-addext',
    'basicConstraints=critical,CA:TRUE',
    '-keyout',
    caKey,
    '-out',
    caPath,
  ]);
  await run('openssl', [
    'req',
    '-new',
    '-newkey',
    'rsa:2048',
    '-nodes',
    '-subj',
    '/CN=127.0.0.1',
    '-keyout',
    keyPath,
    '-out',
    csr,
  ]);
  await writeFile(
    extensions,
    'basicConstraints=critical,CA:FALSE\nkeyUsage=digitalSignature,keyEncipherment\nextendedKeyUsage=serverAuth\nsubjectAltName=IP:127.0.0.1\n',
  );
  await run('openssl', [
    'x509',
    '-req',
    '-in',
    csr,
    '-CA',
    caPath,
    '-CAkey',
    caKey,
    '-CAcreateserial',
    '-days',
    '1',
    '-extfile',
    extensions,
    '-out',
    certPath,
  ]);
  return {
    caPath,
    ca: await readFile(caPath),
    key: await readFile(keyPath),
    cert: await readFile(certPath),
  };
}
