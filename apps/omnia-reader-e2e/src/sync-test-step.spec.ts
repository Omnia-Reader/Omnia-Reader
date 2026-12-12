import { readFile } from 'node:fs/promises';
import { expect, test, type TestInfo } from '@playwright/test';
import { syncTestStep } from './sync-test-step';

async function contextAttachment(testInfo: TestInfo) {
  const attachment = testInfo.attachments.find(
    ({ name }) => name === 'sync-failure-context',
  );
  if (!attachment) throw new Error('Missing structured sync failure context');
  const bytes = attachment.body ?? (await readFile(attachment.path ?? ''));
  return JSON.parse(bytes.toString());
}

test('retains the original failed-stage error and attaches its exact scenario context', async ({
  browser,
}, testInfo) => {
  const failure = new Error('Expected sync diagnostic probe failure');
  await expect(
    syncTestStep(
      {
        browser,
        provider: 'mega',
        publicationFormat: 'epub',
        device: 'replacement-device',
        stage: 'replacement',
      },
      async () => {
        throw failure;
      },
    ),
  ).rejects.toBe(failure);
  expect(await contextAttachment(testInfo)).toEqual({
    schemaVersion: 1,
    browser: browser.browserType().name(),
    browserVersion: browser.version(),
    project: testInfo.project.name,
    provider: 'mega',
    providerMode: 'simulated',
    publicationFormat: 'epub',
    device: 'replacement-device',
    deviceKind: 'isolated-browser-profile',
    stage: 'replacement',
  });
});

test('preserves successful stage return values without a failure attachment', async ({
  browser,
}, testInfo) => {
  const result = await syncTestStep(
    {
      browser,
      provider: 'git',
      publicationFormat: 'pdf',
      device: 'first-device',
      stage: 'transfer',
    },
    async () => 'published',
  );
  expect(result).toBe('published');
  expect(
    testInfo.attachments.filter(({ name }) => name === 'sync-failure-context'),
  ).toEqual([]);
});
