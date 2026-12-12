import { expect, test } from '@playwright/test';
import { assertOwnedBrowserProcess } from './owned-chromium-profile';

const isolated = { pid: 42, parentPid: 10, pgid: 42, sid: 42 };

test('accepts only the direct child browser with its own group and session', () => {
  expect(() => assertOwnedBrowserProcess(isolated, 42, 10)).not.toThrow();
});

for (const [name, observed, expectedPid] of [
  ['zero pid', { ...isolated, pid: 0 }, 0],
  ['negative pid', { ...isolated, pid: -42 }, -42],
  ['fractional pid', { ...isolated, pid: 42.5 }, 42.5],
  ['overflow pid', { ...isolated, pid: 0x80000000 }, 0x80000000],
  ['different process', { ...isolated, pid: 43 }, 42],
  ['different parent', { ...isolated, parentPid: 11 }, 42],
  ['shared process group', { ...isolated, pgid: 10 }, 42],
  ['shared session', { ...isolated, sid: 10 }, 42],
  ['test worker', { pid: 10, parentPid: 10, pgid: 10, sid: 10 }, 10],
] as const) {
  test(`refuses unsafe ownership: ${name}`, () => {
    expect(() => assertOwnedBrowserProcess(observed, expectedPid, 10)).toThrow(
      'ownership or process-group isolation',
    );
  });
}
