import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { LIBRARY_REPOSITORY } from '@omnia-reader/library/data-access';
import { PLATFORM_PORT } from '@omnia-reader/platform';
import {
  BookRecord,
  LibraryRepository,
  logicalBookFromVariant,
  MembershipReconciliation,
  PlatformPort,
  ReadingProgress,
} from '@omnia-reader/reader/domain';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LibraryPageComponent } from './library-page.component';
import { PublicationAssociationService } from './publication-association.service';
import { PublicationEnrichmentService } from './publication-enrichment.service';
import { PublicationExportService } from './publication-export.service';
import { PublicationRecoveryService } from './publication-recovery.service';
import {
  PublicationImportOutcome,
  PublicationImportProgress,
  PublicationImportService,
} from './publication-import.service';

describe('LibraryPageComponent', () => {
  const book: BookRecord = {
    id: `sha256:${'b'.repeat(64)}`,
    format: 'epub',
    fileName: 'owned-book.epub',
    mediaType: 'application/epub+zip',
    size: 1024,
    title: 'Owned book',
    authors: ['Reader'],
    importedAt: '2026-07-26T00:00:00.000Z',
    coverState: 'unavailable',
  };
  const ownedBookSource = {
    name: book.fileName,
    mediaType: book.mediaType,
    open: async () => new Blob(),
  };
  const secondBook: BookRecord = {
    id: `sha256:${'c'.repeat(64)}`,
    format: 'pdf',
    fileName: 'owned-book.pdf',
    mediaType: 'application/pdf',
    size: 1024,
    title: 'Owned book',
    authors: ['Reader'],
    importedAt: '2026-07-26T00:00:00.000Z',
    coverState: 'unavailable',
  };
  const repository = {
    listBooks: vi.fn(),
    listLogicalBooks: vi.fn(),
    listProgress: vi.fn(),
    getBookCover: vi.fn(),
    getLogicalBookCover: vi.fn(),
    getLogicalBookFormatPreference: vi.fn(),
    resolveVariantAvailability: vi.fn(),
    openHealthyVariant: vi.fn(),
    findLogicalBookByVariant: vi.fn(),
    listOpenMembershipReconciliations: vi.fn(),
    removeBook: vi.fn(),
  };
  const platform = {
    kind: 'web',
    supportsStreamingFileSave: false,
    pickPublications: vi.fn(),
  };
  const publicationImports = {
    progress: vi.fn<() => PublicationImportProgress | null>(),
    cancelActiveBatch: vi.fn(),
    outcomes: vi.fn<() => PublicationImportOutcome[]>(),
    onImported: vi.fn(),
    importPublications: vi.fn(),
    removePublication: vi.fn(),
  };
  const enrichment = {
    enrich: vi.fn(),
  };
  const exporter = {
    exportPublication: vi.fn(),
  };
  const recovery = {
    replaceFromPicker: vi.fn(),
    synchronizedReplacement: vi.fn(),
    replaceFromSynchronization: vi.fn(),
  };
  const associations = {
    addFormat: vi.fn(),
    compatibleCandidates: vi.fn(),
    associate: vi.fn(),
    deleteVariant: vi.fn(),
    detach: vi.fn(),
    reconcile: vi.fn(),
  };
  beforeEach(async () => {
    vi.clearAllMocks();
    repository.listBooks.mockResolvedValue([book]);
    repository.listLogicalBooks.mockImplementation(async () =>
      (await repository.listBooks()).map((variant: BookRecord) =>
        logicalBookFromVariant(variant),
      ),
    );
    repository.listProgress.mockResolvedValue([]);
    repository.getBookCover.mockResolvedValue(null);
    repository.getLogicalBookCover.mockResolvedValue(null);
    repository.getLogicalBookFormatPreference.mockResolvedValue(null);
    repository.resolveVariantAvailability.mockResolvedValue(
      new Map([[book.id, { status: 'healthy' }]]),
    );
    repository.openHealthyVariant.mockResolvedValue({
      availability: { status: 'healthy' },
      source: {},
    });
    repository.findLogicalBookByVariant.mockImplementation(async () =>
      logicalBookFromVariant(book),
    );
    repository.listOpenMembershipReconciliations.mockResolvedValue([]);
    repository.removeBook.mockResolvedValue(undefined);
    publicationImports.progress.mockReturnValue(null);
    publicationImports.outcomes.mockReturnValue([]);
    publicationImports.onImported.mockReturnValue(() => undefined);
    publicationImports.importPublications.mockResolvedValue({
      books: [],
      added: [],
      duplicates: [],
      repaired: [],
      failures: [],
    });
    publicationImports.removePublication.mockResolvedValue(undefined);
    platform.pickPublications.mockResolvedValue([]);
    exporter.exportPublication.mockResolvedValue('saved');
    recovery.synchronizedReplacement.mockResolvedValue(null);
    recovery.replaceFromPicker.mockResolvedValue({ status: 'replaced' });
    recovery.replaceFromSynchronization.mockResolvedValue(undefined);
    associations.deleteVariant.mockResolvedValue({
      mutation: {},
      syncPending: false,
    });
    associations.detach.mockResolvedValue({ mutation: {}, syncPending: false });
    associations.compatibleCandidates.mockResolvedValue([]);
    associations.associate.mockResolvedValue({
      mutation: {},
      syncPending: false,
    });
    associations.reconcile.mockResolvedValue({
      mutation: {},
      syncPending: false,
    });
    await TestBed.configureTestingModule({
      imports: [LibraryPageComponent],
      providers: [
        provideRouter([]),
        {
          provide: LIBRARY_REPOSITORY,
          useValue: repository as unknown as LibraryRepository,
        },
        {
          provide: PLATFORM_PORT,
          useValue: platform as unknown as PlatformPort,
        },
        {
          provide: PublicationImportService,
          useValue: publicationImports,
        },
        {
          provide: PublicationEnrichmentService,
          useValue: enrichment,
        },
        {
          provide: PublicationAssociationService,
          useValue: associations,
        },
        {
          provide: PublicationExportService,
          useValue: exporter,
        },
        {
          provide: PublicationRecoveryService,
          useValue: recovery,
        },
      ],
    }).compileComponents();
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  });

  it('offers retry instead of an empty-library message after a read failure', async () => {
    repository.listOpenMembershipReconciliations.mockRejectedValueOnce(
      new Error('Storage unavailable'),
    );
    const fixture = TestBed.createComponent(LibraryPageComponent);
    fixture.detectChanges();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.componentInstance.loading).toBe(false);
    });
    const root: HTMLElement = fixture.nativeElement;
    expect(root.textContent).not.toContain('Your library is empty');
    const retry = [...root.querySelectorAll('button')].find(
      (button) => button.textContent?.trim() === 'Retry',
    );
    expect(retry).toBeDefined();
    retry?.click();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(root.querySelector('[data-testid="library-book"]')).not.toBeNull();
    });
    expect(root.textContent).not.toContain('Storage unavailable');
  });

  it('applies the current search while a cover preview is still loading', async () => {
    const createUrl = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:library-cover');
    const revokeUrl = vi
      .spyOn(URL, 'revokeObjectURL')
      .mockImplementation(() => undefined);
    let releaseCover!: (cover: Blob | null) => void;
    repository.getLogicalBookCover.mockReturnValueOnce(
      new Promise<Blob | null>((resolve) => {
        releaseCover = resolve;
      }),
    );
    const fixture = TestBed.createComponent(LibraryPageComponent);
    fixture.detectChanges();
    const view = fixture.nativeElement as HTMLElement;
    try {
      await vi.waitFor(() =>
        expect(repository.getLogicalBookCover).toHaveBeenCalledOnce(),
      );
      await vi.waitFor(() => {
        fixture.detectChanges();
        expect(view.querySelector('#library-search')).toBeTruthy();
      });
      const search = view.querySelector<HTMLInputElement>('#library-search');
      if (!search) throw new Error('The library search was not rendered');
      search.value = 'no matching title';
      search.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      expect(view.textContent).toContain('No books match “no matching title”');
      releaseCover(new Blob(['cover'], { type: 'image/png' }));
      await vi.waitFor(() => {
        expect(
          fixture.componentInstance.coverUrls.get(
            logicalBookFromVariant(book).id,
          ),
        ).toBe('blob:library-cover');
      });
      fixture.detectChanges();
      expect(fixture.componentInstance.searchQuery).toBe('no matching title');
      expect(view.querySelector('[data-testid="library-book"]')).toBeNull();
    } finally {
      releaseCover(null);
      fixture.destroy();
      createUrl.mockRestore();
      revokeUrl.mockRestore();
    }
  });

  it('discards a late cover after a library refresh removes its book', async () => {
    const createUrl = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:stale-cover');
    let releaseCover!: (cover: Blob | null) => void;
    repository.getLogicalBookCover.mockReturnValueOnce(
      new Promise<Blob | null>((resolve) => {
        releaseCover = resolve;
      }),
    );
    const fixture = TestBed.createComponent(LibraryPageComponent);
    fixture.detectChanges();
    try {
      await vi.waitFor(() =>
        expect(repository.getLogicalBookCover).toHaveBeenCalledOnce(),
      );
      const component = fixture.componentInstance;
      expect(component.displayedBooks).toHaveLength(1);
      repository.listBooks.mockResolvedValue([]);
      await component.retryLibraryLoad();
      expect(component.displayedBooks).toHaveLength(0);

      releaseCover(new Blob(['old cover'], { type: 'image/png' }));
      // Let the settled preview promise complete its microtasks.
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
      expect(createUrl).not.toHaveBeenCalled();
      expect(component.coverUrls.size).toBe(0);
    } finally {
      releaseCover(null);
      fixture.destroy();
      createUrl.mockRestore();
    }
  });

  it('shows the book if its optional cover cannot be read', async () => {
    repository.getLogicalBookCover.mockRejectedValueOnce(
      new Error('Cover unavailable'),
    );
    const fixture = TestBed.createComponent(LibraryPageComponent);
    fixture.detectChanges();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.componentInstance.loading).toBe(false);
    });
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('[data-testid="library-book"]')).not.toBeNull();
    expect(root.textContent).not.toContain('Cover unavailable');
  });

  it('keeps visible cards and their progress when a refresh fails', async () => {
    const fixture = TestBed.createComponent(LibraryPageComponent);
    fixture.detectChanges();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.componentInstance.loading).toBe(false);
    });
    const previous = fixture.componentInstance.displayedBooks;
    repository.listLogicalBooks.mockRejectedValueOnce(
      new Error('Read interrupted'),
    );

    await fixture.componentInstance.retryLibraryLoad();
    fixture.detectChanges();

    expect(fixture.componentInstance.displayedBooks).toBe(previous);
    expect(fixture.nativeElement.textContent).toContain(
      'Could not refresh the library',
    );
    expect(fixture.nativeElement.textContent).toContain('Owned book');
  });

  it('opens only one picker when import is activated twice', async () => {
    let resolve!: (value: []) => void;
    const picker = new Promise<[]>((settle) => {
      resolve = settle;
    });
    platform.pickPublications.mockReturnValueOnce(picker);
    const fixture = TestBed.createComponent(LibraryPageComponent);
    const first = fixture.componentInstance.importBooks();
    await fixture.componentInstance.importBooks();
    expect(platform.pickPublications).toHaveBeenCalledOnce();
    resolve([]);
    await first;
    expect(publicationImports.importPublications).not.toHaveBeenCalled();
    expect(repository.listBooks).not.toHaveBeenCalled();
  });

  it('checks availability again for an edition imported after its copy was missing', async () => {
    repository.resolveVariantAvailability.mockResolvedValueOnce(
      new Map([[book.id, { status: 'unavailable', cause: 'missing' }]]),
    );
    const fixture = TestBed.createComponent(LibraryPageComponent);
    const library = fixture.nativeElement as HTMLElement;
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(
        library.querySelector(
          'button[aria-label="EPUB (Unavailable: missing)"]',
        ),
      ).not.toBeNull();
    });

    const [notifyImported] = publicationImports.onImported.mock.calls[0];
    notifyImported([book]);

    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(
        library.querySelector('button[aria-label="Read EPUB"]'),
      ).not.toBeNull();
    });
    expect(repository.resolveVariantAvailability).toHaveBeenLastCalledWith([
      book.id,
    ]);
  });

  it('keeps the newer library snapshot when an earlier read finishes late', async () => {
    let resolve!: (value: BookRecord[]) => void;
    const oldBooks = new Promise<BookRecord[]>((settle) => {
      resolve = settle;
    });
    repository.listBooks.mockReturnValueOnce(oldBooks);
    repository.listLogicalBooks.mockResolvedValueOnce([
      logicalBookFromVariant(book),
    ]);
    const fixture = TestBed.createComponent(LibraryPageComponent);
    const first = fixture.componentInstance.ngOnInit();
    repository.listBooks.mockResolvedValue([]);
    await fixture.componentInstance.retryLibraryLoad();
    resolve([book]);
    await first;
    expect(fixture.componentInstance.displayedBooks).toEqual([]);
  });

  it('exports a publication from the format actions menu', async () => {
    const fixture = TestBed.createComponent(LibraryPageComponent);
    fixture.detectChanges();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.componentInstance.loading).toBe(false);
    });

    const exportButton = openFormatMenu(fixture, 'EPUB').querySelector(
      'button[aria-label="Export EPUB for Owned book"]',
    ) as HTMLButtonElement;
    expect(exportButton).toBeTruthy();

    exportButton.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(exporter.exportPublication).toHaveBeenCalledWith(book);
    expect(fixture.nativeElement.textContent).toContain(
      '“Owned book” exported as owned-book.epub.',
    );
  });

  it('reports cancellation and export failures without changing the library', async () => {
    const fixture = TestBed.createComponent(LibraryPageComponent);
    fixture.detectChanges();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.componentInstance.loading).toBe(false);
    });

    exporter.exportPublication.mockResolvedValueOnce('cancelled');
    await fixture.componentInstance.exportBook(book);
    expect(fixture.componentInstance.statusMessage).toBe(
      'Export of “Owned book” cancelled.',
    );

    exporter.exportPublication.mockRejectedValueOnce(
      new Error('The stored publication failed its size validation'),
    );
    await fixture.componentInstance.exportBook(book);
    fixture.detectChanges();

    expect(publicationImports.removePublication).not.toHaveBeenCalled();
    expect(
      fixture.nativeElement.querySelector('[role="alert"]').textContent,
    ).toContain('The stored publication failed its size validation');
  });

  it('explains destructive removal and restores focus when cancelled', async () => {
    const fixture = TestBed.createComponent(LibraryPageComponent);
    fixture.detectChanges();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.componentInstance.loading).toBe(false);
    });

    const menu = openFormatMenu(fixture, 'EPUB');
    const removeButton = menu.querySelector(
      'button[aria-label="Remove EPUB for Owned book"]',
    ) as HTMLButtonElement;
    expect(removeButton).toBeTruthy();
    removeButton.focus();
    removeButton.click();

    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(document.querySelector('[role="dialog"]')).toBeTruthy();
    });
    expect(document.body.textContent).toContain(
      'reading progress, bookmarks, highlights, and notes',
    );

    const cancelButton = Array.from(document.querySelectorAll('button')).find(
      (button) => button.textContent?.trim() === 'Cancel',
    );
    expect(cancelButton).toBeTruthy();
    (cancelButton as HTMLButtonElement).click();

    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(document.querySelector('[role="dialog"]')).toBeNull();
      expect(document.activeElement).toBe(formatMenuTrigger(fixture, 'EPUB'));
    });
    expect(publicationImports.removePublication).not.toHaveBeenCalled();
  });

  it('removes a confirmed publication and announces completion', async () => {
    associations.deleteVariant.mockImplementationOnce(async () => {
      repository.listBooks.mockResolvedValue([]);
      return { mutation: {}, syncPending: false };
    });
    const fixture = TestBed.createComponent(LibraryPageComponent);
    fixture.detectChanges();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.componentInstance.loading).toBe(false);
    });

    (
      openFormatMenu(fixture, 'EPUB').querySelector(
        'button[aria-label="Remove EPUB for Owned book"]',
      ) as HTMLButtonElement
    )?.click();
    await vi.waitFor(() =>
      expect(document.querySelector('[role="dialog"]')).toBeTruthy(),
    );
    const confirmButton = Array.from(document.querySelectorAll('button')).find(
      (button) => button.textContent?.trim() === 'Remove book',
    );
    expect(confirmButton).toBeTruthy();
    (confirmButton as HTMLButtonElement).click();

    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.componentInstance.removingBookId).toBeNull();
      expect(fixture.componentInstance.books).toEqual([]);
    });

    expect(associations.deleteVariant).toHaveBeenCalledWith(
      logicalBookFromVariant(book).id,
      book.id,
    );
    expect(fixture.nativeElement.textContent).toContain(
      '“Owned book” removed and queued for synchronization.',
    );
    expect(fixture.nativeElement.textContent).toContain(
      'Your library is empty',
    );
  });

  it('keeps a publication available and reports storage removal failures', async () => {
    associations.deleteVariant.mockRejectedValueOnce(
      new Error('Offline storage is read-only'),
    );
    const fixture = TestBed.createComponent(LibraryPageComponent);
    fixture.detectChanges();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.componentInstance.loading).toBe(false);
    });

    (
      openFormatMenu(fixture, 'EPUB').querySelector(
        'button[aria-label="Remove EPUB for Owned book"]',
      ) as HTMLButtonElement
    )?.click();
    await vi.waitFor(() =>
      expect(document.querySelector('[role="dialog"]')).toBeTruthy(),
    );
    const confirmButton = Array.from(document.querySelectorAll('button')).find(
      (button) => button.textContent?.trim() === 'Remove book',
    );
    (confirmButton as HTMLButtonElement).click();

    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(associations.deleteVariant).toHaveBeenCalledWith(
        logicalBookFromVariant(book).id,
        book.id,
      );
      expect(fixture.componentInstance.removingBookId).toBeNull();
      expect(fixture.componentInstance.errorMessage).toBe(
        'Unable to remove “Owned book”: Offline storage is read-only',
      );
    });

    expect(fixture.componentInstance.books).toEqual([book]);
    expect(
      fixture.nativeElement.querySelector('[role="alert"]').textContent,
    ).toContain('Unable to remove “Owned book”: Offline storage is read-only');
    const retryButton = formatMenuTrigger(fixture, 'EPUB');
    expect(retryButton.disabled).toBe(false);
  });

  it('makes both formats discoverable without exposing secondary actions', async () => {
    const progress: ReadingProgress = {
      schemaVersion: 1,
      bookId: book.id,
      format: book.format,
      deviceId: 'test-device',
      locator: {
        href: 'chapter-2.xhtml',
        type: 'application/xhtml+xml',
        locations: { totalProgression: 0.42 },
      },
      furthestTotalProgression: 0.64,
      updatedAt: '2026-07-26T01:00:00.000Z',
      appVersion: '0.0.0',
    };
    repository.listProgress.mockResolvedValue([progress]);
    repository.resolveVariantAvailability.mockResolvedValue(
      new Map([[book.id, { status: 'healthy' }]]),
    );
    const fixture = TestBed.createComponent(LibraryPageComponent);

    fixture.detectChanges();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.componentInstance.loading).toBe(false);
    });

    const badges = Array.from(
      fixture.nativeElement.querySelectorAll('[data-format-badge]'),
    ) as HTMLElement[];
    expect(badges).toHaveLength(2);
    expect(badges[0].getAttribute('aria-label')).toBe('Resume EPUB · 42% read');
    expect(badges[1].getAttribute('aria-label')).toContain('PDF');
    const formatRow = badges[0].parentElement;
    expect(formatRow?.className).toContain('flex');
    expect(formatRow?.className).toContain('w-full');
    expect(formatMenuTrigger(fixture, 'EPUB')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('[role="menuitem"]')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Resume EPUB');
    expect(fixture.nativeElement.textContent).toContain('Add PDF');
  });

  it('does not render progress percent text for 0% readings', async () => {
    const progress: ReadingProgress = {
      schemaVersion: 1,
      bookId: book.id,
      format: book.format,
      deviceId: 'test-device',
      locator: {
        href: 'chapter-2.xhtml',
        type: 'application/xhtml+xml',
        locations: { totalProgression: 0 },
      },
      furthestTotalProgression: 0,
      updatedAt: '2026-07-26T01:00:00.000Z',
      appVersion: '0.0.0',
    };
    repository.listProgress.mockResolvedValue([progress]);
    repository.resolveVariantAvailability.mockResolvedValue(
      new Map([[book.id, { status: 'healthy' }]]),
    );
    const fixture = TestBed.createComponent(LibraryPageComponent);

    fixture.detectChanges();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.componentInstance.loading).toBe(false);
    });

    const badges = Array.from(
      fixture.nativeElement.querySelectorAll('[data-format-badge]'),
    ) as HTMLButtonElement[];
    expect(badges[0].getAttribute('aria-label')).toContain('EPUB');
    expect(badges[0].getAttribute('aria-label')).not.toContain('0%');
    expect(fixture.nativeElement.textContent).not.toContain('(0%)');
    expect(fixture.nativeElement.textContent).not.toContain(' 0%');
  });

  it('does not render percent UI for missing formats', async () => {
    repository.resolveVariantAvailability.mockResolvedValue(
      new Map([[book.id, { status: 'healthy' }]]),
    );
    const fixture = TestBed.createComponent(LibraryPageComponent);

    fixture.detectChanges();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.componentInstance.loading).toBe(false);
    });

    const missingPdfBadge = fixture.nativeElement.querySelector(
      '[data-format-badge="pdf"]',
    ) as HTMLButtonElement;
    expect(missingPdfBadge).toBeTruthy();
    expect(missingPdfBadge.textContent).not.toContain('%');
    expect(
      missingPdfBadge.parentElement?.querySelector('.bg-emerald-200'),
    ).toBeNull();
  });

  it('does not render percent UI for unavailable formats', async () => {
    repository.resolveVariantAvailability.mockResolvedValue(
      new Map([
        [book.id, { status: 'healthy' }],
        [secondBook.id, { status: 'unavailable', cause: 'missing' }],
      ]),
    );
    repository.listBooks.mockResolvedValue([book, secondBook]);
    repository.listLogicalBooks.mockResolvedValue([
      {
        schemaVersion: 1,
        id: 'logical:sha256:shared',
        title: 'Owned book',
        authors: ['Reader'],
        importedAt: '2026-07-26T00:00:00.000Z',
        updatedAt: '2026-07-26T00:00:00.000Z',
        coverState: 'available',
        variants: {
          epub: book.id,
          pdf: secondBook.id,
        },
      },
    ]);
    const progress: ReadingProgress = {
      schemaVersion: 1,
      bookId: book.id,
      format: book.format,
      deviceId: 'test-device',
      locator: {
        href: 'chapter-2.xhtml',
        type: 'application/xhtml+xml',
        locations: { totalProgression: 0.75 },
      },
      furthestTotalProgression: 0.75,
      updatedAt: '2026-07-26T01:00:00.000Z',
      appVersion: '0.0.0',
    };
    repository.listProgress.mockResolvedValue([progress]);
    const fixture = TestBed.createComponent(LibraryPageComponent);

    fixture.detectChanges();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.componentInstance.loading).toBe(false);
    });

    const epubBadge = fixture.nativeElement.querySelector(
      '[data-format-badge="epub"]',
    ) as HTMLButtonElement;
    const pdfBadge = fixture.nativeElement.querySelector(
      '[data-format-badge="pdf"]',
    ) as HTMLButtonElement;
    expect(epubBadge).toBeTruthy();
    expect(pdfBadge).toBeTruthy();
    expect(pdfBadge.getAttribute('aria-label')).toContain('Unavailable');
    expect(epubBadge.textContent).toContain('75%');
    expect(pdfBadge.textContent).not.toContain('1%');
  });

  it('shows at least 1% for very low positive reading progress', async () => {
    const progress: ReadingProgress = {
      schemaVersion: 1,
      bookId: book.id,
      format: book.format,
      deviceId: 'test-device',
      locator: {
        href: 'chapter-2.xhtml',
        type: 'application/xhtml+xml',
        locations: { totalProgression: 0.0034 },
      },
      furthestTotalProgression: 0.0034,
      updatedAt: '2026-07-26T01:00:00.000Z',
      appVersion: '0.0.0',
    };
    repository.listProgress.mockResolvedValue([progress]);
    repository.resolveVariantAvailability.mockResolvedValue(
      new Map([[book.id, { status: 'healthy' }]]),
    );
    const fixture = TestBed.createComponent(LibraryPageComponent);

    fixture.detectChanges();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.componentInstance.loading).toBe(false);
    });

    expect(fixture.nativeElement.textContent).toContain('1%');
  });

  it('shows the actions for the requested format', async () => {
    repository.listBooks.mockResolvedValue([book, secondBook]);
    repository.listLogicalBooks.mockResolvedValueOnce([
      {
        schemaVersion: 1,
        id: 'logical:sha256:shared',
        title: 'Owned book',
        authors: ['Reader'],
        importedAt: '2026-07-26T00:00:00.000Z',
        updatedAt: '2026-07-26T00:00:00.000Z',
        coverState: 'available',
        variants: {
          epub: book.id,
          pdf: secondBook.id,
        },
      },
    ]);
    repository.resolveVariantAvailability.mockResolvedValue(
      new Map([
        [book.id, { status: 'healthy' }],
        [secondBook.id, { status: 'healthy' }],
      ]),
    );

    const fixture = TestBed.createComponent(LibraryPageComponent);
    fixture.detectChanges();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.componentInstance.loading).toBe(false);
    });

    const badges = Array.from(
      fixture.nativeElement.querySelectorAll('[data-format-badge]'),
    ) as HTMLButtonElement[];
    expect(badges).toHaveLength(2);
    const actionRows = badges[0].parentElement;
    expect(actionRows).toBeTruthy();
    expect(actionRows?.className).toContain('flex');
    expect(actionRows?.className).toContain('w-full');
    const epubMenu = openFormatMenu(fixture, 'EPUB');
    expect(
      epubMenu.querySelector('[aria-label="Export EPUB for Owned book"]'),
    ).toBeTruthy();
    expect(
      epubMenu.querySelector('[aria-label="Export PDF for Owned book"]'),
    ).toBeNull();
  });

  it('adds a missing format from the compact format badge', async () => {
    const fixture = TestBed.createComponent(LibraryPageComponent);
    fixture.detectChanges();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.componentInstance.loading).toBe(false);
    });

    const addButton = fixture.nativeElement.querySelector(
      'button[aria-label="Add PDF for Owned book"]',
    ) as HTMLButtonElement;
    expect(addButton).toBeTruthy();

    platform.pickPublications.mockResolvedValueOnce([
      {
        name: 'owned-book.pdf',
        mediaType: 'application/pdf',
        open: async () => new Blob([new Uint8Array([1, 2, 3])]),
      },
    ]);
    associations.addFormat.mockResolvedValueOnce({
      status: 'cancelled',
    });

    addButton.click();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(platform.pickPublications).toHaveBeenCalled();
    });
    expect(associations.addFormat).toHaveBeenCalledWith(
      logicalBookFromVariant(book).id,
      expect.any(Array),
    );
    expect(platform.pickPublications).toHaveBeenCalled();
    const addedSources = (associations.addFormat.mock.calls[
      associations.addFormat.mock.calls.length - 1
    ]?.[1] ?? []) as unknown[];
    expect(addedSources[0]).toEqual({
      name: 'owned-book.pdf',
      mediaType: 'application/pdf',
      open: expect.any(Function),
    } as unknown);

    expect(
      fixture.nativeElement.querySelector('[data-format-badge="pdf"]'),
    ).toBeTruthy();
  });

  it('keeps an unreadable present badge focusable and separate from recovery', async () => {
    repository.resolveVariantAvailability.mockResolvedValue(
      new Map([[book.id, { status: 'unavailable', cause: 'inaccessible' }]]),
    );
    const fixture = TestBed.createComponent(LibraryPageComponent);
    fixture.detectChanges();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.componentInstance.loading).toBe(false);
    });

    const badge = fixture.nativeElement.querySelector(
      'button[id$="-epub"]',
    ) as HTMLButtonElement;
    expect(badge.disabled).toBe(false);
    expect(badge.getAttribute('aria-disabled')).toBe('true');
    expect(badge.getAttribute('aria-label')).toContain(
      'Unavailable: inaccessible',
    );
    badge.focus();
    badge.click();
    await fixture.whenStable();
    expect(repository.openHealthyVariant).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(badge);
    expect(
      fixture.nativeElement.querySelector(
        'button[aria-label="Replace EPUB for Owned book"]',
      ),
    ).toBeFalsy();
  });

  it('opens a healthy fallback when the preferred synchronized format is unavailable', async () => {
    const logicalBook = {
      ...logicalBookFromVariant(book),
      id: 'logical:sha256:fallback',
      variants: { epub: book.id, pdf: secondBook.id },
    };
    repository.listBooks.mockResolvedValue([book, secondBook]);
    repository.listLogicalBooks.mockResolvedValue([logicalBook]);
    repository.getLogicalBookFormatPreference.mockResolvedValue({
      schemaVersion: 1,
      logicalBookId: logicalBook.id,
      preferredFormat: 'pdf',
      updatedAt: '2026-08-20T00:00:00.000Z',
      deviceId: 'device-a',
      appVersion: '0.0.0',
    });
    repository.resolveVariantAvailability.mockResolvedValue(
      new Map([
        [book.id, { status: 'healthy' }],
        [secondBook.id, { status: 'unavailable', cause: 'missing' }],
      ]),
    );
    const fixture = TestBed.createComponent(LibraryPageComponent);
    fixture.detectChanges();
    await vi.waitFor(() =>
      expect(fixture.componentInstance.loading).toBe(false),
    );

    await fixture.componentInstance.openPreferredFormat(
      fixture.componentInstance.displayedBooks[0],
    );

    expect(repository.openHealthyVariant).toHaveBeenCalledWith(book.id);
    expect(repository.openHealthyVariant).not.toHaveBeenCalledWith(
      secondBook.id,
    );
    expect(TestBed.inject(Router).navigate).toHaveBeenCalledWith(
      ['/reader', book.id],
      undefined,
    );
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector('[data-format-badge="pdf"]')
        .textContent,
    ).toContain('Preferred format');
  });

  it('verifies a checking preferred format when its cover is opened', async () => {
    const logicalBook = {
      ...logicalBookFromVariant(book),
      id: 'logical:sha256:checking-preference',
      variants: { epub: book.id, pdf: secondBook.id },
    };
    repository.listBooks.mockResolvedValue([book, secondBook]);
    repository.listLogicalBooks.mockResolvedValue([logicalBook]);
    repository.getLogicalBookFormatPreference.mockResolvedValue({
      schemaVersion: 1,
      logicalBookId: logicalBook.id,
      preferredFormat: 'pdf',
      updatedAt: '2026-08-20T00:00:00.000Z',
      deviceId: 'device-a',
      appVersion: '0.0.0',
    });
    repository.resolveVariantAvailability.mockResolvedValue(
      new Map([
        [book.id, { status: 'checking' }],
        [secondBook.id, { status: 'checking' }],
      ]),
    );
    const fixture = TestBed.createComponent(LibraryPageComponent);
    fixture.detectChanges();
    await vi.waitFor(() =>
      expect(fixture.componentInstance.loading).toBe(false),
    );

    await fixture.componentInstance.openPreferredFormat(
      fixture.componentInstance.displayedBooks[0],
    );

    expect(repository.openHealthyVariant).toHaveBeenCalledWith(secondBook.id);
    expect(repository.openHealthyVariant).not.toHaveBeenCalledWith(book.id);
  });

  it('keeps all-unavailable entries manageable and explains recovery', async () => {
    repository.resolveVariantAvailability.mockResolvedValue(
      new Map([[book.id, { status: 'unavailable', cause: 'missing' }]]),
    );
    const fixture = TestBed.createComponent(LibraryPageComponent);
    fixture.detectChanges();
    await vi.waitFor(() =>
      expect(fixture.componentInstance.loading).toBe(false),
    );

    await fixture.componentInstance.openPreferredFormat(
      fixture.componentInstance.displayedBooks[0],
    );
    fixture.detectChanges();

    expect(repository.openHealthyVariant).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain(
      'No readable format is currently available',
    );
    expect(
      openFormatMenu(fixture, 'EPUB').querySelector(
        'button[aria-label="Replace EPUB for Owned book from this device"]',
      ),
    ).toBeTruthy();
  });

  it('offers synchronized recovery only after an exact remote descriptor probe', async () => {
    repository.resolveVariantAvailability.mockResolvedValue(
      new Map([[book.id, { status: 'unavailable', cause: 'evicted' }]]),
    );
    recovery.synchronizedReplacement.mockResolvedValue({
      path: '.omnia-reader/library/book.epub',
      revision: 'remote',
      size: book.size,
      sha256: book.id.slice('sha256:'.length),
    });
    const fixture = TestBed.createComponent(LibraryPageComponent);
    fixture.detectChanges();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(
        fixture.componentInstance.canRecoverFromSynchronization(book),
      ).toBe(true);
    });
    const button = openFormatMenu(fixture, 'EPUB').querySelector(
      'button[aria-label="Download synchronized EPUB for Owned book"]',
    ) as HTMLButtonElement;
    button.click();
    await vi.waitFor(() =>
      expect(recovery.replaceFromSynchronization).toHaveBeenCalledWith(
        book,
        expect.objectContaining({ onProgress: expect.any(Function) }),
      ),
    );
  });

  it('offers synchronized recovery when a loaded copy becomes unavailable on open', async () => {
    const fixture = TestBed.createComponent(LibraryPageComponent);
    fixture.detectChanges();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.componentInstance.loading).toBe(false);
    });
    expect(recovery.synchronizedReplacement).not.toHaveBeenCalled();
    repository.openHealthyVariant.mockResolvedValue({
      availability: { status: 'unavailable', cause: 'missing' },
      source: null,
    });
    recovery.synchronizedReplacement.mockResolvedValue({
      path: '.omnia-reader/library/book.epub',
      revision: 'remote',
      size: book.size,
      sha256: book.id.slice('sha256:'.length),
    });

    await fixture.componentInstance.readFormat(
      fixture.componentInstance.displayedBooks[0],
      'epub',
    );
    fixture.detectChanges();

    expect(TestBed.inject(Router).navigate).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Unavailable: missing');
    expect(
      openFormatMenu(fixture, 'EPUB').querySelector(
        'button[aria-label="Download synchronized EPUB for Owned book"]',
      ),
    ).toBeTruthy();
  });

  it('separates one of two formats without deleting either publication', async () => {
    const logicalBook = {
      ...logicalBookFromVariant(book),
      id: 'logical:sha256:detach',
      variants: { epub: book.id, pdf: secondBook.id },
    };
    repository.listBooks.mockResolvedValue([book, secondBook]);
    repository.listLogicalBooks.mockResolvedValue([logicalBook]);
    repository.resolveVariantAvailability.mockResolvedValue(
      new Map([
        [book.id, { status: 'healthy' }],
        [secondBook.id, { status: 'healthy' }],
      ]),
    );
    const fixture = TestBed.createComponent(LibraryPageComponent);
    fixture.detectChanges();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.componentInstance.loading).toBe(false);
    });

    (
      openFormatMenu(fixture, 'EPUB').querySelector(
        'button[aria-label="Separate EPUB from Owned book"]',
      ) as HTMLButtonElement
    ).click();
    await vi.waitFor(() =>
      expect(document.querySelector('[role="dialog"]')).toBeTruthy(),
    );
    const confirm = Array.from(
      document.querySelectorAll('[role="dialog"] button'),
    ).find(
      (candidate) => candidate.textContent?.trim() === 'Separate format',
    ) as HTMLButtonElement;
    confirm.click();
    await vi.waitFor(() =>
      expect(associations.detach).toHaveBeenCalledWith(logicalBook.id, book.id),
    );
    expect(associations.deleteVariant).not.toHaveBeenCalled();
  });

  it('surfaces and resolves synchronized format grouping conflicts', async () => {
    const conflict = membershipConflict();
    repository.listOpenMembershipReconciliations
      .mockResolvedValueOnce([conflict])
      .mockResolvedValueOnce([]);
    const fixture = TestBed.createComponent(LibraryPageComponent);
    fixture.detectChanges();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).toContain(
        'Format groupings need review',
      );
    });

    const review = fixture.nativeElement.querySelector(
      'button[aria-label="Review format grouping conflict 1"]',
    ) as HTMLButtonElement;
    expect(review).toBeTruthy();
    review.click();
    await vi.waitFor(() =>
      expect(document.querySelector('[role="dialog"]')).toBeTruthy(),
    );
    const keepCurrent = Array.from(document.querySelectorAll('button')).find(
      (candidate) => candidate.textContent?.trim() === 'Keep current grouping',
    ) as HTMLButtonElement;
    keepCurrent.click();

    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(associations.reconcile).toHaveBeenCalledWith(conflict.conflictId, {
        kind: 'keep-accepted',
      });
      expect(fixture.nativeElement.textContent).toContain(
        'Format grouping conflict resolved',
      );
    });
  });

  it('keeps a reconciliation visible after a failed decision', async () => {
    const conflict = membershipConflict();
    repository.listOpenMembershipReconciliations.mockResolvedValue([conflict]);
    associations.reconcile.mockRejectedValueOnce(new Error('stale head'));
    const fixture = TestBed.createComponent(LibraryPageComponent);
    fixture.detectChanges();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(
        fixture.nativeElement.querySelector(
          'button[aria-label="Review format grouping conflict 1"]',
        ),
      ).toBeTruthy();
    });

    (
      fixture.nativeElement.querySelector(
        'button[aria-label="Review format grouping conflict 1"]',
      ) as HTMLButtonElement
    ).click();
    await vi.waitFor(() =>
      expect(document.querySelector('[role="dialog"]')).toBeTruthy(),
    );
    const keepCurrent = Array.from(document.querySelectorAll('button')).find(
      (candidate) => candidate.textContent?.trim() === 'Keep current grouping',
    ) as HTMLButtonElement;
    keepCurrent.click();

    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).toContain(
        'Unable to resolve format grouping: stale head',
      );
      expect(
        fixture.nativeElement.querySelector(
          'button[aria-label="Review format grouping conflict 1"]',
        ),
      ).toBeTruthy();
    });
  });

  it.each([
    [{ status: 'checking' }, 'Checking'],
    [{ status: 'healthy' }, 'Read EPUB'],
    [{ status: 'unavailable', cause: 'missing' }, 'Unavailable: missing'],
    [{ status: 'unavailable', cause: 'evicted' }, 'Unavailable: evicted'],
    [
      { status: 'unavailable', cause: 'inaccessible' },
      'Unavailable: inaccessible',
    ],
    [{ status: 'unavailable', cause: 'incomplete' }, 'Unavailable: incomplete'],
    [
      { status: 'quarantined', cause: 'integrity-invalid' },
      'Quarantined: integrity invalid',
    ],
    [
      { status: 'quarantined', cause: 'unsupported' },
      'Quarantined: unsupported',
    ],
    [
      { status: 'quarantined', cause: 'malformed-reference' },
      'Quarantined: malformed reference',
    ],
  ])(
    'presents the canonical health row %# without conflating recovery',
    async (availability, expectedDescription) => {
      repository.resolveVariantAvailability.mockResolvedValue(
        new Map([[book.id, availability]]),
      );
      const fixture = TestBed.createComponent(LibraryPageComponent);
      fixture.detectChanges();
      await vi.waitFor(() => {
        fixture.detectChanges();
        expect(fixture.componentInstance.loading).toBe(false);
      });

      const badge = fixture.nativeElement.querySelector(
        'button[id$="-epub"]',
      ) as HTMLButtonElement;
      expect(badge.getAttribute('aria-label')).toContain(expectedDescription);
      expect(badge.getAttribute('aria-disabled')).toBe(
        availability.status === 'healthy' ? null : 'true',
      );
      badge.focus();
      expect(
        !!document.querySelector(
          'button[aria-label="Replace EPUB for Owned book"]',
        ),
      ).toBe(false);

      if (availability.status !== 'healthy') {
        badge.click();
        await fixture.whenStable();
        expect(repository.openHealthyVariant).not.toHaveBeenCalled();
        expect(recovery.replaceFromPicker).not.toHaveBeenCalled();
      }
    },
  );

  it.each([
    [
      { status: 'unavailable', cause: 'missing' },
      'The file is missing from this device.',
    ],
    [
      { status: 'unavailable', cause: 'inaccessible' },
      'Check storage permissions',
    ],
    [
      { status: 'quarantined', cause: 'integrity-invalid' },
      'The file failed its integrity check and was set aside.',
    ],
  ])(
    'describes the recovery step next to the affected edition %#',
    async (availability, message) => {
      repository.resolveVariantAvailability.mockResolvedValue(
        new Map([[book.id, availability]]),
      );
      const fixture = TestBed.createComponent(LibraryPageComponent);
      fixture.detectChanges();
      await vi.waitFor(() => {
        fixture.detectChanges();
        expect(fixture.componentInstance.loading).toBe(false);
      });
      const view = fixture.nativeElement as HTMLElement;
      const badge = view.querySelector('button[data-format-badge="epub"]');
      expect(view.textContent).toContain(message);
      const descriptions =
        badge?.getAttribute('aria-describedby')?.split(' ') ?? [];
      expect(
        descriptions
          .map((id) => document.getElementById(id)?.textContent)
          .join(' '),
      ).toContain(message);
    },
  );

  it('settles a visible checking badge through authoritative verification', async () => {
    repository.resolveVariantAvailability.mockResolvedValue(
      new Map([[book.id, { status: 'checking' }]]),
    );
    const fixture = TestBed.createComponent(LibraryPageComponent);
    fixture.detectChanges();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.componentInstance.loading).toBe(false);
    });

    await fixture.componentInstance['verifyCheckingVariant'](book.id);
    fixture.detectChanges();

    expect(repository.openHealthyVariant).toHaveBeenCalledWith(book.id);
    const badge = fixture.nativeElement.querySelector(
      'button[id$="-epub"]',
    ) as HTMLButtonElement;
    expect(badge.getAttribute('aria-disabled')).toBeNull();
    expect(badge.getAttribute('aria-label')).toContain('Read EPUB');
  });

  it('prioritizes filtered checking variants ahead of background verification', async () => {
    const prioritizedBook: BookRecord = {
      ...secondBook,
      title: 'Priority result',
    };
    const fixture = TestBed.createComponent(LibraryPageComponent);
    fixture.detectChanges();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.componentInstance.loading).toBe(false);
    });
    const component = fixture.componentInstance;
    component.books = [book, prioritizedBook];
    component.logicalBooks = [
      logicalBookFromVariant(book),
      logicalBookFromVariant(prioritizedBook),
    ];
    component['availability'] = new Map([
      [book.id, { status: 'checking' }],
      [prioritizedBook.id, { status: 'checking' }],
    ]);
    component['availabilityVerificationQueue'].splice(
      0,
      component['availabilityVerificationQueue'].length,
      book.id,
      prioritizedBook.id,
    );
    component.searchQuery = 'Priority result';
    const originalIntersectionObserver = window.IntersectionObserver;
    window.IntersectionObserver =
      class {} as unknown as typeof IntersectionObserver;
    try {
      component['updateDisplayedBooks']();
      expect(component['availabilityVerificationQueue'][0]).toBe(
        prioritizedBook.id,
      );
    } finally {
      const timer = component['availabilityVerificationTimer'];
      if (timer !== null) window.clearTimeout(timer);
      component['availabilityVerificationTimer'] = null;
      window.IntersectionObserver = originalIntersectionObserver;
    }
  });

  it('filters the loaded library by durable reading status', async () => {
    const unreadBook: BookRecord = {
      ...book,
      id: `sha256:${'c'.repeat(64)}`,
      fileName: 'unread-book.pdf',
      format: 'pdf',
      mediaType: 'application/pdf',
      title: 'Unread book',
    };
    const progress: ReadingProgress = {
      schemaVersion: 1,
      bookId: book.id,
      format: book.format,
      deviceId: 'test-device',
      locator: {
        href: 'chapter-2.xhtml',
        type: 'application/xhtml+xml',
        locations: { totalProgression: 0.42 },
      },
      furthestTotalProgression: 0.42,
      updatedAt: '2026-07-26T01:00:00.000Z',
      appVersion: '0.0.0',
    };
    repository.listBooks.mockResolvedValue([book, unreadBook]);
    repository.listProgress.mockResolvedValue([progress]);
    const fixture = TestBed.createComponent(LibraryPageComponent);

    fixture.detectChanges();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.componentInstance.loading).toBe(false);
    });

    const statusSelect = fixture.nativeElement.querySelector(
      '#library-reading-status',
    ) as HTMLSelectElement;
    statusSelect.value = 'unread';
    statusSelect.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(
      fixture.componentInstance.displayedBooks.map((card) => card.title),
    ).toEqual(['Unread book']);
    expect(fixture.componentInstance.resultSummary).toBe(
      'Showing 1 of 2 books',
    );

    statusSelect.value = 'finished';
    statusSelect.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(fixture.componentInstance.displayedBooks).toEqual([]);
    expect(fixture.nativeElement.textContent).toContain('No books found');
    expect(fixture.nativeElement.textContent).toContain(
      'No books have reading status “Finished”.',
    );

    const clearFilters = Array.from(
      fixture.nativeElement.querySelectorAll(
        'button',
      ) as NodeListOf<HTMLButtonElement>,
    ).find((button) =>
      button.textContent?.includes('Clear search and filters'),
    );
    expect(clearFilters).toBeTruthy();
    clearFilters?.click();
    fixture.detectChanges();

    expect(fixture.componentInstance.readingStatus).toBe('all');
    expect(fixture.componentInstance.displayedBooks).toHaveLength(2);
  });

  it('keeps the library usable when optional progress presentation fails', async () => {
    repository.listProgress.mockRejectedValue(
      new Error('progress unavailable'),
    );
    repository.resolveVariantAvailability.mockResolvedValue(
      new Map([[book.id, { status: 'checking' }]]),
    );
    const fixture = TestBed.createComponent(LibraryPageComponent);

    fixture.detectChanges();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.componentInstance.loading).toBe(false);
    });

    const badge = fixture.nativeElement.querySelector(
      'button[id$="-epub"]',
    ) as HTMLButtonElement;
    expect(badge.getAttribute('aria-label')).toContain('Checking');
    expect(badge.getAttribute('aria-disabled')).toBe('true');
    expect(fixture.componentInstance.errorMessage).toBeNull();
  });

  it('retains open badge state through pending and failed refreshes', async () => {
    const initialProgress: ReadingProgress = {
      schemaVersion: 1,
      bookId: book.id,
      format: 'epub',
      deviceId: 'device-a',
      locator: {
        href: 'chapter.xhtml',
        type: 'application/xhtml+xml',
        locations: { totalProgression: 0.42 },
      },
      furthestTotalProgression: 0.42,
      updatedAt: '2026-07-31T08:00:00.000Z',
      appVersion: '0.0.0',
    };
    repository.listProgress.mockResolvedValue([initialProgress]);
    repository.resolveVariantAvailability.mockResolvedValue(
      new Map([[book.id, { status: 'healthy' }]]),
    );
    const fixture = TestBed.createComponent(LibraryPageComponent);
    fixture.detectChanges();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.componentInstance.loading).toBe(false);
    });
    const badge = fixture.nativeElement.querySelector(
      'button[id$="-epub"]',
    ) as HTMLButtonElement;
    badge.focus();
    repository.resolveVariantAvailability.mockClear();

    let resolveProgress!: (records: readonly ReadingProgress[]) => void;
    repository.listProgress.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveProgress = resolve;
      }),
    );
    const pendingReload = fixture.componentInstance['reload']();
    fixture.detectChanges();
    expect(badge.getAttribute('aria-label')).toBe('Resume EPUB · 42% read');
    expect(document.activeElement).toBe(badge);

    resolveProgress([
      {
        ...initialProgress,
        locator: {
          href: 'chapter.xhtml',
          type: 'application/xhtml+xml',
          locations: { totalProgression: 0.6 },
        },
        furthestTotalProgression: 0.6,
      },
    ]);
    await pendingReload;
    fixture.detectChanges();
    expect(repository.resolveVariantAvailability).not.toHaveBeenCalled();
    repository.listProgress.mockResolvedValueOnce([
      {
        ...initialProgress,
        locator: {
          href: 'chapter.xhtml',
          type: 'application/xhtml+xml',
          locations: { totalProgression: 0.6 },
        },
        furthestTotalProgression: 0.6,
      },
    ]);
    await fixture.componentInstance['reload'](new Set([book.id]));
    expect(repository.resolveVariantAvailability).toHaveBeenCalledWith([
      book.id,
    ]);
    const refreshedBadge = fixture.nativeElement.querySelector(
      'button[id$="-epub"]',
    ) as HTMLButtonElement;
    expect(refreshedBadge.getAttribute('aria-label')).toBe(
      'Resume EPUB · 60% read',
    );
    expect(document.activeElement).toBe(refreshedBadge);

    repository.listProgress.mockRejectedValueOnce(new Error('offline'));
    await fixture.componentInstance['reload']();
    fixture.detectChanges();
    const retainedBadge = fixture.nativeElement.querySelector(
      '[data-format-badge="epub"]',
    ) as HTMLElement;
    expect(retainedBadge.getAttribute('aria-label')).toContain('60% read');
    expect(document.activeElement).toBe(
      fixture.nativeElement.querySelector('button[id$="-epub"]'),
    );
  });

  it('rejects a confirmed removal when the book gained another format', async () => {
    const fixture = TestBed.createComponent(LibraryPageComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    await vi.waitFor(() => expect(component.displayedBooks).toHaveLength(1));
    const owner = logicalBookFromVariant(book);
    const associated = {
      ...owner,
      variants: { ...owner.variants, pdf: secondBook.id },
    };
    repository.listBooks.mockResolvedValue([book, secondBook]);
    repository.listLogicalBooks.mockResolvedValue([associated]);
    repository.findLogicalBookByVariant.mockResolvedValue(associated);
    await component['removeBook'](book, owner);

    expect(associations.deleteVariant).not.toHaveBeenCalled();
    expect(component.errorMessage).toContain('The book’s formats changed.');
    expect(component.displayedBooks[0].variants.pdf?.id).toBe(secondBook.id);
  });

  it('keeps the original reader navigation when the opening control is activated twice', async () => {
    const fixture = TestBed.createComponent(LibraryPageComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    await vi.waitFor(() => expect(component.displayedBooks).toHaveLength(1));
    const [card] = component.displayedBooks;
    const router = TestBed.inject(Router);
    let finish!: (navigated: boolean) => void;
    vi.spyOn(router, 'navigate').mockReturnValueOnce(
      new Promise<boolean>((resolve) => {
        finish = resolve;
      }),
    );
    const first = component.openPreferredFormat(card);
    try {
      await vi.waitFor(() => expect(router.navigate).toHaveBeenCalledOnce());
      await component.readFormat(card, 'epub');
      expect(router.navigate).toHaveBeenCalledOnce();
    } finally {
      finish(true);
      await first;
    }
  });

  it('allows cancelling queued files and keeps focus in the library', async () => {
    const active = { completed: 1, total: 3, currentFile: 'active.pdf' };
    publicationImports.progress.mockReturnValue(active);
    publicationImports.cancelActiveBatch.mockImplementation(() => {
      publicationImports.progress.mockReturnValue({
        ...active,
        cancellationRequested: true,
      });
      return true;
    });
    const fixture = TestBed.createComponent(LibraryPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const view = fixture.nativeElement as HTMLElement;
    const cancel = Array.from(view.querySelectorAll('button')).find(
      (button) => button.textContent.trim() === 'Cancel remaining files',
    );
    expect(cancel).toBeDefined();
    cancel?.focus();
    cancel?.click();
    fixture.detectChanges();
    expect(publicationImports.cancelActiveBatch).toHaveBeenCalledOnce();
    expect(view.contains(cancel ?? null)).toBe(false);
    expect(view.querySelector('[role="status"]')?.textContent).toContain(
      'Finishing active.pdf before stopping',
    );
    expect(document.activeElement).toBe(view.querySelector('h1'));
  });

  it.each([false, true])(
    'returns lost focus to import results without overriding navigation (moved: %s)',
    async (moved) => {
      const fixture = TestBed.createComponent(LibraryPageComponent);
      fixture.detectChanges();
      await fixture.whenStable();
      const root: HTMLElement = fixture.nativeElement;
      const otherTarget = root.querySelector<HTMLElement>('#library-heading');
      expect(otherTarget).not.toBeNull();
      platform.pickPublications.mockResolvedValueOnce([ownedBookSource]);
      publicationImports.outcomes.mockReturnValue([
        { sourceName: book.fileName, status: 'added' },
      ]);
      publicationImports.importPublications.mockResolvedValueOnce({
        books: [book],
        added: [book],
        duplicates: [],
        repaired: [],
        failures: [],
      });
      const pending = fixture.componentInstance.importBooks();
      if (moved) otherTarget?.focus();
      await pending;
      fixture.detectChanges();
      const heading = root.querySelector('#import-results-heading');
      expect(heading).not.toBeNull();
      expect(document.activeElement).toBe(moved ? otherTarget : heading);
    },
  );

  it('reports duplicate and mixed multi-book import outcomes', async () => {
    const fixture = TestBed.createComponent(LibraryPageComponent);
    fixture.detectChanges();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.componentInstance.loading).toBe(false);
    });

    platform.pickPublications.mockResolvedValueOnce([ownedBookSource]);
    publicationImports.importPublications.mockResolvedValueOnce({
      books: [book],
      added: [],
      duplicates: [book],
      repaired: [],
      failures: [],
    });
    await fixture.componentInstance.importBooks();
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector('[role="status"]').textContent,
    ).toContain('“Owned book” is already in your library.');

    platform.pickPublications.mockResolvedValueOnce([
      ownedBookSource,
      ownedBookSource,
    ]);
    publicationImports.importPublications.mockResolvedValueOnce({
      books: [book, book],
      added: [book],
      duplicates: [book],
      repaired: [],
      failures: [],
    });
    await fixture.componentInstance.importBooks();
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector('[role="status"]').textContent,
    ).toContain('1 book added; 1 is already in your library.');
  });

  it('keeps successful books while identifying damaged files in a batch', async () => {
    const fixture = TestBed.createComponent(LibraryPageComponent);
    fixture.detectChanges();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(fixture.componentInstance.loading).toBe(false);
    });
    platform.pickPublications.mockResolvedValueOnce([
      ownedBookSource,
      {
        name: 'damaged.pdf',
        mediaType: 'application/pdf',
        open: async () => new Blob(),
      },
    ]);
    publicationImports.importPublications.mockResolvedValueOnce({
      books: [book],
      added: [book],
      duplicates: [],
      repaired: [],
      failures: [
        {
          sourceName: 'damaged.pdf',
          message: 'Invalid PDF structure',
        },
      ],
    });

    await fixture.componentInstance.importBooks();
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('[role="status"]').textContent,
    ).toContain('“Owned book” added to your library.');
    expect(
      fixture.nativeElement.querySelector('[role="alert"]').textContent,
    ).toContain('Could not import “damaged.pdf”: Invalid PDF structure');
  });
});

function membershipConflict(): MembershipReconciliation {
  return {
    schemaVersion: 1,
    conflictId: 'conflict:test',
    status: 'open',
    conflictingChangeIds: ['change:a', 'change:b'],
    affectedVariantIds: [
      `sha256:${'b'.repeat(64)}`,
      `sha256:${'c'.repeat(64)}`,
    ],
    acceptedMembership: [
      {
        logicalBookId: `logical:sha256:${'b'.repeat(64)}`,
        format: 'epub',
        variantId: `sha256:${'b'.repeat(64)}`,
      },
    ],
    rejectedMembership: [
      {
        logicalBookId: `logical:sha256:${'c'.repeat(64)}`,
        format: 'pdf',
        variantId: `sha256:${'c'.repeat(64)}`,
      },
    ],
    detectedAt: '2026-08-20T00:00:00.000Z',
  };
}

function formatMenuTrigger(
  fixture: ComponentFixture<LibraryPageComponent>,
  format: 'EPUB' | 'PDF',
): HTMLButtonElement {
  return fixture.nativeElement.querySelector(
    `button[aria-label="Actions for ${format} of Owned book"]`,
  );
}

function openFormatMenu(
  fixture: ComponentFixture<LibraryPageComponent>,
  format: 'EPUB' | 'PDF',
): HTMLElement {
  const trigger = formatMenuTrigger(fixture, format);
  trigger.focus();
  trigger.click();
  fixture.detectChanges();
  const menu = document.getElementById(
    trigger.getAttribute('aria-controls') ?? '',
  );
  expect(menu).toBeTruthy();
  return menu as HTMLElement;
}
