/* eslint-disable playwright/expect-expect -- Node tests use node:assert. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { assertFileSession } from './packaged-desktop-files.mjs';
import { seedPackagedDataset } from './packaged-desktop-seed.mjs';
import { createManagementWorkload } from './management-workload.mjs';

test('seed requires its dedicated isolated profile', () => {
  const root = '/owned/omnia-packaged-desktop-abc123/seed';
  const env = {
    OMNIA_PACKAGED_FILE_PHASE: 'seed',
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
  assert.equal(assertFileSession(env), 'seed');
  assert.throws(() =>
    assertFileSession({ ...env, OMNIA_PACKAGED_FILE_PHASE: undefined }),
  );
  assert.throws(() =>
    assertFileSession({ ...env, OMNIA_PACKAGED_FILE_PHASE: 'export' }),
  );
  assert.throws(() =>
    assertFileSession({ ...env, XDG_DATA_HOME: '/user/data' }),
  );
});

test('rejects a partial seed before preparing branch fixtures', async () => {
  const workload = createManagementWorkload();
  await assert.rejects(
    seedPackagedDataset(
      {
        async execute(script, [arg]) {
          assert.equal(arg.fixtures, undefined);
          return JSON.stringify(
            arg.workloadDigest
              ? {
                  workloadDigest: arg.workloadDigest,
                  logicalBooks: 999,
                  exactVariants: 2000,
                  logicalChangeHistory: 500,
                }
              : null,
          );
        },
      },
      workload,
    ),
    /does not match its contract/,
  );
});

test('keeps every frozen seed and branch command below 64 KiB', async () => {
  let records = 0;
  let variants = 0;
  let changes = 0;
  const branches = new Set();
  const summary = await seedPackagedDataset(
    {
      async execute(script, args) {
        assert.ok(Buffer.byteLength(JSON.stringify({ script, args })) <= 65536);
        const [arg] = args;
        if (arg.batch) {
          records += arg.batch.logicalBooks.length;
          variants += arg.batch.books.length;
          changes += arg.batch.history.length;
        }
        if (arg.fixtures) {
          const ids = Object.keys(arg.fixtures);
          assert.equal(ids.length, 1);
          assert.equal(arg.fixtures[ids[0]].length, 20);
          branches.add(ids[0]);
        }
        return JSON.stringify(
          arg.workloadDigest
            ? {
                workloadDigest: arg.workloadDigest,
                logicalBooks: records,
                exactVariants: variants,
                logicalChangeHistory: changes,
              }
            : null,
        );
      },
    },
    createManagementWorkload(),
  );
  assert.equal(summary.logicalBooks, 1000);
  assert.equal(summary.exactVariants, 2000);
  assert.equal(summary.logicalChangeHistory, 500);
  assert.equal(branches.size, 14);
});

test('aborts on rejected initial database inspection', async () => {
  let calls = 0;
  await assert.rejects(
    seedPackagedDataset(
      {
        async execute() {
          calls++;
          throw Error('not empty');
        },
      },
      createManagementWorkload(),
    ),
    /not empty/,
  );
  assert.equal(calls, 1);
});
