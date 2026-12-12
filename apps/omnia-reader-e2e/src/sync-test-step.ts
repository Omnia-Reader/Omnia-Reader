import { test, type Browser } from '@playwright/test';

export type SyncTestDevice =
  | 'first-device'
  | 'second-device'
  | 'replacement-device';
export type SyncTestStage =
  | 'prepare'
  | 'connect'
  | 'transfer'
  | 'converge'
  | 'tombstone'
  | 'replacement'
  | 'diagnostics'
  | 'cleanup';

interface SyncStepOptions {
  browser: Browser;
  provider: 'git' | 'mega';
  publicationFormat: 'epub' | 'pdf';
  device: SyncTestDevice;
  stage: SyncTestStage;
}

export function syncTestStep<T>(
  options: SyncStepOptions,
  body: () => Promise<T>,
): Promise<T> {
  const context = {
    schemaVersion: 1,
    browser: options.browser.browserType().name(),
    browserVersion: options.browser.version(),
    project: test.info().project.name,
    provider: options.provider,
    providerMode: 'simulated',
    publicationFormat: options.publicationFormat,
    device: options.device,
    deviceKind: 'isolated-browser-profile',
    stage: options.stage,
  };
  const title = `${context.stage} [browser=${context.browser} provider=${context.provider} format=${context.publicationFormat} device=${context.device}]`;
  return test.step(title, async (step) => {
    try {
      return await body();
    } catch (error) {
      try {
        await step.attach('sync-failure-context', {
          contentType: 'application/json',
          body: JSON.stringify(context, null, 2),
        });
      } catch {
        // Preserve the original stage failure. The title still identifies
        // browser, provider, format, device, and stage if artifact writing fails.
      }
      throw error;
    }
  });
}
