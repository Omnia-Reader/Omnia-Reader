import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  inject,
  OnInit,
  ViewChild,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import {
  LIBRARY_QUARANTINE_REPOSITORY,
  LibraryQuarantineService,
  QuarantinedLibraryRecord,
} from '@omnia-reader/library/data-access';
import {
  LIBRARY_BACKUP_MEDIA_TYPE,
  LibraryBackupService,
  LibraryBackupExportProgress,
  LibraryBackupRestoreConflict,
  LibraryBackupRestoreConflictError,
  LibraryBackupRestorePreview,
} from '@omnia-reader/library/data-access/backup';
import { PLATFORM_PORT } from '@omnia-reader/platform';
import { PlatformStorageStatus } from '@omnia-reader/reader/domain';
import { SyncConnectionStatusService } from '../../sync-connection-status.service';

@Component({
  selector: 'omnia-settings-page',
  templateUrl: './settings-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatCardModule, MatIconModule, RouterLink],
  providers: [
    {
      provide: LibraryQuarantineService,
      useFactory: () =>
        new LibraryQuarantineService(inject(LIBRARY_QUARANTINE_REPOSITORY)),
    },
  ],
})
export class SettingsPageComponent implements OnInit {
  @ViewChild('restoreBackupButton', { read: ElementRef })
  private restoreBackupButton?: ElementRef<HTMLButtonElement>;
  @ViewChild('restorePreviewPanel', { read: ElementRef })
  private restorePreviewPanel?: ElementRef<HTMLElement>;
  private readonly backups = inject(LibraryBackupService);
  private readonly quarantine = inject(LibraryQuarantineService);
  private readonly platform = inject(PLATFORM_PORT);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly syncConnection = inject(SyncConnectionStatusService);
  private backupAbortController: AbortController | null = null;

  busy = false;
  backupProgressMessage: string | null = null;
  backupExportActive = false;
  errorMessage: string | null = null;
  statusMessage: string | null = null;
  restoreConflicts: readonly LibraryBackupRestoreConflict[] = [];
  restorePreview: LibraryBackupRestorePreview | null = null;
  quarantineLoading = true;
  quarantineErrorMessage: string | null = null;
  quarantinedRecords: readonly QuarantinedLibraryRecord[] = [];
  storageLoading = true;
  storageRequesting = false;
  storageStatus: PlatformStorageStatus | null = null;
  storageErrorMessage: string | null = null;
  storageStatusMessage: string | null = null;

  async ngOnInit(): Promise<void> {
    await Promise.all([
      this.loadStorageStatus(),
      this.loadQuarantinedRecords(),
      this.syncConnection.refresh(),
    ]);
  }

  get syncConnectionDescription(): string {
    const connection = this.syncConnection.snapshot();
    switch (connection.state) {
      case 'checking':
        return 'Checking the current synchronization connection…';
      case 'gateway-unavailable':
        return `${connection.providerLabel ?? 'The synchronization'} gateway is unavailable. Your local library remains available.`;
      case 'provider-unconfigured':
        return `${connection.providerLabel ?? 'The synchronization provider'} must be configured on this gateway before an account can connect.`;
      case 'authorization-required':
        return `Connect your ${connection.providerLabel ?? 'provider'} account to continue setup.`;
      case 'destination-required':
        return connection.provider === 'git'
          ? `${connection.providerLabel} account ${connection.accountLabel} is connected. Choose a repository to finish setup.`
          : `${connection.providerLabel} account ${connection.accountLabel} is connected. Choose a folder to finish setup.`;
      case 'ready':
        return `${connection.providerLabel} is connected as ${connection.accountLabel} and synchronizes with ${connection.destinationLabel}.`;
      default:
        return 'Connect GitHub or MEGA to protect and restore your library across devices.';
    }
  }

  get syncConnectionAction(): string {
    switch (this.syncConnection.snapshot().state) {
      case 'ready':
        return 'Manage library sync';
      case 'local-only':
        return 'Configure library sync';
      default:
        return 'Continue sync setup';
    }
  }

  get storagePersistenceLabel(): string {
    switch (this.storageStatus?.persistence) {
      case 'persistent':
        return 'Protected';
      case 'best-effort':
        return 'Best effort';
      default:
        return 'Unavailable';
    }
  }

  get storagePersistenceDescription(): string {
    switch (this.storageStatus?.persistence) {
      case 'persistent':
        return this.platform.kind === 'web'
          ? 'The browser should not automatically evict this offline library when storage is under pressure.'
          : 'The offline library is stored in application-managed files on this device.';
      case 'best-effort':
        return 'The browser may remove local books and progress when storage is under pressure. Keep a current backup or request protection.';
      default:
        return 'This platform does not expose a persistent-storage permission. Keep a current portable backup.';
    }
  }

  get storageUsagePercent(): number | null {
    const usage = this.storageStatus?.usageBytes;
    const quota = this.storageStatus?.quotaBytes;
    if (
      usage === undefined ||
      quota === undefined ||
      !Number.isFinite(usage) ||
      !Number.isFinite(quota) ||
      quota <= 0
    ) {
      return null;
    }
    return Math.min(100, Math.max(0, (usage / quota) * 100));
  }

  get storageUsageLabel(): string | null {
    const usage = this.storageStatus?.usageBytes;
    const quota = this.storageStatus?.quotaBytes;
    if (usage === undefined || quota === undefined || quota <= 0) {
      return null;
    }
    return `${formatBytes(usage)} of ${formatBytes(quota)} used`;
  }

  async requestPersistentStorage(): Promise<void> {
    if (
      this.storageRequesting ||
      this.storageStatus?.persistence !== 'best-effort'
    ) {
      return;
    }

    this.storageRequesting = true;
    this.storageErrorMessage = null;
    this.storageStatusMessage = null;
    this.changeDetector.markForCheck();
    try {
      this.storageStatus = await this.platform.requestPersistentStorage();
      this.storageStatusMessage =
        this.storageStatus.persistence === 'persistent'
          ? 'Offline library storage is now protected from automatic browser eviction.'
          : 'This browser did not grant persistent storage. Keep a current portable backup.';
    } catch (error) {
      this.storageErrorMessage =
        error instanceof Error
          ? error.message
          : 'Unable to request persistent offline storage.';
    } finally {
      this.storageRequesting = false;
      this.changeDetector.markForCheck();
    }
  }

  private async loadStorageStatus(): Promise<void> {
    try {
      this.storageStatus = await this.platform.getStorageStatus();
    } catch (error) {
      this.storageErrorMessage =
        error instanceof Error
          ? error.message
          : 'Unable to inspect offline storage.';
    } finally {
      this.storageLoading = false;
      this.changeDetector.markForCheck();
    }
  }

  private async loadQuarantinedRecords(): Promise<void> {
    try {
      this.quarantinedRecords = await this.quarantine.listRecords();
    } catch (error) {
      this.quarantineErrorMessage =
        error instanceof Error
          ? error.message
          : 'Unable to inspect recovered local data.';
    } finally {
      this.quarantineLoading = false;
      this.changeDetector.markForCheck();
    }
  }

  async exportBackup(): Promise<void> {
    await this.runBusy(async () => {
      const now = new Date();
      const controller = new AbortController();
      this.backupAbortController = controller;
      this.backupExportActive = true;
      const options = {
        signal: controller.signal,
        onProgress: (progress: LibraryBackupExportProgress) => {
          this.backupProgressMessage = describeBackupProgress(progress);
          this.changeDetector.markForCheck();
        },
      };

      let backup: { fileName: string; bookCount: number };
      try {
        if (this.platform.supportsStreamingFileSave) {
          const destination = await this.platform.createFileSave({
            suggestedName: this.backups.backupFileName(now),
            mediaType: LIBRARY_BACKUP_MEDIA_TYPE,
            extensions: [],
          });
          if (!destination) {
            this.statusMessage = 'Backup export cancelled.';
            return;
          }
          backup = await this.backups.exportArchiveTo(
            destination.writable,
            now,
            options,
          );
        } else {
          const exported = await this.backups.exportArchive(now, options);
          downloadBlob(exported.blob, exported.fileName);
          backup = exported;
        }
      } finally {
        this.backupAbortController = null;
        this.backupExportActive = false;
        this.backupProgressMessage = null;
        this.changeDetector.markForCheck();
      }
      this.statusMessage =
        backup.bookCount === 1
          ? 'Backup saved with 1 publication.'
          : `Backup saved with ${backup.bookCount} publications.`;
    });
  }

  cancelBackupExport(): void {
    this.backupAbortController?.abort(
      new DOMException('Backup export was cancelled', 'AbortError'),
    );
  }

  async importBackup(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.item(0);
    input.value = '';
    if (!file) {
      return;
    }

    await this.runBusy(async () => {
      this.restorePreview = null;
      this.restoreConflicts = [];
      this.restorePreview = await this.backups.prepareRestore(file);
      this.restoreConflicts = this.restorePreview.conflicts;
      if (this.restoreConflicts.length > 0) {
        throw new LibraryBackupRestoreConflictError(this.restoreConflicts);
      }
      this.errorMessage = null;
      this.statusMessage = null;
    });
    this.changeDetector.detectChanges();
    const focusTarget =
      this.restorePreviewPanel?.nativeElement ??
      this.restoreBackupButton?.nativeElement;
    focusTarget?.focus({ preventScroll: true });
  }

  async confirmRestore(): Promise<void> {
    const preview = this.restorePreview;
    if (!preview || preview.conflicts.length > 0 || this.busy) return;
    await this.runBusy(async () => {
      const result = await preview.restore();
      this.restorePreview = null;
      this.restoreConflicts = [];
      this.errorMessage = null;
      this.statusMessage =
        `Backup restored: ${result.booksAdded} added, ` +
        `${result.booksUpdated} updated, ` +
        `${result.progressRestored} progress records restored, ` +
        `${result.progressDocumentsRestored} device progress records restored, ` +
        `${result.bookmarksRestored} bookmarks restored, ` +
        `${result.annotationsRestored} annotations restored.`;
    });
    this.changeDetector.detectChanges();
    this.restoreBackupButton?.nativeElement?.focus();
  }

  cancelRestorePreview(): void {
    this.restorePreview = null;
    this.restoreConflicts = [];
    this.errorMessage = null;
    this.changeDetector.markForCheck();
    this.restoreBackupButton?.nativeElement?.focus();
  }

  dismissRestoreConflicts(): void {
    this.restoreConflicts = [];
    this.errorMessage = null;
    this.changeDetector.markForCheck();
    this.restoreBackupButton?.nativeElement?.focus();
  }

  describeRestoreConflict(conflict: LibraryBackupRestoreConflict): string {
    const format = conflict.format.toUpperCase();
    return conflict.kind === 'format-slot-occupied'
      ? `${format} slot in ${conflict.archiveLogicalBookId} is occupied by ${conflict.currentVariantId}.`
      : `${format} variant ${conflict.archiveVariantId} already belongs to ${conflict.currentLogicalBookId}.`;
  }

  async exportQuarantinedRecords(): Promise<void> {
    await this.runBusy(async () => {
      const exported = await this.quarantine.exportRecords();
      downloadBlob(exported.blob, exported.fileName);
      this.statusMessage =
        exported.recordCount === 1
          ? 'Recovery data exported with 1 quarantined record.'
          : `Recovery data exported with ${exported.recordCount} quarantined records.`;
    }, 'The recovered-data export failed.');
  }

  describeRecordKey(recordKey: IDBValidKey): string {
    if (recordKey instanceof Date) {
      return recordKey.toISOString();
    }
    if (recordKey instanceof ArrayBuffer) {
      return `Binary key (${recordKey.byteLength} bytes)`;
    }
    if (Array.isArray(recordKey)) {
      return recordKey.map((part) => this.describeRecordKey(part)).join(' / ');
    }
    return String(recordKey);
  }

  private async runBusy(
    action: () => Promise<void>,
    fallbackMessage = 'The library backup operation failed.',
  ): Promise<void> {
    this.busy = true;
    if (this.restoreConflicts.length === 0) {
      this.errorMessage = null;
    }
    this.statusMessage = null;
    this.changeDetector.markForCheck();
    try {
      await action();
    } catch (error) {
      if (error instanceof LibraryBackupRestoreConflictError) {
        this.restoreConflicts = error.conflicts;
        this.errorMessage = `Backup restore stopped before making changes because ${
          error.conflicts.length
        } membership ${error.conflicts.length === 1 ? 'conflict was' : 'conflicts were'} found.`;
      } else if (error instanceof DOMException && error.name === 'AbortError') {
        this.statusMessage = 'Backup export cancelled.';
      } else {
        this.errorMessage =
          error instanceof Error ? error.message : fallbackMessage;
      }
    } finally {
      this.busy = false;
      this.changeDetector.markForCheck();
    }
  }
}

function describeBackupProgress(progress: LibraryBackupExportProgress): string {
  if (progress.totalBooks === 0) {
    return 'Preparing empty library backup…';
  }
  return (
    `Exporting publication ${progress.completedBooks} of ${progress.totalBooks}` +
    ` (${formatBytes(progress.processedBytes)} of ${formatBytes(progress.totalBytes)})…`
  );
}

function formatBytes(bytes: number): string {
  if (bytes === 0) {
    return '0 bytes';
  }
  if (bytes < 1024) {
    return `${Math.ceil(bytes)} bytes`;
  }
  if (bytes < 1024 * 1024) {
    return `${Math.ceil(bytes / 1024)} KiB`;
  }
  if (bytes < 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MiB`;
  }
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GiB`;
}

function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.rel = 'noopener';
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
