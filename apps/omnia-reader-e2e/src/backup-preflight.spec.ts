import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { canonicalRecoveryInventory } from './canonical-recovery-inventory';
import { createPdfFixture } from './publication-fixtures';

test('returns keyboard focus to restore after archive validation fails', async ({
  page,
}) => {
  await page.goto('/settings');
  await page.locator('#backup-archive-input').setInputFiles({
    name: 'invalid.omnia-backup',
    mimeType: 'application/vnd.omnia-reader.backup+zip',
    buffer: Buffer.from('not a backup archive'),
  });
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(
    page.getByRole('region', { name: 'Restore preview' }),
  ).toBeHidden();
  await expect(
    page.getByRole('button', { name: 'Restore backup', exact: true }),
  ).toBeFocused();
});

test('previews included publications and cancels without changing the library', async ({
  page,
}) => {
  const archive = await exportFixtureBackup(page);
  const before = await canonicalRecoveryInventory(page);
  await page.locator('#backup-archive-input').setInputFiles(archive);
  const preview = page.getByRole('region', { name: 'Restore preview' });
  await expect(preview).toBeFocused();
  await expect(preview).toContainText('1 publication included');
  await expect(preview).toContainText('0 new');
  await expect(preview).toContainText('1 already on this device');
  await expect(preview).toContainText('Omnia PDF Fixture (PDF)');
  await expect(preview).toContainText('0 membership conflicts detected.');
  expect(await canonicalRecoveryInventory(page)).toEqual(before);
  await preview.getByRole('button', { name: 'Cancel restore' }).press('Enter');
  await expect(preview).toBeHidden();
  await expect(
    page.getByRole('button', { name: 'Restore backup', exact: true }),
  ).toBeFocused();
  expect(await canonicalRecoveryInventory(page)).toEqual(before);
});

test('rejects stale confirmation after a second tab imports another book', async ({
  page,
  context,
}) => {
  const archive = await exportFixtureBackup(page);
  await page.locator('#backup-archive-input').setInputFiles(archive);
  const preview = page.getByRole('region', { name: 'Restore preview' });
  await expect(preview).toBeVisible();
  const second = await context.newPage();
  await importPdf(second, 'Another local book');
  const current = await canonicalRecoveryInventory(page);
  await preview.getByRole('button', { name: 'Confirm restore' }).press('Enter');
  await expect(page.getByRole('alert')).toContainText(/changed|stale/i);
  expect(await canonicalRecoveryInventory(page)).toEqual(current);
  await preview.getByRole('button', { name: 'Cancel restore' }).press('Enter');
  await page.locator('#backup-archive-input').setInputFiles(archive);
  await preview.getByRole('button', { name: 'Confirm restore' }).press('Enter');
  await expect(page.getByText(/Backup restored:/)).toBeVisible();
  const restored = await canonicalRecoveryInventory(page);
  expect(restored['membership']).toEqual(current['membership']);
  expect(restored['exactHashesAndSizes']).toEqual(
    current['exactHashesAndSizes'],
  );
  await second.close();
});

async function importPdf(page: Page, title: string) {
  await page.goto('/library');
  const choosing = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Import books' }).click();
  await (
    await choosing
  ).setFiles({
    name: `${title}.pdf`,
    mimeType: 'application/pdf',
    buffer: createPdfFixture(title),
  });
  await expect(page.getByText(title, { exact: true })).toBeVisible();
}

async function exportFixtureBackup(page: Page) {
  await importPdf(page, 'Omnia PDF Fixture');
  await page.goto('/settings');
  await page.evaluate(() => {
    Object.defineProperty(globalThis, 'showSaveFilePicker', {
      configurable: true,
      value: undefined,
    });
  });
  const downloading = page.waitForEvent('download');
  await page
    .getByRole('button', { name: 'Export backup', exact: true })
    .click();
  const download = await downloading;
  return {
    name: download.suggestedFilename(),
    mimeType: 'application/vnd.omnia-reader.backup+zip',
    buffer: await readFile(await download.path()),
  };
}
