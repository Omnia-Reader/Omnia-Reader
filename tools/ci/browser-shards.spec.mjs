import assert from 'node:assert/strict';
import test from 'node:test';
import { planShards, summarizeTimings } from './browser-shards.mjs';

const baseline = {
  schemaVersion: 1,
  browsers: {
    chromium: {
      'heavy.spec.ts': 90,
      'medium.spec.ts': 60,
      'small.spec.ts': 30,
    },
  },
};
function report(entries) {
  return {
    errors: [],
    stats: { duration: 123 },
    suites: [
      {
        suites: [
          {
            specs: entries.map(([file, count = 1]) => ({
              file,
              tests: Array.from({ length: count }, () => ({
                projectName: 'chromium',
                status: 'expected',
                results: [{ duration: 12, status: 'passed', retry: 0 }],
              })),
            })),
          },
        ],
      },
    ],
  };
}

test('balances complete files and covers every discovered test exactly once', () => {
  const input = report([
    ['heavy.spec.ts', 4],
    ['medium.spec.ts', 2],
    ['small.spec.ts', 1],
  ]);
  const plan = planShards(input, baseline, 'chromium', '1/2');
  assert.deepEqual(
    plan.shards.map(({ estimatedMs }) => estimatedMs),
    [90, 90],
  );
  assert.deepEqual(
    plan.shards.map(({ testCount }) => testCount),
    [4, 3],
  );
  assert.deepEqual(
    plan.shards.flatMap(({ files }) => files.map(({ file }) => file)).sort(),
    ['heavy.spec.ts', 'medium.spec.ts', 'small.spec.ts'],
  );
  assert.deepEqual(
    plan,
    planShards(
      report([['small.spec.ts'], ['medium.spec.ts', 2], ['heavy.spec.ts', 4]]),
      baseline,
      'chromium',
      '1/2',
    ),
  );
});

test('new files get the median weight and stale baseline files are not scheduled', () => {
  const plan = planShards(
    report([['new.spec.ts']]),
    baseline,
    'chromium',
    '2/2',
  );
  assert.deepEqual(
    plan.shards.flatMap(({ files }) => files),
    [{ file: 'new.spec.ts', testCount: 1, estimatedMs: 60, measured: false }],
  );
});

test('rejects missing discovery, failed discovery, unsafe paths and invalid weights', () => {
  for (const input of [
    report([]),
    { ...report([['ok.spec.ts']]), errors: ['collection failed'] },
    report([['../escape.spec.ts']]),
    report([['bad\nname.spec.ts']]),
  ])
    assert.throws(() => planShards(input, baseline, 'chromium', '1/2'));
  assert.throws(() =>
    planShards(report([['ok.spec.ts']]), baseline, 'webkit', '1/2'),
  );
  for (const weight of [-1, 0, NaN, Infinity, '12'])
    assert.throws(() =>
      planShards(
        report([['ok.spec.ts']]),
        { schemaVersion: 1, browsers: { chromium: { 'ok.spec.ts': weight } } },
        'chromium',
        '1/2',
      ),
    );
  for (const shard of ['0/2', '3/2', '1/0', '1/65', '2', '-1/2'])
    assert.throws(() =>
      planShards(report([['ok.spec.ts']]), baseline, 'chromium', shard),
    );
});

test('keeps browsers separate and retains retries, failures and skipped attempts', () => {
  const input = report([['heavy.spec.ts']]);
  const testCase = input.suites[0].suites[0].specs[0].tests[0];
  testCase.status = 'flaky';
  testCase.results = [
    { duration: 10, retry: 0, status: 'failed' },
    { duration: 15, retry: 1, status: 'passed' },
    { duration: 0, retry: 0, status: 'skipped' },
  ];
  testCase.results[0].stdout = ['private publication'];
  testCase.results[0].attachments = [{ body: 'private fixture' }];
  input.suites[0].suites[0].specs[0].tests.push({
    projectName: 'webkit',
    results: [{ duration: 999 }],
  });
  const summary = summarizeTimings(input, 'chromium', '1/2', 'a'.repeat(40));
  assert.equal(summary.wallDurationMs, 123);
  assert.deepEqual(summary.files, [
    {
      file: 'heavy.spec.ts',
      tests: 1,
      durationMs: 25,
      attempts: 3,
      retries: 1,
      skipped: 1,
      failed: 1,
      flaky: 1,
    },
  ]);
  assert.ok(!JSON.stringify(summary).includes('private'));
  assert.throws(() => summarizeTimings(input, 'chromium', '1/2', 'HEAD'));
  testCase.results[0].duration = -1;
  assert.throws(() =>
    summarizeTimings(input, 'chromium', '1/2', 'a'.repeat(40)),
  );
});
