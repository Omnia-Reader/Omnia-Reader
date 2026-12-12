import { Injectable, inject, signal } from '@angular/core';
import { LIBRARY_REPOSITORY } from '@omnia-reader/library/data-access';
import {
  BookRecord,
  BookSource,
  NewSyncOperation,
} from '@omnia-reader/reader/domain';
import {
  BOOK_SYNC_EXCLUSIONS,
  bookObjectPath,
  createBookSyncDeletionTombstone,
  createBookSyncManifest,
} from '@omnia-reader/sync/core';
import { SYNC_OPERATION_JOURNAL } from '@omnia-reader/sync/git';
import { createOpaqueId, DEVICE_ID } from '../../device-identity';
import { PublicationEnrichmentService } from './publication-enrichment.service';

export interface PublicationImportResult {
  books: readonly BookRecord[];
  added: readonly BookRecord[];
  duplicates: readonly BookRecord[];
  repaired: readonly BookRecord[];
  failures: readonly PublicationImportFailure[];
  cancelled?: number;
}

export interface PublicationImportFailure {
  sourceName: string;
  message: string;
}

export type PublicationImportOutcome =
  | {
      sourceName: string;
      status: 'added' | 'duplicate' | 'repaired' | 'cancelled';
    }
  | (PublicationImportFailure & { status: 'failed' });

interface PublicationImportRetry {
  batch: readonly PublicationImportOutcome[];
  index: number;
}

export interface PublicationImportProgress {
  completed: number;
  total: number;
  currentFile: string | null;
  cancellationRequested?: true;
}

export function describePublicationImportFailures(
  result: PublicationImportResult,
): string | null {
  if (result.failures.length === 0) {
    return null;
  }
  const visible = result.failures
    .slice(0, 3)
    .map((failure) => `“${failure.sourceName}”: ${failure.message}`)
    .join(' ');
  const remaining = result.failures.length - 3;
  return (
    `${result.failures.length === 1 ? 'Could not import' : 'Could not import selected publications:'} ${visible}` +
    (remaining > 0 ? ` And ${remaining} more.` : '')
  );
}

@Injectable({ providedIn: 'root' })
export class PublicationImportService {
  private readonly repository = inject(LIBRARY_REPOSITORY);
  private readonly syncJournal = inject(SYNC_OPERATION_JOURNAL);
  private readonly enrichment = inject(PublicationEnrichmentService);
  private readonly syncExclusions = inject(BOOK_SYNC_EXCLUSIONS);
  private readonly deviceId = inject(DEVICE_ID);
  private readonly importedListeners = new Set<
    (books: readonly BookRecord[]) => void
  >();
  private readonly errorState = signal<string | null>(null);
  private readonly progressState = signal<PublicationImportProgress | null>(
    null,
  );
  private readonly outcomesState = signal<readonly PublicationImportOutcome[]>(
    [],
  );
  private pendingBatch: Promise<unknown> = Promise.resolve();

  readonly error = this.errorState.asReadonly();
  readonly progress = this.progressState.asReadonly();
  readonly outcomes = this.outcomesState.asReadonly();

  cancelActiveBatch(): boolean {
    const progress = this.progressState();
    if (
      !progress?.currentFile ||
      progress.completed >= progress.total - 1 ||
      progress.cancellationRequested
    ) {
      return false;
    }
    this.progressState.set({ ...progress, cancellationRequested: true });
    return true;
  }

  importPublications(
    sources: readonly BookSource[],
    onProgress?: (progress: PublicationImportProgress) => void,
  ): Promise<PublicationImportResult> {
    return this.enqueueBatch(sources, onProgress);
  }

  retryPublication(
    batch: readonly PublicationImportOutcome[],
    index: number,
    source: BookSource,
  ): Promise<PublicationImportResult> {
    return this.enqueueBatch([source], undefined, { batch, index });
  }

  private enqueueBatch(
    sources: readonly BookSource[],
    onProgress?: (progress: PublicationImportProgress) => void,
    retry?: PublicationImportRetry,
  ): Promise<PublicationImportResult> {
    const batch = [...sources];
    const result = this.pendingBatch.then(async () => {
      if (
        retry &&
        (this.outcomesState() !== retry.batch ||
          retry.batch[retry.index]?.status !== 'failed')
      ) {
        throw new Error(
          'The import results changed. Choose a file to retry from the current results.',
        );
      }
      try {
        return await this.runBatch(
          batch,
          (progress) => {
            this.progressState.set(progress);
            try {
              onProgress?.(progress);
            } catch {
              // Progress reporting cannot invalidate a completed import.
            }
          },
          retry,
        );
      } finally {
        this.progressState.set(null);
      }
    });
    this.pendingBatch = result.catch(() => undefined);
    return result;
  }

  private async runBatch(
    sources: readonly BookSource[],
    reportProgress: (progress: PublicationImportProgress) => void,
    retry?: PublicationImportRetry,
  ): Promise<PublicationImportResult> {
    const books: BookRecord[] = [];
    const added: BookRecord[] = [];
    const duplicates: BookRecord[] = [];
    const repaired: BookRecord[] = [];
    const categories = { added, duplicate: duplicates, repaired };
    const failures: PublicationImportFailure[] = [];
    const outcomes: PublicationImportOutcome[] = [];
    if (sources.length === 0)
      return { books, added, duplicates, repaired, failures };
    const visibleBookIds = new Set(
      (await this.repository.listLogicalBooks()).flatMap((logicalBook) =>
        Object.values(logicalBook.variants).filter(
          (bookId): bookId is string => !!bookId,
        ),
      ),
    );
    for (const [completed, source] of sources.entries()) {
      if (this.progressState()?.cancellationRequested) break;
      reportProgress({
        completed,
        total: sources.length,
        currentFile: source.name,
      });
      let imported: BookRecord | null = null;
      let wasVisible = false;
      try {
        const importOutcome =
          await this.repository.importBookWithOutcome(source);
        imported = importOutcome.book;
        wasVisible = visibleBookIds.has(imported.id);
        const book = await this.enrichment.validateAndEnrich(imported);
        if (!wasVisible) {
          this.syncExclusions.include(book.id);
          await this.appendJournalEntry({
            entity: 'book',
            entityId: book.id,
            operation: 'upsert',
            payload: createBookSyncManifest(book, new Date().toISOString()),
          });
          // Optional synchronization preparation must not roll back validated
          // local bytes if the metadata read is temporarily unavailable.
          const logicalBook = await this.repository
            .findLogicalBookByVariant(book.id)
            .catch(() => null);
          if (logicalBook) {
            const changeId = `change:bootstrap:${this.deviceId}:${createOpaqueId()}`;
            await this.appendJournalEntry({
              entity: 'logical-book-change',
              entityId: changeId,
              operation: 'upsert',
              payload: {
                schemaVersion: 1,
                changeId,
                kind: 'bootstrap',
                parents: [],
                resultingBooks: [logicalBook],
                removedLogicalBookIds: [],
                variantEffects: [
                  {
                    operation: 'upsert',
                    variant: book,
                    objectPath: bookObjectPath(book),
                  },
                ],
                preferenceEffects: [],
                resolvesConflictIds: [],
                createdAt: book.importedAt,
                deviceId: this.deviceId,
                appVersion: '0.0.0',
              },
            });
          }
        }
        books.push(book);
        const status = importOutcome.repaired
          ? 'repaired'
          : wasVisible
            ? 'duplicate'
            : 'added';
        categories[status].push(book);
        outcomes.push({
          sourceName: source.name,
          status,
        });
        visibleBookIds.add(book.id);
      } catch (error) {
        if (imported && !wasVisible) {
          try {
            await this.repository.removeBook(imported.id);
          } catch {
            // Preserve the validation error; repository recovery can
            // quarantine any incomplete record left by failed cleanup.
          }
        }
        const failure = {
          sourceName: source.name,
          message:
            error instanceof Error
              ? error.message
              : 'The publication could not be imported',
        };
        failures.push(failure);
        outcomes.push({ ...failure, status: 'failed' });
      }
    }
    const completed = outcomes.length;
    const cancelled = sources.length - completed;
    for (const source of sources.slice(completed)) {
      outcomes.push({ sourceName: source.name, status: 'cancelled' });
    }
    this.outcomesState.set(
      retry
        ? retry.batch.map((outcome, index) =>
            index === retry.index ? outcomes[0] : outcome,
          )
        : outcomes,
    );
    reportProgress({
      completed,
      total: sources.length,
      currentFile: null,
    });
    if (books.length > 0) {
      for (const listener of this.importedListeners) {
        try {
          listener(books);
        } catch {
          // Observers cannot invalidate a completed import or starve others.
        }
      }
    }
    return {
      books,
      added,
      duplicates,
      repaired,
      failures,
      ...(cancelled > 0 ? { cancelled } : {}),
    };
  }

  async removePublication(book: BookRecord): Promise<void> {
    const wasExcluded = this.syncExclusions.isExcluded(book.id);
    this.syncExclusions.exclude(book.id);
    try {
      await this.repository.removeBook(book.id);
    } catch (error) {
      if (!wasExcluded) {
        this.syncExclusions.include(book.id);
      }
      throw error;
    }
    await this.appendJournalEntry({
      entity: 'book',
      entityId: book.id,
      operation: 'delete',
      payload: createBookSyncDeletionTombstone(book),
    });
  }

  onImported(listener: (books: readonly BookRecord[]) => void): () => void {
    this.importedListeners.add(listener);
    return () => this.importedListeners.delete(listener);
  }

  reportError(error: unknown): void {
    this.errorState.set(
      error instanceof Error ? error.message : 'The publication import failed',
    );
  }

  clearError(): void {
    this.errorState.set(null);
  }

  private async appendJournalEntry(operation: NewSyncOperation): Promise<void> {
    try {
      await this.syncJournal.append(operation);
    } catch {
      // A journal outage must never make a successfully imported book fail.
    }
  }
}
