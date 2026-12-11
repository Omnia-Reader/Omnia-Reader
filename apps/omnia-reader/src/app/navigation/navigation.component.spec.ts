import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AUTO_SYNC_SCHEDULER, AutoSyncStatus } from '@omnia-reader/sync/core';

import { BackNavigationService } from '../back-navigation.service';
import {
  SyncConnectionSnapshot,
  SyncConnectionStatusService,
} from '../sync-connection-status.service';
import { NavigationComponent } from './navigation.component';

describe('NavigationComponent', () => {
  let component: NavigationComponent;
  let fixture: ComponentFixture<NavigationComponent>;
  let transientHandler: (() => boolean) | null;
  let unregisterTransientHandler: ReturnType<typeof vi.fn>;
  let syncStatusListener: ((status: AutoSyncStatus) => void) | null;
  let unregisterSyncStatus: ReturnType<typeof vi.fn>;
  const gitMaturity = {
    providerMaturity: 'experimental' as const,
    providerMaturityLabel: 'Experimental' as const,
    providerMaturityConsequence:
      'Release validation is incomplete; keep another backup.',
  };
  const connection = signal<SyncConnectionSnapshot>({
    state: 'ready',
    provider: 'git',
    providerLabel: 'GitHub',
    accountLabel: 'reader',
    destinationLabel: 'reader/library',
    ...gitMaturity,
  });

  beforeEach(async () => {
    transientHandler = null;
    unregisterTransientHandler = vi.fn();
    syncStatusListener = null;
    unregisterSyncStatus = vi.fn();
    connection.set({
      state: 'ready',
      provider: 'git',
      providerLabel: 'GitHub',
      accountLabel: 'reader',
      destinationLabel: 'reader/library',
      ...gitMaturity,
    });
    await TestBed.configureTestingModule({
      imports: [NavigationComponent],
      providers: [
        provideRouter([]),
        {
          provide: BackNavigationService,
          useValue: {
            registerTransientHandler: vi.fn((handler: () => boolean) => {
              transientHandler = handler;
              return unregisterTransientHandler;
            }),
          },
        },
        {
          provide: AUTO_SYNC_SCHEDULER,
          useValue: {
            status: () => ({ phase: 'idle' }),
            subscribe: vi.fn((listener: (status: AutoSyncStatus) => void) => {
              syncStatusListener = listener;
              listener({ phase: 'idle' });
              return unregisterSyncStatus;
            }),
          },
        },
        {
          provide: SyncConnectionStatusService,
          useValue: { snapshot: connection, refresh: vi.fn() },
        },
      ],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(NavigationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('renders the primary library and settings navigation', () => {
    expect(component).toBeTruthy();
    const links = Array.from(
      fixture.nativeElement.querySelectorAll(
        'a',
      ) as NodeListOf<HTMLAnchorElement>,
      (link) => link.textContent?.trim(),
    );

    expect(links.some((link) => link?.includes('Library'))).toBe(true);
    expect(links.some((link) => link?.includes('Settings'))).toBe(true);
  });

  it('opens and closes the mobile navigation', () => {
    const openButton: HTMLButtonElement = fixture.nativeElement.querySelector(
      'button[aria-controls="primary-navigation"]',
    );

    openButton.click();
    fixture.detectChanges();

    expect(component.menuOpen).toBe(true);
    expect(openButton.getAttribute('aria-expanded')).toBe('true');
    const closeButton: HTMLButtonElement = fixture.nativeElement.querySelector(
      'button[aria-label="Close navigation"]',
    );
    expect(closeButton).toBeTruthy();

    closeButton.click();
    fixture.detectChanges();

    expect(component.menuOpen).toBe(false);
    expect(
      fixture.nativeElement
        .querySelector('button[aria-controls="primary-navigation"]')
        .getAttribute('aria-expanded'),
    ).toBe('false');
    expect(unregisterTransientHandler).toHaveBeenCalledOnce();
  });

  it('registers the open mobile navigation as transient back UI', () => {
    component.toggleMenu();

    if (!transientHandler) {
      throw new Error('Expected a transient navigation handler');
    }
    expect(transientHandler()).toBe(true);
    fixture.detectChanges();

    expect(component.menuOpen).toBe(false);
    expect(unregisterTransientHandler).toHaveBeenCalledOnce();
  });

  it('keeps synchronization status visible and links directly to its settings', () => {
    const statusLink: HTMLAnchorElement = fixture.nativeElement.querySelector(
      '[data-testid="global-sync-status"]',
    );

    expect(statusLink.getAttribute('href')).toBe('/settings/sync');
    expect(statusLink.textContent).toContain('Sync ready');
    expect(statusLink.textContent).not.toContain('Experimental');
    expect(statusLink.getAttribute('title')).toContain('reader/library');
    expect(statusLink.querySelector('[data-provider-icon="git"]')).toBeTruthy();
    expect(statusLink.getAttribute('aria-label')).toContain(
      'GitHub: Sync ready.',
    );
    expect(statusLink.getAttribute('aria-label')).toContain('reader/library');
  });

  it('reports live transfer progress and actionable failures globally', () => {
    if (!syncStatusListener) {
      throw new Error('Expected the synchronization status subscription');
    }

    syncStatusListener({
      phase: 'syncing',
      transferProgress: {
        direction: 'upload',
        path: 'books/example/book.epub',
        transferredBytes: 50,
        totalBytes: 200,
      },
    });
    fixture.detectChanges();

    const statusLink: HTMLAnchorElement = fixture.nativeElement.querySelector(
      '[data-testid="global-sync-status"]',
    );
    expect(statusLink.textContent).toContain('Syncing 25%');
    expect(statusLink.getAttribute('aria-label')).toContain(
      'GitHub: Syncing 25%.',
    );
    expect(statusLink.getAttribute('aria-label')).toContain('reader/library');
    expect(statusLink.getAttribute('aria-label')).not.toContain('is ready');

    syncStatusListener({
      phase: 'error',
      errorMessage: 'Reconnect GitHub to continue synchronization.',
    });
    fixture.detectChanges();

    expect(statusLink.textContent).toContain('Sync needs attention');
    expect(statusLink.getAttribute('title')).toContain(
      'Reconnect GitHub to continue synchronization.',
    );

    syncStatusListener({
      phase: 'idle',
      lastSuccessAt: '2026-09-12T12:00:00.000Z',
    });
    fixture.detectChanges();
    expect(statusLink.textContent).toContain('Synced');
    expect(statusLink.textContent).not.toContain('Experimental');
  });

  it.each(['offline', 'cancelled', 'error'] as const)(
    'explains the destination and queued work accessibly when sync is %s',
    (phase) => {
      syncStatusListener?.({
        phase,
        lastSuccessAt: '2026-09-12T12:00:00.000Z',
      });
      fixture.detectChanges();
      const link: HTMLAnchorElement = fixture.nativeElement.querySelector(
        '[data-testid="global-sync-status"]',
      );
      for (const attribute of ['aria-label', 'title']) {
        expect(link.getAttribute(attribute)).toContain('reader/library');
        expect(link.getAttribute(attribute)).toContain('remain queued');
      }
      if (phase === 'cancelled') {
        expect(link.getAttribute('aria-label')).toContain('Resume sync');
        expect(link.getAttribute('title')).not.toContain('Last synchronized');
      }
    },
  );

  it('uses the selected MEGA icon and an accessible offline state', () => {
    connection.set({ state: 'ready', provider: 'mega', providerLabel: 'MEGA' });
    syncStatusListener?.({ phase: 'offline' });
    fixture.detectChanges();
    const link: HTMLAnchorElement = fixture.nativeElement.querySelector(
      '[data-testid="global-sync-status"]',
    );
    expect(link.querySelector('[data-provider-icon="mega"]')).toBeTruthy();
    expect(link.querySelector('[data-provider-icon="git"]')).toBeNull();
    expect(link.getAttribute('aria-label')).toContain('MEGA: Sync paused.');
    expect(link.getAttribute('aria-label')).toContain(
      'when connectivity returns',
    );
  });

  it('keeps a disconnected GitHub icon without displaying stale success', () => {
    connection.set({
      state: 'authorization-required',
      provider: 'git',
      providerLabel: 'GitHub',
    });
    syncStatusListener?.({
      phase: 'idle',
      lastSuccessAt: '2026-09-12T12:00:00.000Z',
    });
    fixture.detectChanges();
    const link: HTMLAnchorElement = fixture.nativeElement.querySelector(
      '[data-testid="global-sync-status"]',
    );
    expect(link.querySelector('[data-provider-icon="git"]')).toBeTruthy();
    expect(link.getAttribute('aria-label')).toContain('Connect GitHub');
    expect(link.getAttribute('aria-label')).not.toContain('Synced');
  });

  it('guides users to configure synchronization and releases its listener', () => {
    connection.set({ state: 'local-only', provider: null });
    fixture.detectChanges();

    const statusLink: HTMLAnchorElement = fixture.nativeElement.querySelector(
      '[data-testid="global-sync-status"]',
    );
    expect(statusLink.textContent).toContain('Set up sync');
    expect(statusLink.getAttribute('title')).toContain(
      'Set up Git synchronization',
    );

    fixture.destroy();
    expect(unregisterSyncStatus).toHaveBeenCalledOnce();
  });

  it('never presents stale success as synced when setup is incomplete', () => {
    if (!syncStatusListener) {
      throw new Error('Expected the synchronization status subscription');
    }
    syncStatusListener({
      phase: 'idle',
      lastSuccessAt: '2026-08-01T12:00:00.000Z',
    });
    connection.set({
      state: 'destination-required',
      provider: 'git',
      providerLabel: 'GitHub',
      accountLabel: 'reader',
      ...gitMaturity,
    });
    fixture.detectChanges();

    const statusLink: HTMLAnchorElement = fixture.nativeElement.querySelector(
      '[data-testid="global-sync-status"]',
    );
    expect(statusLink.textContent).toContain('Choose repository');
    expect(statusLink.textContent).not.toContain('Synced');
    expect(statusLink.getAttribute('title')).toContain('reader');
  });
});

describe('NavigationComponent in a local-only build', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NavigationComponent],
      providers: [
        provideRouter([]),
        {
          provide: BackNavigationService,
          useValue: {
            registerTransientHandler: () => () => undefined,
          },
        },
        {
          provide: SyncConnectionStatusService,
          useValue: {
            snapshot: signal<SyncConnectionSnapshot>({
              state: 'local-only',
              provider: null,
            }),
            refresh: vi.fn(),
          },
        },
      ],
    }).compileComponents();
  });

  it('explains that the library stays local without exposing a sync route', () => {
    const fixture = TestBed.createComponent(NavigationComponent);
    fixture.detectChanges();

    const statusLink: HTMLAnchorElement = fixture.nativeElement.querySelector(
      '[data-testid="global-sync-status"]',
    );
    expect(statusLink.textContent).toContain('Local only');
    expect(statusLink.getAttribute('href')).toBe('/settings');
    expect(statusLink.getAttribute('title')).toContain(
      'keeps books and reading activity on this device',
    );
  });
});
