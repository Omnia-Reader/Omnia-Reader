import {
  afterNextRender,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnDestroy,
  OnInit,
  inject,
  Injector,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule, MatMenuTrigger } from '@angular/material/menu';
import { Router } from '@angular/router';
import { LIBRARY_REPOSITORY } from '@omnia-reader/library/data-access';
import { PLATFORM_PORT } from '@omnia-reader/platform';
import {
  BookRecord,
  LogicalBookFormatPreference,
  LogicalBookRecord,
  MembershipReconciliation,
  MembershipReconciliationDecision,
  PublicationFormat,
  VariantAvailability,
} from '@omnia-reader/reader/domain';
import { firstValueFrom } from 'rxjs';
import { REMOTE_SYNC_ENABLED } from '../../app-capabilities';
import {
  createLogicalLibraryCards,
  isLibraryReadingStatus,
  isLibrarySortMode,
  LibraryBookProgressSummary,
  LogicalLibraryCard,
  LibraryReadingStatus,
  LibrarySortMode,
  LibraryViewMode,
  loadLibraryViewPreferences,
  saveLibraryViewPreferences,
  selectLogicalLibraryCards,
  summarizeReadingProgress,
} from './library-view';
import { PublicationEnrichmentService } from './publication-enrichment.service';
import {
  LibraryReturnSnapshot,
  LibraryReturnState,
} from './library-return-state';
import { PublicationAssociationService } from './publication-association.service';
import { PublicationExportService } from './publication-export.service';
import {
  describePublicationImportFailures,
  PublicationImportResult,
  PublicationImportService,
} from './publication-import.service';
import {
  RemovePublicationDialogComponent,
  RemovePublicationDialogData,
} from './remove-publication-dialog.component';
import { AssociatePublicationDialogComponent } from './associate-publication-dialog.component';
import { DetachPublicationDialogComponent } from './detach-publication-dialog.component';
import { PublicationRecoveryService } from './publication-recovery.service';
import { publicationRecoveryGuidance } from './publication-recovery-guidance';
import {
  RecoveryDiagnosticsData,
  RecoveryDiagnosticsDialogComponent,
} from './recovery-diagnostics-dialog.component';
import { ReconcileMembershipDialogComponent } from './reconcile-membership-dialog.component';

type FormatAction =
  | 'export'
  | 'remove'
  | 'add'
  | 'detach'
  | 'replace'
  | 'download';

const COVER_PREVIEW_BATCH_SIZE = 16;

@Component({
  selector: 'omnia-library-page',
  templateUrl: './library-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatDialogModule, MatIconModule, MatMenuModule],
})
export class LibraryPageComponent implements OnInit, OnDestroy {
  readonly formatBadgeButtonClass =
    'flex min-h-11 min-w-0 flex-[1_1_9rem] items-center gap-2 rounded-lg border border-stone-300 bg-white px-2 py-1 text-left text-sm font-medium text-stone-800 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-violet-700 data-[preferred=true]:border-violet-700 data-[preferred=true]:bg-violet-50 aria-disabled:text-stone-600';
  readonly formatBadgeMissingClass =
    'flex min-h-11 w-full items-center gap-2 rounded-lg border border-dashed border-stone-300 px-2 text-sm text-stone-700 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-violet-700 disabled:opacity-60';
  readonly formatRowClass = 'flex w-full min-w-0 flex-wrap items-center gap-1';
  readonly formatBadgeGlyphClass =
    '!size-[18px] shrink-0 !text-[18px] text-stone-500';

  private readonly repository = inject(LIBRARY_REPOSITORY);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly platform = inject(PLATFORM_PORT);
  private readonly publicationImports = inject(PublicationImportService);
  private readonly enrichment = inject(PublicationEnrichmentService);
  private readonly exporter = inject(PublicationExportService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);
  private readonly associations = inject(PublicationAssociationService);
  private readonly recovery = inject(PublicationRecoveryService);
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly returnState = inject(LibraryReturnState);
  private readonly initialViewPreferences = loadLibraryViewPreferences();
  private removeImportListener: (() => void) | null = null;
  private readonly enrichmentInFlight = new Set<string>();
  private readonly availabilityVerificationInFlight = new Set<string>();
  private readonly availabilityVerificationQueue: string[] = [];
  private availabilityVerificationTimer: number | null = null;
  private destroyed = false;
  private reloadGeneration = 0;
  hasLoaded = false;
  private readonly pendingAvailabilityRefresh = new Set<string>();
  books: readonly BookRecord[] = [];
  logicalBooks: readonly LogicalBookRecord[] = [];
  displayedBooks: readonly LogicalLibraryCard[] = [];
  private preferences: readonly LogicalBookFormatPreference[] = [];
  private availability: ReadonlyMap<string, VariantAvailability> = new Map();
  private progressPercentByVariant: ReadonlyMap<string, number> = new Map();
  coverUrls: ReadonlyMap<string, string> = new Map();
  progressSummaries: ReadonlyMap<string, LibraryBookProgressSummary> =
    new Map();
  searchQuery = '';
  readingStatus: LibraryReadingStatus = 'all';
  readonly readingStatusLabels = {
    all: 'All books',
    reading: 'In progress',
    finished: 'Finished',
    unread: 'Not started',
  } satisfies Record<LibraryReadingStatus, string>;
  sortMode: LibrarySortMode = this.initialViewPreferences.sortMode;
  viewMode: LibraryViewMode = this.initialViewPreferences.viewMode;
  resultSummary = '0 books';
  loading = true;
  importing = false;
  importSummary = '';
  readonly importOutcomes = this.publicationImports.outcomes;
  get importProgress() {
    return this.publicationImports.progress();
  }

  cancelImport(focusTarget: HTMLElement): void {
    if (this.publicationImports.cancelActiveBatch()) focusTarget.focus();
  }
  exportingBookId: string | null = null;
  refreshingMetadataId: string | null = null;
  removingBookId: string | null = null;
  addingLogicalBookId: string | null = null;
  recoveringVariantId: string | null = null;
  reconcilingConflictId: string | null = null;
  refreshing = false;
  openReconciliations: readonly MembershipReconciliation[] = [];
  readonly synchronizedRecoveryVariantIds = new Set<string>();
  readonly recoveryProgressPercentByVariant = new Map<string, number>();
  errorMessage: string | null = null;
  loadErrorMessage: string | null = null;
  statusMessage: string | null = null;
  readonly formatOrder: readonly PublicationFormat[] = ['epub', 'pdf'];
  readonly recoveryGuidance = publicationRecoveryGuidance;

  async ngOnInit(): Promise<void> {
    const snapshot = this.returnState.pending;
    this.returnState.pending = undefined;
    if (snapshot) {
      this.searchQuery = snapshot.searchQuery;
      this.readingStatus = snapshot.readingStatus;
    }
    this.removeImportListener = this.publicationImports.onImported((books) => {
      const refreshIds = books
        .filter((book) => this.availability.get(book.id)?.status !== 'healthy')
        .map((book) => book.id);
      void this.reload(new Set(refreshIds));
    });
    await this.reload();
    if (snapshot && !this.destroyed) {
      afterNextRender(
        {
          earlyRead: () => this.libraryReturnControl(snapshot),
          write: (control) => control?.focus(),
        },
        { injector: this.injector },
      );
    }
  }

  private libraryReturnControl(
    snapshot: LibraryReturnSnapshot,
  ): HTMLElement | null {
    const { control, logicalBookId } = snapshot;
    return (
      (control === 'card'
        ? null
        : this.document.getElementById(
            `format-eye-${logicalBookId}-${control}`,
          )) ??
      this.document.getElementById(`library-open-${logicalBookId}`) ??
      this.document.getElementById('library-search') ??
      this.document.getElementById('library-heading')
    );
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.removeImportListener?.();
    this.revokeCoverUrls();
    if (this.availabilityVerificationTimer !== null) {
      this.document.defaultView?.clearTimeout(
        this.availabilityVerificationTimer,
      );
    }
  }

  async importBooks(focusTarget?: { focus(): void }): Promise<void> {
    if (this.importing) return;
    const initialFocus = this.document.activeElement;
    this.importing = true;
    this.errorMessage = null;
    this.statusMessage = null;
    this.changeDetector.markForCheck();

    try {
      const sources = await this.platform.pickPublications();
      if (sources.length === 0) {
        if (focusTarget && !this.destroyed) {
          afterNextRender(
            { write: () => focusTarget.focus() },
            { injector: this.injector },
          );
        }
        return;
      }
      const result = await this.publicationImports.importPublications(sources);
      await this.reload();
      this.statusMessage = importStatusMessage(result);
      this.errorMessage = describePublicationImportFailures(result);
      if (this.destroyed) return;
      this.importSummary = [this.statusMessage, this.errorMessage]
        .filter(Boolean)
        .join(' ');
      afterNextRender(
        {
          write: () => {
            const active = this.document.activeElement;
            if (active === this.document.body || active === initialFocus) {
              this.document.getElementById('import-results-heading')?.focus();
            }
          },
        },
        { injector: this.injector },
      );
    } catch (error) {
      this.errorMessage =
        error instanceof Error ? error.message : 'The import failed';
    } finally {
      this.importing = false;
      this.changeDetector.markForCheck();
    }
  }

  async retryImport(index: number, row: HTMLElement): Promise<void> {
    if (this.importing) return;
    const batch = this.importOutcomes();
    if (batch[index]?.status !== 'failed') return;

    this.importing = true;
    this.errorMessage = null;
    this.statusMessage = null;
    this.changeDetector.markForCheck();
    try {
      const sources = await this.platform.pickPublications();
      if (sources.length === 0) return;
      if (sources.length !== 1) {
        this.errorMessage = 'Choose one replacement file at a time.';
        return;
      }
      // A retry only describes the replacement, not the entire batch.
      this.importSummary = '';
      const result = await this.publicationImports.retryPublication(
        batch,
        index,
        sources[0],
      );
      await this.reload();
      this.statusMessage = importStatusMessage(result);
      this.errorMessage = describePublicationImportFailures(result);
    } catch (error) {
      this.errorMessage =
        error instanceof Error ? error.message : 'The import failed';
    } finally {
      this.importing = false;
      this.changeDetector.markForCheck();
      row.focus();
    }
  }

  retryLibraryLoad(): Promise<void> {
    return this.reload();
  }

  updateSearchQuery(event: Event): void {
    this.searchQuery = (event.target as HTMLInputElement).value;
    this.updateDisplayedBooks();
  }

  clearSearch(): void {
    this.searchQuery = '';
    this.updateDisplayedBooks();
  }

  clearFilters(): void {
    this.searchQuery = '';
    this.readingStatus = 'all';
    this.updateDisplayedBooks();
  }

  updateReadingStatus(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    if (!isLibraryReadingStatus(value)) {
      return;
    }
    this.readingStatus = value;
    this.updateDisplayedBooks();
  }

  updateSortMode(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    if (!isLibrarySortMode(value)) {
      return;
    }
    this.sortMode = value;
    this.persistViewPreferences();
    this.updateDisplayedBooks();
  }

  setViewMode(viewMode: LibraryViewMode): void {
    if (this.viewMode === viewMode) {
      return;
    }
    this.viewMode = viewMode;
    this.persistViewPreferences();
  }

  async requestBookRemoval(
    book: BookRecord,
    focusTarget?: MatMenuTrigger,
  ): Promise<void> {
    if (this.exportingBookId || this.removingBookId) {
      return;
    }
    const owner = this.logicalBooks.find(
      (entry) => entry.variants[book.format] === book.id,
    );
    if (!owner) {
      this.errorMessage = 'The selected library entry is no longer available.';
      this.changeDetector.markForCheck();
      return;
    }
    const remainingFormat =
      this.formatOrder.find(
        (format) => format !== book.format && owner.variants[format],
      ) ?? null;

    const confirmed = await firstValueFrom(
      this.dialog
        .open<
          RemovePublicationDialogComponent,
          RemovePublicationDialogData,
          boolean
        >(RemovePublicationDialogComponent, {
          data: {
            book,
            remainingFormat,
            remoteSyncEnabled: REMOTE_SYNC_ENABLED,
          },
          autoFocus: 'first-tabbable',
          restoreFocus: !focusTarget,
          width: 'min(32rem, calc(100vw - 2rem))',
        })
        .afterClosed(),
    );
    focusTarget?.focus();
    if (!confirmed) {
      return;
    }
    await this.removeBook(book, owner);
  }

  async exportBook(book: BookRecord): Promise<void> {
    if (this.exportingBookId || this.removingBookId) {
      return;
    }
    this.exportingBookId = book.id;
    this.errorMessage = null;
    this.statusMessage = null;
    this.changeDetector.markForCheck();

    try {
      const result = await this.exporter.exportPublication(book);
      this.statusMessage =
        result === 'saved'
          ? `“${book.title}” exported as ${book.fileName}.`
          : `Export of “${book.title}” cancelled.`;
    } catch (error) {
      this.errorMessage =
        error instanceof Error ? error.message : 'The book export failed';
    } finally {
      this.exportingBookId = null;
      this.changeDetector.markForCheck();
    }
  }

  bookCoverUrl(bookId: string): string | null {
    return this.coverUrls.get(bookId) ?? null;
  }

  formatBadgeDisabled(
    card: LogicalLibraryCard,
    format: PublicationFormat,
  ): boolean {
    return card.availability[format]?.status !== 'healthy';
  }

  isAddingLogicalBook(): boolean {
    return this.addingLogicalBookId !== null;
  }

  formatActionAriaLabel(
    format: PublicationFormat,
    action: FormatAction,
    title: string,
  ): string {
    if (action === 'add') {
      return `Add ${format.toUpperCase()} for ${title}`;
    }
    if (action === 'export') {
      return `Export ${format.toUpperCase()} for ${title}`;
    }
    if (action === 'detach') {
      return `Separate ${format.toUpperCase()} from ${title}`;
    }
    if (action === 'replace') {
      return `Replace ${format.toUpperCase()} for ${title} from this device`;
    }
    if (action === 'download') {
      return `Download synchronized ${format.toUpperCase()} for ${title}`;
    }
    return `Remove ${format.toUpperCase()} for ${title}`;
  }

  hasMultipleVariants(card: LogicalLibraryCard): boolean {
    return (
      this.formatOrder.filter((format) => !!card.variants[format]).length > 1
    );
  }

  canRecoverFromSynchronization(book: BookRecord): boolean {
    return this.synchronizedRecoveryVariantIds.has(book.id);
  }

  async showRecoveryDiagnostics(
    book: BookRecord,
    focusTarget: MatMenuTrigger,
  ): Promise<void> {
    const availability = this.availability.get(book.id);
    if (
      availability?.status !== 'unavailable' &&
      availability?.status !== 'quarantined'
    ) {
      return;
    }
    await firstValueFrom(
      this.dialog
        .open<RecoveryDiagnosticsDialogComponent, RecoveryDiagnosticsData>(
          RecoveryDiagnosticsDialogComponent,
          {
            data: {
              format: book.format,
              availability,
              synchronizedCopyAvailable:
                this.canRecoverFromSynchronization(book),
            },
            restoreFocus: false,
            width: 'min(36rem, calc(100vw - 2rem))',
          },
        )
        .afterClosed(),
    );
    if (!this.destroyed) focusTarget.focus();
  }

  recoveryProgress(book: BookRecord): number | null {
    return this.recoveryProgressPercentByVariant.get(book.id) ?? null;
  }

  formatBadgeLabel(
    card: LogicalLibraryCard,
    format: PublicationFormat,
    progressPercent: number | null,
  ): string {
    const displayLabel = format.toUpperCase();
    if (!card.variants[format]) return `Add ${displayLabel}`;
    const availability = card.availability[format];
    if (!availability || availability.status === 'checking') {
      return `${displayLabel} (Checking)`;
    }
    if (availability.status === 'healthy') {
      return `${progressPercent ? 'Resume' : 'Read'} ${displayLabel}`;
    }
    const state =
      availability.status === 'unavailable' ? 'Unavailable' : 'Quarantined';
    return `${displayLabel} (${state}: ${availability.cause.replace(/-/g, ' ')})`;
  }

  formatBadgeGlyph(format: PublicationFormat): string {
    return format === 'pdf' ? 'picture_as_pdf' : 'menu_book';
  }

  formatBadgePercentValue(
    card: LogicalLibraryCard,
    format: PublicationFormat,
  ): number | null {
    const availability = card.availability[format];
    if (!availability || availability.status !== 'healthy') {
      return null;
    }
    const percent = this.formatBadgeRawPercent(card, format);
    if (!Number.isFinite(percent)) {
      return null;
    }
    if (percent <= 0) {
      return 0;
    }
    return Math.max(1, Math.min(100, Math.round(percent)));
  }

  private formatBadgeRawPercent(
    card: LogicalLibraryCard,
    format: PublicationFormat,
  ): number {
    const variant = card.variants[format];
    if (!variant) {
      return Number.NaN;
    }
    if (!this.progressPercentByVariant.has(variant.id)) {
      return Number.NaN;
    }
    return this.progressPercentByVariant.get(variant.id) ?? 0;
  }

  async activateFormatBadge(
    card: LogicalLibraryCard,
    format: PublicationFormat,
  ): Promise<void> {
    const availability = card.availability[format];
    if (!availability || availability.status !== 'healthy') {
      const state = availability
        ? availabilityLabel(availability)
        : 'not ready yet';
      this.statusMessage =
        `${format.toUpperCase()} for “${card.title}” is ${state}. ${this.recoveryGuidance(availability)}`.trim();
      this.focusFormatBadge(card.id, format);
      this.changeDetector.markForCheck();
      return;
    }
    await this.readFormat(card, format);
  }

  async addFormat(
    card: LogicalLibraryCard,
    format: PublicationFormat,
  ): Promise<void> {
    if (this.addingLogicalBookId) return;
    this.addingLogicalBookId = card.logicalBook.id;
    this.errorMessage = null;
    this.statusMessage = null;
    this.changeDetector.markForCheck();
    try {
      const sources = await this.platform.pickPublications();
      const result = await this.associations.addFormat(
        card.logicalBook.id,
        sources,
      );
      if (result.status === 'cancelled') {
        this.statusMessage = `Adding a format to “${card.logicalBook.title}” was cancelled.`;
      } else if (result.status === 'invalid-selection') {
        this.errorMessage = 'Choose exactly one EPUB or PDF file to add.';
      } else if (result.status === 'added') {
        await this.reload();
        this.statusMessage = `Format added to “${card.logicalBook.title}”${
          result.syncPending ? '; synchronization remains pending.' : '.'
        }`;
      } else if (result.status === 'belongs-to-other-book') {
        const owner = await this.repository.getLogicalBook(
          result.logicalBookId,
        );
        if (!owner) {
          this.errorMessage =
            'That publication belongs to an entry that is no longer available. Reload the library and try again.';
        } else {
          this.statusMessage =
            'That exact publication already belongs to another library entry. Confirm whether to associate the entries.';
          await this.associateLogicalCandidates(card, [owner], format);
        }
      } else if (result.status === 'already-member') {
        this.statusMessage = `That exact format is already part of “${card.logicalBook.title}”.`;
      } else {
        await this.reload();
        this.errorMessage = `“${card.logicalBook.title}” already has a ${format.toUpperCase()} source in that format slot.`;
      }
    } catch (error) {
      this.errorMessage =
        error instanceof Error
          ? error.message
          : 'Unable to add the selected format';
    } finally {
      this.addingLogicalBookId = null;
      this.changeDetector.markForCheck();
      this.focusFormatBadge(card.logicalBook.id, format);
    }
  }

  private async associateLogicalCandidates(
    card: LogicalLibraryCard,
    candidates: readonly LogicalBookRecord[],
    format: PublicationFormat,
  ): Promise<void> {
    const sourceId = await firstValueFrom(
      this.dialog
        .open(AssociatePublicationDialogComponent, {
          data: {
            destination: card.logicalBook,
            destinationPreferredFormat: card.preferredFormat ?? null,
            candidates,
            format,
          },
          autoFocus: 'first-tabbable',
          restoreFocus: true,
          width: 'min(36rem, calc(100vw - 2rem))',
        })
        .afterClosed(),
    );
    if (!sourceId) return;
    const result = await this.associations.associate(
      card.logicalBook.id,
      sourceId,
    );
    await this.reload();
    this.statusMessage = `Existing formats associated with “${card.title}”${
      result.syncPending ? '; synchronization remains pending.' : '.'
    }`;
    this.focusFormatBadge(card.logicalBook.id, format);
  }

  async readFormat(
    card: LogicalLibraryCard,
    format: PublicationFormat,
    control: 'card' | PublicationFormat = format,
  ): Promise<void> {
    const variant = card.variants[format];
    if (!variant) return;
    const opened = await this.repository.openHealthyVariant(variant.id);
    if (this.destroyed || this.returnState.pending) return;
    if (opened.availability.status !== 'healthy') {
      this.availability = new Map(this.availability).set(
        variant.id,
        opened.availability,
      );
      this.rebuildLogicalCards();
      this.errorMessage = `${format.toUpperCase()} is ${availabilityLabel(
        opened.availability,
      )}. ${this.recoveryGuidance(opened.availability)}`.trim();
      this.changeDetector.markForCheck();
      await this.probeSynchronizedRecovery(variant);
      return;
    }
    const snapshot: LibraryReturnSnapshot = {
      searchQuery: this.searchQuery,
      readingStatus: this.readingStatus,
      logicalBookId: card.id,
      control,
    };
    this.returnState.pending = snapshot;
    let navigated = false;
    try {
      navigated = await this.router.navigate(
        ['/reader', variant.id],
        control === 'card' ? undefined : { queryParams: { explicitFormat: 1 } },
      );
    } finally {
      if (!navigated && this.returnState.pending === snapshot) {
        this.returnState.pending = undefined;
      }
    }
  }

  async openPreferredFormat(card: LogicalLibraryCard): Promise<void> {
    const format = this.healthyOpenFormat(card);
    if (!format) {
      this.statusMessage = `No readable format is currently available for “${card.title}”. Use a replacement action to restore a source.`;
      this.changeDetector.markForCheck();
      return;
    }
    await this.readFormat(card, format, 'card');
  }

  isPreferredFormat(
    card: LogicalLibraryCard,
    format: PublicationFormat,
  ): boolean {
    return this.hasMultipleVariants(card) && card.preferredFormat === format;
  }

  isFormatActionDisabled(): boolean {
    return (
      this.exportingBookId !== null ||
      this.removingBookId !== null ||
      this.refreshingMetadataId !== null ||
      this.recoveringVariantId !== null
    );
  }

  async refreshFormatMetadata(
    book: BookRecord,
    focusTarget: MatMenuTrigger,
  ): Promise<void> {
    if (this.isFormatActionDisabled()) return;
    if (this.enrichmentInFlight.has(book.id)) {
      this.statusMessage = `Metadata is already being read for “${book.title}”.`;
      this.changeDetector.markForCheck();
      return;
    }
    this.enrichmentInFlight.add(book.id);
    this.refreshingMetadataId = book.id;
    this.errorMessage = null;
    this.statusMessage = `Refreshing metadata for “${book.title}”…`;
    this.changeDetector.markForCheck();
    try {
      const updated = await this.enrichment.refreshMetadata(book);
      await this.reload();
      this.statusMessage = this.loadErrorMessage
        ? null
        : `Metadata refreshed for “${updated.title}”.`;
    } catch (error) {
      this.statusMessage = null;
      const detail =
        error instanceof Error ? error.message : 'Unknown metadata error';
      this.errorMessage = `Could not refresh metadata for “${book.title}”. ${detail}`;
    } finally {
      this.enrichmentInFlight.delete(book.id);
      this.refreshingMetadataId = null;
      if (!this.destroyed) {
        this.changeDetector.markForCheck();
        afterNextRender(
          { write: () => focusTarget.focus() },
          { injector: this.injector },
        );
      }
    }
  }

  async replaceVariantLocally(book: BookRecord): Promise<void> {
    if (this.isFormatActionDisabled()) return;
    this.recoveringVariantId = book.id;
    this.errorMessage = null;
    this.statusMessage = null;
    this.changeDetector.markForCheck();
    try {
      const result = await this.recovery.replaceFromPicker(book);
      if (result.status === 'cancelled') {
        this.statusMessage = `Replacement of ${book.format.toUpperCase()} for “${book.title}” was cancelled.`;
      } else if (result.status === 'invalid-selection') {
        this.errorMessage = 'Choose exactly one matching publication file.';
      } else {
        await this.reload(new Set([book.id]));
        this.statusMessage = `${book.format.toUpperCase()} for “${book.title}” was restored from this device.`;
      }
    } catch (error) {
      this.errorMessage =
        error instanceof Error
          ? error.message
          : 'Unable to replace the publication';
    } finally {
      this.recoveringVariantId = null;
      this.changeDetector.markForCheck();
      this.focusFormatBadgeByVariant(book.id);
    }
  }

  async recoverVariantFromSynchronization(book: BookRecord): Promise<void> {
    if (this.isFormatActionDisabled()) return;
    this.recoveringVariantId = book.id;
    this.errorMessage = null;
    this.statusMessage = `Downloading synchronized ${book.format.toUpperCase()} for “${book.title}”…`;
    this.recoveryProgressPercentByVariant.delete(book.id);
    this.changeDetector.markForCheck();
    try {
      await this.recovery.replaceFromSynchronization(book, {
        onProgress: (progress) => {
          const percent =
            progress.totalBytes > 0
              ? Math.round(
                  (100 * progress.transferredBytes) / progress.totalBytes,
                )
              : 0;
          this.recoveryProgressPercentByVariant.set(book.id, percent);
          this.changeDetector.markForCheck();
        },
      });
      await this.reload(new Set([book.id]));
      this.statusMessage = `${book.format.toUpperCase()} for “${book.title}” was restored from synchronization.`;
    } catch (error) {
      this.statusMessage = null;
      this.errorMessage =
        error instanceof Error
          ? error.message
          : 'Unable to download the synchronized publication';
      await this.probeSynchronizedRecovery(book);
    } finally {
      this.recoveryProgressPercentByVariant.delete(book.id);
      this.recoveringVariantId = null;
      this.changeDetector.markForCheck();
      this.focusFormatBadgeByVariant(book.id);
    }
  }

  async requestVariantDetach(
    card: LogicalLibraryCard,
    book: BookRecord,
    focusTarget?: MatMenuTrigger,
  ): Promise<void> {
    if (!this.hasMultipleVariants(card) || this.isFormatActionDisabled())
      return;
    const confirmed = await firstValueFrom(
      this.dialog
        .open(DetachPublicationDialogComponent, {
          data: { book, logicalTitle: card.title },
          autoFocus: 'first-tabbable',
          restoreFocus: !focusTarget,
          width: 'min(32rem, calc(100vw - 2rem))',
        })
        .afterClosed(),
    );
    focusTarget?.focus();
    if (!confirmed) return;
    this.removingBookId = book.id;
    this.errorMessage = null;
    this.statusMessage = null;
    try {
      const result = await this.associations.detach(
        card.logicalBook.id,
        book.id,
      );
      await this.reload();
      this.statusMessage = `${book.format.toUpperCase()} was separated from “${card.title}”${
        result.syncPending ? '; synchronization remains pending.' : '.'
      }`;
    } catch (error) {
      this.errorMessage =
        error instanceof Error
          ? error.message
          : 'Unable to separate the format';
    } finally {
      this.removingBookId = null;
      this.changeDetector.markForCheck();
    }
  }

  async reviewMembershipReconciliation(
    conflict: MembershipReconciliation,
  ): Promise<void> {
    if (this.reconcilingConflictId) return;
    const decision = await firstValueFrom(
      this.dialog
        .open<
          ReconcileMembershipDialogComponent,
          MembershipReconciliation,
          MembershipReconciliationDecision | null
        >(ReconcileMembershipDialogComponent, {
          data: conflict,
          autoFocus: 'first-tabbable',
          restoreFocus: true,
          width: 'min(42rem, calc(100vw - 2rem))',
        })
        .afterClosed(),
    );
    if (!decision) return;
    this.reconcilingConflictId = conflict.conflictId;
    this.errorMessage = null;
    this.statusMessage = null;
    this.changeDetector.markForCheck();
    try {
      const result = await this.associations.reconcile(
        conflict.conflictId,
        decision,
      );
      await this.reload();
      this.statusMessage = `Format grouping conflict resolved${
        result.syncPending ? '; synchronization remains pending.' : '.'
      }`;
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'Unknown error';
      this.errorMessage = `Unable to resolve format grouping: ${detail}`;
    } finally {
      this.reconcilingConflictId = null;
      this.changeDetector.markForCheck();
    }
  }

  private async reload(
    forceAvailabilityVariantIds: ReadonlySet<string> = new Set(),
  ): Promise<void> {
    if (this.destroyed) return;
    const generation = ++this.reloadGeneration;
    for (const id of forceAvailabilityVariantIds) {
      this.pendingAvailabilityRefresh.add(id);
    }
    const refreshIds = new Set(this.pendingAvailabilityRefresh);
    const isCurrent = () =>
      !this.destroyed && generation === this.reloadGeneration;
    const initialLoad = !this.hasLoaded;
    this.loading = initialLoad;
    this.refreshing = !initialLoad;
    this.loadErrorMessage = null;
    this.changeDetector.markForCheck();
    try {
      const [books, logicalBooks, openReconciliations] = await Promise.all([
        this.repository.listBooks(),
        this.repository.listLogicalBooks(),
        this.repository.listOpenMembershipReconciliations(),
      ]);
      const variantIds = [
        ...new Set(
          logicalBooks.flatMap((logicalBook) =>
            Object.values(logicalBook.variants).filter(
              (id): id is string => !!id,
            ),
          ),
        ),
      ];
      const variantIdSet = new Set(variantIds);
      const retainedAvailability = new Map(
        [...this.availability].filter(
          ([variantId]) =>
            variantIdSet.has(variantId) && !refreshIds.has(variantId),
        ),
      );
      const unresolvedVariantIds = variantIds.filter(
        (variantId) => !retainedAvailability.has(variantId),
      );
      const availabilityPromise =
        unresolvedVariantIds.length > 0
          ? this.repository.resolveVariantAvailability(unresolvedVariantIds)
          : Promise.resolve(new Map<string, VariantAvailability>());
      const [progressResult, resolvedAvailability, preferences] =
        await Promise.all([
          this.repository
            .listProgress()
            .then((records) => ({ records, available: true as const }))
            .catch(() => ({ records: [], available: false as const })),
          availabilityPromise,
          Promise.all(
            logicalBooks.map((logicalBook) =>
              this.repository.getLogicalBookFormatPreference(logicalBook.id),
            ),
          ),
        ]);
      if (!isCurrent()) return;
      this.hasLoaded = true;
      this.pendingAvailabilityRefresh.clear();
      this.books = books;
      this.logicalBooks = logicalBooks;
      this.openReconciliations = openReconciliations;
      this.availability = new Map([
        ...retainedAvailability,
        ...resolvedAvailability,
      ]);
      this.preferences = preferences.filter(
        (preference): preference is LogicalBookFormatPreference => !!preference,
      );
      const bookIds = new Set(books.map((book) => book.id));
      if (progressResult.available) {
        this.progressSummaries = new Map(
          progressResult.records
            .filter((progress) => bookIds.has(progress.bookId))
            .map(
              (progress) =>
                [progress.bookId, summarizeReadingProgress(progress)] as const,
            ),
        );
        this.progressPercentByVariant = new Map(
          progressResult.records
            .filter((progress) => bookIds.has(progress.bookId))
            .map((progress) => [
              progress.bookId,
              100 *
                Math.min(
                  1,
                  Math.max(
                    0,
                    Number.isFinite(
                      progress.locator.locations?.totalProgression ??
                        progress.furthestTotalProgression,
                    )
                      ? (progress.locator.locations?.totalProgression ??
                          progress.furthestTotalProgression)
                      : 0,
                  ),
                ),
            ]),
        );
      }
      this.rebuildLogicalCards();
      void this.probeUnhealthySynchronizedRecoveries();
      void this.loadCoverPreviews(logicalBooks, books, isCurrent);
    } catch (error) {
      if (isCurrent()) {
        this.loadErrorMessage =
          error instanceof Error ? error.message : 'Unable to load the library';
      }
    } finally {
      if (isCurrent()) {
        this.loading = false;
        this.refreshing = false;
        this.changeDetector.markForCheck();
        this.enqueueCheckingAvailabilityVerification();
      }
    }
  }

  private async removeBook(
    book: BookRecord,
    expectedOwner: LogicalBookRecord,
  ): Promise<void> {
    this.removingBookId = book.id;
    this.errorMessage = null;
    this.statusMessage = null;
    this.changeDetector.markForCheck();
    try {
      const logicalBook = await this.repository.findLogicalBookByVariant(
        book.id,
      );
      if (!logicalBook) {
        throw new Error('The selected library entry is no longer available');
      }
      if (
        logicalBook.id !== expectedOwner.id ||
        this.formatOrder.some(
          (format) =>
            logicalBook.variants[format] !== expectedOwner.variants[format],
        )
      ) {
        await this.reload();
        throw new Error(
          'The book’s formats changed. Review the current card and confirm again.',
        );
      }
      const result = await this.associations.deleteVariant(
        logicalBook.id,
        book.id,
      );
      await this.reload();
      if (!this.loadErrorMessage) {
        let removalScope = ' from this device.';
        if (REMOTE_SYNC_ENABLED) {
          removalScope = result.syncPending
            ? '; synchronization remains pending.'
            : ' and queued for synchronization.';
        }
        this.statusMessage = `“${book.title}” removed${removalScope}`;
      }
    } catch (error) {
      const detail =
        error instanceof Error ? error.message : 'Unknown storage error';
      this.errorMessage = `Unable to remove “${book.title}”: ${detail}`;
    } finally {
      this.removingBookId = null;
      this.changeDetector.markForCheck();
    }
  }

  private scheduleEnrichment(
    books: readonly BookRecord[],
    booksWithCovers: ReadonlySet<string>,
  ): void {
    for (const book of books) {
      if (
        book.coverState === 'unavailable' ||
        (book.coverState === 'available' && booksWithCovers.has(book.id)) ||
        this.enrichmentInFlight.has(book.id)
      ) {
        continue;
      }
      this.enrichmentInFlight.add(book.id);
      void this.enrichBook(book);
    }
  }

  private async enrichBook(book: BookRecord): Promise<void> {
    try {
      const enriched = await this.enrichment.enrich(book);
      const cover = await this.repository.getBookCover(book.id);
      if (this.destroyed || !this.books.includes(book)) {
        return;
      }
      this.books = this.books.map((candidate) =>
        candidate.id === enriched.id ? enriched : candidate,
      );
      this.updateDisplayedBooks();
      if (cover) {
        this.setCoverUrl(book.id, cover);
      }
      this.changeDetector.markForCheck();
    } catch {
      // A damaged optional cover must not make the library unavailable.
    } finally {
      this.enrichmentInFlight.delete(book.id);
    }
  }

  private updateDisplayedBooks(): void {
    const cards = createLogicalLibraryCards(
      this.logicalBooks,
      this.books,
      [],
      this.availability,
      this.preferences,
    ).map((card) => ({
      ...card,
      progress: Object.fromEntries(
        Object.entries(card.variants).flatMap(([format, variant]) => {
          const summary = variant
            ? this.progressSummaries.get(variant.id)
            : null;
          return summary ? [[format, summary]] : [];
        }),
      ),
    }));
    this.displayedBooks = selectLogicalLibraryCards(
      cards,
      this.searchQuery,
      this.sortMode,
      this.readingStatus,
    );
    const total = this.logicalBooks.length;
    const shown = this.displayedBooks.length;
    this.resultSummary =
      this.searchQuery.trim() || this.readingStatus !== 'all'
        ? `Showing ${shown} of ${total} ${total === 1 ? 'book' : 'books'}`
        : `${total} ${total === 1 ? 'book' : 'books'}`;
    this.changeDetector.markForCheck();
    this.enqueueCheckingAvailabilityVerification();
  }

  private rebuildLogicalCards(): void {
    this.updateDisplayedBooks();
  }

  private async verifyCheckingVariant(variantId: string): Promise<void> {
    const checking = this.availability.get(variantId);
    if (
      this.destroyed ||
      checking?.status !== 'checking' ||
      this.availabilityVerificationInFlight.has(variantId)
    ) {
      return;
    }
    this.availabilityVerificationInFlight.add(variantId);
    try {
      const verified = await this.repository.openHealthyVariant(variantId);
      if (this.destroyed || this.availability.get(variantId) !== checking)
        return;
      this.availability = new Map(this.availability).set(
        variantId,
        verified.availability,
      );
      this.rebuildLogicalCards();
    } catch {
      if (this.destroyed || this.availability.get(variantId) !== checking)
        return;
      this.availability = new Map(this.availability).set(variantId, {
        status: 'unavailable',
        cause: 'inaccessible',
      });
      this.rebuildLogicalCards();
    } finally {
      this.availabilityVerificationInFlight.delete(variantId);
      if (!this.destroyed) this.enqueueCheckingAvailabilityVerification();
    }
  }

  private enqueueCheckingAvailabilityVerification(): void {
    if (!this.document.defaultView?.IntersectionObserver) return;
    const priorityVariantIds = this.displayedBooks.flatMap((card) =>
      Object.values(card.variants)
        .filter((variant): variant is BookRecord => !!variant)
        .map((variant) => variant.id),
    );
    const eligible = (variantId: string) =>
      this.availability.get(variantId)?.status === 'checking' &&
      !this.availabilityVerificationInFlight.has(variantId);
    const priority = [...new Set(priorityVariantIds)].filter(eligible);
    const prioritySet = new Set(priority);
    const queued = this.availabilityVerificationQueue.filter(
      (variantId) => eligible(variantId) && !prioritySet.has(variantId),
    );
    const queuedSet = new Set([...priority, ...queued]);
    const remaining = [...this.availability.keys()].filter(
      (variantId) => eligible(variantId) && !queuedSet.has(variantId),
    );
    this.availabilityVerificationQueue.splice(
      0,
      this.availabilityVerificationQueue.length,
      ...priority,
      ...queued,
      ...remaining,
    );
    this.scheduleNextAvailabilityVerification();
  }

  private scheduleNextAvailabilityVerification(): void {
    const view = this.document.defaultView;
    if (
      !view ||
      this.destroyed ||
      this.availabilityVerificationTimer !== null ||
      this.availabilityVerificationQueue.length === 0
    ) {
      return;
    }
    this.availabilityVerificationTimer = view.setTimeout(() => {
      this.availabilityVerificationTimer = null;
      const variantId = this.availabilityVerificationQueue.shift();
      if (!variantId || this.destroyed) return;
      void this.verifyCheckingVariant(variantId).finally(() =>
        this.scheduleNextAvailabilityVerification(),
      );
    }, 0);
  }

  private focusFormatBadge(
    logicalBookId: string,
    format: PublicationFormat,
  ): void {
    if (this.destroyed) return;
    afterNextRender(
      {
        earlyRead: () =>
          this.document.getElementById(`format-eye-${logicalBookId}-${format}`),
        write: (badge) => badge?.focus(),
      },
      { injector: this.injector },
    );
  }

  private preferredFormat(card: LogicalLibraryCard): PublicationFormat | null {
    if (card.preferredFormat && card.variants[card.preferredFormat]) {
      return card.preferredFormat;
    }
    return this.formatOrder.find((format) => !!card.variants[format]) ?? null;
  }

  private healthyOpenFormat(
    card: LogicalLibraryCard,
  ): PublicationFormat | null {
    const preferred = this.preferredFormat(card);
    if (
      preferred &&
      card.variants[preferred] &&
      isOpenableAvailability(card.availability[preferred])
    ) {
      return preferred;
    }
    return (
      this.formatOrder.find(
        (format) =>
          !!card.variants[format] &&
          isOpenableAvailability(card.availability[format]),
      ) ?? null
    );
  }

  private async probeUnhealthySynchronizedRecoveries(): Promise<void> {
    const currentIds = new Set(this.books.map((book) => book.id));
    for (const variantId of this.synchronizedRecoveryVariantIds) {
      if (!currentIds.has(variantId)) {
        this.synchronizedRecoveryVariantIds.delete(variantId);
      }
    }
    const unhealthy = this.books.filter(
      (book) => this.availability.get(book.id)?.status !== 'healthy',
    );
    await Promise.all(
      unhealthy.map((book) => this.probeSynchronizedRecovery(book)),
    );
  }

  private async probeSynchronizedRecovery(book: BookRecord): Promise<void> {
    const availability = this.availability.get(book.id);
    const descriptor = await this.recovery.synchronizedReplacement(book);
    if (
      this.destroyed ||
      !this.books.includes(book) ||
      this.availability.get(book.id) !== availability
    )
      return;
    if (descriptor) {
      this.synchronizedRecoveryVariantIds.add(book.id);
    } else {
      this.synchronizedRecoveryVariantIds.delete(book.id);
    }
    this.changeDetector.markForCheck();
  }

  private focusFormatBadgeByVariant(variantId: string): void {
    const card = this.displayedBooks.find((candidate) =>
      this.formatOrder.some(
        (format) => candidate.variants[format]?.id === variantId,
      ),
    );
    const format = card
      ? this.formatOrder.find(
          (candidate) => card.variants[candidate]?.id === variantId,
        )
      : null;
    if (card && format) this.focusFormatBadge(card.id, format);
  }

  private persistViewPreferences(): void {
    saveLibraryViewPreferences({
      viewMode: this.viewMode,
      sortMode: this.sortMode,
    });
  }

  private async loadCoverPreviews(
    logicalBooks: readonly LogicalBookRecord[],
    books: readonly BookRecord[],
    isCurrent: () => boolean,
  ): Promise<void> {
    const activeIds = new Set<string>(logicalBooks.map(({ id }) => id));
    const retainedUrls = new Map(this.coverUrls);
    for (const [id, url] of retainedUrls) {
      if (!activeIds.has(id)) {
        URL.revokeObjectURL(url);
        retainedUrls.delete(id);
      }
    }
    this.coverUrls = retainedUrls;

    const booksWithCovers = new Set<string>();
    for (
      let offset = 0;
      offset < logicalBooks.length;
      offset += COVER_PREVIEW_BATCH_SIZE
    ) {
      if (!isCurrent()) return;
      const batch = logicalBooks.slice(
        offset,
        offset + COVER_PREVIEW_BATCH_SIZE,
      );
      const previews = await Promise.all(
        batch.map(async ({ id }) => ({
          id,
          cover: await this.repository
            .getLogicalBookCover(id)
            .catch(() => null),
        })),
      );
      if (!isCurrent()) return;

      const urls = new Map(this.coverUrls);
      for (const { id, cover } of previews) {
        try {
          const nextUrl = cover ? URL.createObjectURL(cover) : null;
          const previous = urls.get(id);
          if (previous) URL.revokeObjectURL(previous);
          if (nextUrl) {
            booksWithCovers.add(id);
            urls.set(id, nextUrl);
          } else {
            urls.delete(id);
          }
        } catch {
          // A preview failure only affects this cover.
        }
      }
      this.coverUrls = urls;
      this.changeDetector.markForCheck();
    }
    if (isCurrent()) this.scheduleEnrichment(books, booksWithCovers);
  }

  private setCoverUrl(bookId: string, cover: Blob): void {
    const urls = new Map(this.coverUrls);
    const existing = urls.get(bookId);
    if (existing) {
      URL.revokeObjectURL(existing);
    }
    urls.set(bookId, URL.createObjectURL(cover));
    this.coverUrls = urls;
  }

  private revokeCoverUrls(): void {
    for (const url of this.coverUrls.values()) {
      URL.revokeObjectURL(url);
    }
    this.coverUrls = new Map();
  }
}

function importStatusMessage(result: PublicationImportResult): string | null {
  const completed = completedImportStatusMessage(result);
  if (!result.cancelled) return completed;
  const skipped = `Import stopped. ${result.cancelled} ${result.cancelled === 1 ? 'file' : 'files'} skipped.`;
  return completed ? `${completed} ${skipped}` : skipped;
}

function completedImportStatusMessage(
  result: PublicationImportResult,
): string | null {
  const added = result.added.length;
  const duplicates = result.duplicates.length;
  const repaired = result.repaired.length;
  if (repaired > 0) {
    const parts = [
      `${repaired} ${repaired === 1 ? 'copy' : 'copies'} repaired`,
    ];
    if (added > 0) parts.push(`${added} added`);
    if (duplicates > 0) parts.push(`${duplicates} already in your library`);
    if (result.failures.length > 0)
      parts.push(`${result.failures.length} failed`);
    return parts.join('; ') + '.';
  }
  if (added === 0 && duplicates === 0) {
    return null;
  }
  if (added === 1 && duplicates === 0) {
    return `“${result.added[0].title}” added to your library.`;
  }
  if (added === 0 && duplicates === 1) {
    return `“${result.duplicates[0].title}” is already in your library.`;
  }
  if (duplicates === 0) {
    return `${added} books added to your library.`;
  }
  if (added === 0) {
    return `${duplicates} selected books are already in your library.`;
  }
  return `${added} ${added === 1 ? 'book' : 'books'} added; ${duplicates} ${
    duplicates === 1 ? 'is' : 'are'
  } already in your library.`;
}

function availabilityLabel(availability: VariantAvailability): string {
  if (availability.status === 'healthy') return 'ready';
  if (availability.status === 'checking') return 'still being checked';
  return `${availability.status}: ${availability.cause.replace(/-/g, ' ')}`;
}

function isOpenableAvailability(
  availability: VariantAvailability | undefined,
): boolean {
  return (
    availability?.status === 'healthy' || availability?.status === 'checking'
  );
}
