import assert from 'node:assert/strict';
import {
  prepareManagementBranchDataset,
  seedManagementDataset,
} from './management-dataset.mjs';
import { createManagementWorkload } from './management-workload.mjs';
import { createWebDriverRequest } from './management-automation.mjs';
import { assertIsolatedFileSession } from './packaged-desktop-files.mjs';

export async function seedPackagedDataset(automation, workload) {
  // Only the repository's fixed IndexedDB functions supply script text.
  // Keep data in WebDriver arguments and preserve summary key order across
  // WebKit's object serialization for the shared dataset equality check.
  const page = {
    async evaluate(operation, params) {
      const script = `if(location.href!=='tauri://localhost/library'||!window.__TAURI_INTERNALS__) throw Error('unexpected origin');
        return (${operation})(arguments[0]).then(value=>JSON.stringify(value??null));`;
      if (params.fixtures) {
        // Each branch owns distinct ordinals. Discard the whole disposable
        // profile on failure rather than retrying a partially prepared run.
        for (const [id, entries] of Object.entries(params.fixtures)) {
          const result = await automation.execute(script, [
            { ...params, fixtures: { [id]: entries } },
          ]);
          assert.equal(result, 'null');
        }
        return;
      }
      return JSON.parse(await automation.execute(script, [params]));
    },
  };
  const summary = await seedManagementDataset(page, workload, { batchSize: 7 });
  await prepareManagementBranchDataset(page, workload);
  return summary;
}

export async function exercisePackagedSeed(automation) {
  assert.equal(await assertIsolatedFileSession(), 'seed', 'expected seed');
  await automation.assertLibraryReady();
  await automation.waitForScript(
    "return document.body.innerText.includes('Your library is empty') && !document.querySelector('[data-testid=library-book]');",
    [],
    { timeoutMs: 10000, description: 'empty seed profile' },
  );
  const workload = createManagementWorkload();
  const summary = await seedPackagedDataset(automation, workload);
  const request = createWebDriverRequest(automation.endpoint);
  await request(
    'POST',
    '/session/' + encodeURIComponent(automation.sessionId) + '/refresh',
    {},
  );
  await automation.assertLibraryReady();
  await automation.waitForScript(
    "return document.querySelectorAll('[data-testid=library-book]').length===1040 && document.querySelector('#library-result-summary')?.dataset.resultCount==='1040';",
    [],
    { timeoutMs: 60000, description: 'prepared library after reload' },
  );
  const target = workload.items[900];
  await automation.fill('#library-search', target.title);
  await automation.waitForScript(
    `const cards=document.querySelectorAll('[data-testid=library-book]');
      return document.querySelector('#library-result-summary')?.dataset.resultCount==='1'
        && cards.length===1 && cards[0].dataset.logicalBookId===arguments[0]
        && cards[0].innerText.includes(arguments[1]);`,
    [target.logicalBookId, target.title],
    { timeoutMs: 15000, description: 'exact filtered card' },
  );
  return { ...summary, preparedCards: 1040, filteredId: target.logicalBookId };
}
