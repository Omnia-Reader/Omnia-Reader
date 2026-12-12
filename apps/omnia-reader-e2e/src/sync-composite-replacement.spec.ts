import { createHash } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { createEpubFixture, createPdfFixture } from './publication-fixtures';
import { SimulatedSyncGateway } from './simulated-sync-gateway';
import { importSyncPublication, selectSyncProvider } from './sync-test-helpers';
import {
  canonicalRecoveryInventory,
  publicationBinaryEvidence,
} from './canonical-recovery-inventory';
import { libraryFormatAction } from './library-format-menu';

const statePath = '.omnia-reader/logical-books/state.json';
const fingerprint = (buffer: Buffer) =>
  `sha256:${createHash('sha256').update(buffer).digest('hex')}`;

test.use({ serviceWorkers: 'block' });

async function synchronize(page: Page, provider?: 'git' | 'mega') {
  await page.goto('/settings/sync');
  if (provider) {
    await selectSyncProvider(
      page,
      provider === 'git' ? /^Git \+ LFS/ : /^MEGA/,
    );
  }
  await page.getByRole('button', { name: 'Sync books and progress' }).click();
  await expect(page.getByRole('status')).toContainText('Sync complete:', {
    timeout: 30_000,
  });
}

for (const provider of ['git', 'mega'] as const) {
  test(`recovers reconciled formats, missing bytes and exclusions on a clean ${provider} client`, async ({
    page,
    context,
    browser,
  }) => {
    test.setTimeout(120_000);
    const epub = await createEpubFixture();
    const pdf = createPdfFixture();
    const missing = createPdfFixture('Unavailable remote edition');
    const removed = createPdfFixture('Removed remote edition');
    const gateway = new SimulatedSyncGateway(provider, {
      expectedPublications: [epub, pdf, missing, removed],
    });
    await gateway.install(context);
    const missingId = fingerprint(missing);
    const removedId = fingerprint(removed);
    await page.bringToFront();
    await page.goto('/library');
    await importSyncPublication(
      page,
      'paired.epub',
      'application/epub+zip',
      epub,
      'Omnia EPUB Fixture',
    );
    await importSyncPublication(
      page,
      'paired.pdf',
      'application/pdf',
      pdf,
      'Omnia PDF Fixture',
    );
    await importSyncPublication(
      page,
      'missing.pdf',
      'application/pdf',
      missing,
      'Unavailable remote edition',
    );
    await importSyncPublication(
      page,
      'removed.pdf',
      'application/pdf',
      removed,
      'Removed remote edition',
    );
    await expect(page.getByTestId('library-book')).toHaveCount(4);
    await synchronize(page, provider);

    // Fixture-only remote conflict. Local storage is read and resolved solely
    // by the application's normal sync and reconciliation UI.
    const state = JSON.parse(gateway.documentContent(statePath) ?? '{}');
    const paired = state.books.find(
      (entry: { book: { variants: { pdf?: string; epub?: string } } }) =>
        entry.book.variants.epub === fingerprint(epub),
    );
    expect(
      paired,
      JSON.stringify({
        state,
        pending: (await canonicalRecoveryInventory(page))[
          'pendingJournalOperations'
        ],
      }),
    ).toBeDefined();
    const pdfBook = state.books.find(
      (entry: { book: { variants: { pdf?: string } } }) =>
        entry.book.variants.pdf === fingerprint(pdf),
    );
    expect(pdfBook).toBeDefined();
    const now = new Date().toISOString();
    const groupingClock = {
      changeId: 'change:fixture-paired',
      deviceId: 'remote-fixture',
      createdAt: now,
    };
    paired.book.variants.pdf = fingerprint(pdf);
    paired.clock = groupingClock;
    state.books = state.books.filter(
      (entry: { book: { id: string } }) => entry.book.id !== pdfBook.book.id,
    );
    state.removedBooks.push({
      logicalBookId: pdfBook.book.id,
      clock: groupingClock,
    });
    const clock = {
      changeId: 'change:replacement-conflict',
      deviceId: 'remote-fixture',
      createdAt: now,
    };
    state.heads.push(clock.changeId);
    state.reconciliations.push({
      clock,
      reconciliation: {
        schemaVersion: 1,
        conflictId: 'conflict:replacement-formats',
        status: 'open',
        conflictingChangeIds: [paired.clock.changeId, clock.changeId],
        affectedVariantIds: [fingerprint(pdf)],
        acceptedMembership: [
          {
            logicalBookId: paired.book.id,
            format: 'pdf',
            variantId: fingerprint(pdf),
          },
        ],
        rejectedMembership: [
          {
            logicalBookId: `logical:${fingerprint(pdf)}`,
            format: 'pdf',
            variantId: fingerprint(pdf),
          },
        ],
        detectedAt: now,
      },
    });
    state.heads = [
      ...new Set(
        [
          state.books,
          state.removedBooks,
          state.variants,
          state.removedVariants,
          state.preferences,
          state.reconciliations,
        ]
          .flat()
          .map((entry) => entry.clock.changeId),
      ),
    ].sort();
    gateway.seedDocument(statePath, JSON.stringify(state));
    await synchronize(page);
    await page.goto('/library');
    await page
      .getByRole('button', { name: 'Review format grouping conflict 1' })
      .click();
    await page
      .getByRole('dialog', { name: 'Review conflicting book formats' })
      .getByRole('button', { name: 'Keep current grouping' })
      .click();
    await expect(
      page.getByRole('heading', { name: 'Format groupings need review' }),
    ).toHaveCount(0);
    await (
      await libraryFormatAction(
        page,
        'Removed remote edition',
        'PDF',
        'Remove PDF for Removed remote edition',
      )
    ).click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Remove book', exact: true })
      .click();
    await expect
      .poll(async () => {
        const source = await canonicalRecoveryInventory(page);
        return JSON.parse(source['exclusions'] as string).bookIds;
      })
      .toContain(removedId);
    await synchronize(page);
    const pending = (await canonicalRecoveryInventory(page))[
      'pendingJournalOperations'
    ];
    await expect
      .poll(
        () =>
          JSON.parse(gateway.documentContent(statePath) ?? '{}')
            .reconciliations,
        { message: JSON.stringify(pending) },
      )
      .toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            reconciliation: expect.objectContaining({
              conflictId: 'conflict:replacement-formats',
              status: 'resolved',
            }),
          }),
        ]),
      );
    const published = JSON.parse(gateway.documentContent(statePath) ?? '{}');
    expect(
      published.variants.map(
        (entry: { variant: { id: string } }) => entry.variant.id,
      ),
    ).not.toContain(removedId);
    const missingEntry = published.variants.find(
      (entry: { variant: { id: string } }) => entry.variant.id === missingId,
    );
    expect(missingEntry).toBeDefined();
    gateway.removeObject(missingEntry.objectPath);
    expect(gateway.objectPaths()).not.toContain(missingEntry.objectPath);
    await context.close();

    const fresh = await browser.newContext({ serviceWorkers: 'block' });
    try {
      await gateway.install(fresh);
      const restored = await fresh.newPage();
      await restored.bringToFront();
      await restored.goto('/library');
      await expect(restored.getByTestId('library-book')).toHaveCount(0);
      expect(
        await restored.evaluate(() =>
          localStorage.getItem('omnia-reader.sync-excluded-books'),
        ),
      ).toBeNull();
      await synchronize(restored, provider);
      await restored.goto('/library');
      const cards = restored.getByTestId('library-book');
      await expect(cards).toHaveCount(2);
      await expect(
        cards.filter({ hasText: 'Removed remote edition' }),
      ).toHaveCount(0);
      await expect(
        restored.getByRole('heading', { name: 'Format groupings need review' }),
      ).toHaveCount(0);
      const pairedCard = cards.filter({ hasText: 'Omnia EPUB Fixture' });
      await expect(
        pairedCard.getByRole('button', {
          name: /^(?:(?:Read|Resume) )?EPUB\b/,
        }),
      ).toBeVisible();
      await expect(
        pairedCard.getByRole('button', { name: /^(?:(?:Read|Resume) )?PDF\b/ }),
      ).toBeVisible();
      const missingCard = cards.filter({
        hasText: 'Unavailable remote edition',
      });
      await expect(
        missingCard.getByRole('button', { name: 'PDF (Unavailable: missing)' }),
      ).toBeVisible();
      await expect(
        await libraryFormatAction(
          restored,
          'Unavailable remote edition',
          'PDF',
          'Replace PDF for Unavailable remote edition from this device',
        ),
      ).toBeVisible();
      await restored.keyboard.press('Escape');
      const recovered = await canonicalRecoveryInventory(restored);
      expect(recovered['membership'] as unknown[]).toHaveLength(2);
      expect(
        (recovered['exactHashesAndSizes'] as { id: string }[])
          .map(({ id }) => id)
          .sort(),
      ).toEqual([fingerprint(epub), fingerprint(pdf), missingId].sort());
      const binaries = await publicationBinaryEvidence(restored);
      expect(binaries).toEqual(
        [epub, pdf]
          .map((buffer) => ({
            bookId: fingerprint(buffer),
            size: buffer.length,
            sha256: fingerprint(buffer).slice(7),
          }))
          .sort((a, b) => a.bookId.localeCompare(b.bookId)),
      );
      await pairedCard
        .getByRole('button', { name: /^(?:(?:Read|Resume) )?EPUB\b/ })
        .click();
      await expect(
        restored
          .frameLocator('iframe')
          .getByRole('heading', { name: 'Chapter One', exact: true }),
      ).toBeVisible();
      await restored.goto('/library');
      await pairedCard
        .getByRole('button', { name: /^(?:(?:Read|Resume) )?PDF\b/ })
        .click();
      await expect(
        restored.locator('.pdfViewer .page[data-page-number="1"] canvas'),
      ).toBeVisible();
      await synchronize(restored);
      await restored.goto('/library');
      await restored.reload();
      await expect(cards).toHaveCount(2);
      await expect(
        cards.filter({ hasText: 'Removed remote edition' }),
      ).toHaveCount(0);
      await expect(
        restored.getByRole('heading', { name: 'Format groupings need review' }),
      ).toHaveCount(0);
      expect(await publicationBinaryEvidence(restored)).toEqual(binaries);
      const repairChooser = restored.waitForEvent('filechooser');
      await (
        await libraryFormatAction(
          restored,
          'Unavailable remote edition',
          'PDF',
          'Replace PDF for Unavailable remote edition from this device',
        )
      ).click();
      await (
        await repairChooser
      ).setFiles({
        name: 'repaired.pdf',
        mimeType: 'application/pdf',
        buffer: missing,
      });
      await expect(
        restored.getByRole('status').filter({
          hasText:
            'PDF for “Unavailable remote edition” was restored from this device.',
        }),
      ).toBeVisible();
      await synchronize(restored);
      expect(gateway.objectPaths()).toContain(missingEntry.objectPath);
      expect(await publicationBinaryEvidence(restored)).toEqual(
        [
          ...binaries,
          {
            bookId: missingId,
            size: missing.length,
            sha256: missingId.slice(7),
          },
        ].sort((a, b) => a.bookId.localeCompare(b.bookId)),
      );
    } finally {
      await fresh.close();
    }
  });
}
