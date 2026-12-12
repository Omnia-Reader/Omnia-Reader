import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

function specs(report) {
  if (!Array.isArray(report.suites) || report.errors?.length)
    throw new Error('A complete Playwright JSON report is required');
  const found = [];
  const visit = (suite) => {
    for (const spec of suite.specs ?? []) found.push(spec);
    for (const child of suite.suites ?? []) visit(child);
  };
  for (const suite of report.suites) visit(suite);
  return found;
}

function fileName(file) {
  if (
    typeof file !== 'string' ||
    !/^(?:[\w.-]+\/)*[\w.-]+\.spec\.ts$/.test(file) ||
    file.split('/').some((part) => part === '..' || part === '.')
  )
    throw new Error('Unsafe or unsupported test-list file path');
  return file;
}

function shardNumber(shard) {
  const match = /^(\d+)\/(\d+)$/.exec(shard);
  if (!match) throw new Error('Expected shard current/total');
  const current = Number(match[1]);
  const total = Number(match[2]);
  if (current < 1 || current > total || total > 64)
    throw new Error('Invalid shard range');
  return { current, total };
}

export function planShards(report, baseline, browser, shard) {
  const { current, total } = shardNumber(shard);
  const weights = baseline.browsers?.[browser];
  if (baseline.schemaVersion !== 1 || !weights)
    throw new Error('Missing browser timing baseline');
  for (const [file, duration] of Object.entries(weights)) {
    fileName(file);
    if (!Number.isFinite(duration) || duration <= 0)
      throw new Error('Invalid file timing weight');
  }
  const known = Object.values(weights).sort((a, b) => a - b);
  const fallbackMs = known[Math.floor(known.length / 2)] ?? 1000;
  const files = new Map();
  for (const spec of specs(report)) {
    for (const test of spec.tests) {
      if (test.projectName !== browser) continue;
      const file = fileName(spec.file);
      files.set(file, (files.get(file) ?? 0) + 1);
    }
  }
  if (!files.size) throw new Error('No tests discovered for the browser');
  const groups = [...files].map(([file, testCount]) => ({
    file,
    testCount,
    estimatedMs: weights[file] ?? fallbackMs,
    measured: weights[file] !== undefined,
  }));
  groups.sort(
    (a, b) => b.estimatedMs - a.estimatedMs || a.file.localeCompare(b.file),
  );
  const shards = Array.from({ length: total }, (_, index) => ({
    index: index + 1,
    estimatedMs: 0,
    testCount: 0,
    files: [],
  }));
  for (const group of groups) {
    const target = [...shards].sort(
      (a, b) => a.estimatedMs - b.estimatedMs || a.index - b.index,
    )[0];
    target.files.push(group);
    target.estimatedMs += group.estimatedMs;
    target.testCount += group.testCount;
  }
  return { schemaVersion: 1, browser, current, total, fallbackMs, shards };
}

export function summarizeTimings(report, browser, shard, commit) {
  shardNumber(shard);
  if (!/^[a-f0-9]{40}$/.test(commit)) throw new Error('Exact commit required');
  const files = new Map();
  for (const spec of specs(report)) {
    for (const test of spec.tests) {
      if (test.projectName !== browser) continue;
      const file = fileName(spec.file);
      const row = files.get(file) ?? {
        file,
        tests: 0,
        durationMs: 0,
        attempts: 0,
        retries: 0,
        skipped: 0,
        failed: 0,
        flaky: 0,
      };
      row.tests++;
      if (test.status === 'flaky') row.flaky++;
      for (const result of test.results) {
        if (!Number.isFinite(result.duration) || result.duration < 0)
          throw new Error('Invalid test duration');
        row.durationMs += result.duration;
        row.attempts++;
        if (result.retry > 0) row.retries++;
        if (result.status === 'skipped') row.skipped++;
        else if (result.status !== 'passed') row.failed++;
      }
      files.set(file, row);
    }
  }
  if (!files.size) throw new Error('No matching browser results');
  if (!Number.isFinite(report.stats?.duration) || report.stats.duration < 0)
    throw new Error('Missing shard wall duration');
  return {
    schemaVersion: 1,
    browser,
    shard,
    commit,
    wallDurationMs: report.stats.duration,
    files: [...files.values()].sort(
      (a, b) => b.durationMs - a.durationMs || a.file.localeCompare(b.file),
    ),
  };
}

async function main() {
  const [command, browser, shard, reportPath, input, output] =
    process.argv.slice(2);
  const report = JSON.parse(await readFile(reportPath, 'utf8'));
  if (command === 'plan') {
    const baseline = JSON.parse(await readFile(input, 'utf8'));
    const plan = planShards(report, baseline, browser, shard);
    await mkdir(output, { recursive: true });
    for (const group of plan.shards) {
      await writeFile(
        join(output, `shard-${group.index}-of-${plan.total}.txt`),
        group.files.map(({ file }) => file).join('\n') + '\n',
      );
    }
    await writeFile(join(output, 'plan.json'), JSON.stringify(plan, null, 2));
  } else if (command === 'summarize') {
    const summary = summarizeTimings(report, browser, shard, input);
    await mkdir(dirname(output), { recursive: true });
    await writeFile(output, JSON.stringify(summary, null, 2) + '\n');
    console.log(
      `${browser} ${shard}: ${(summary.wallDurationMs / 1000).toFixed(1)}s wall; ` +
        summary.files
          .slice(0, 5)
          .map(
            ({ file, durationMs }) =>
              `${file}=${(durationMs / 1000).toFixed(1)}s`,
          )
          .join(', '),
    );
  } else throw new Error('Expected plan or summarize');
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
)
  await main();
