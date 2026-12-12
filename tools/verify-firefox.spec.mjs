import assert from 'node:assert/strict';
import test from 'node:test';
import { verifyFirefox } from './verify-firefox.mjs';

test('missing Firefox is explicit and never launches or downloads a browser', () => {
  const messages = [];
  const status = verifyFirefox({
    executablePath: '/unavailable/firefox',
    exists: () => false,
    run: () => assert.fail('No child should be launched'),
    log: (message) => messages.push(message),
  });
  assert.equal(status, 0);
  assert.match(messages.join('\n'), /subset unavailable/);
  assert.match(messages.join('\n'), /playwright install --with-deps firefox/);
});

test('an installed browser failure or signal fails verification instead of skipping', () => {
  for (const result of [
    { status: 1 },
    { status: 7 },
    { status: null, signal: 'SIGTERM' },
  ]) {
    assert.equal(
      verifyFirefox({
        executablePath: '/installed/firefox',
        exists: () => true,
        run: () => result,
        log: () => undefined,
      }),
      result.status ?? 1,
    );
  }
  const error = new Error('Failed to launch the child process');
  assert.throws(
    () =>
      verifyFirefox({
        executablePath: '/installed/firefox',
        exists: () => true,
        run: () => ({ error }),
        log: () => undefined,
      }),
    (actual) => actual === error,
  );
});
