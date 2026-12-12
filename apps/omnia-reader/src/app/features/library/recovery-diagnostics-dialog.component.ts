import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { PLATFORM_PORT } from '@omnia-reader/platform';
import type {
  PublicationFormat,
  VariantAvailability,
} from '@omnia-reader/reader/domain';
import { blobReadableStream, downloadBlob } from '../../browser-file-export';

export interface RecoveryDiagnosticsData {
  format: PublicationFormat;
  availability: Extract<VariantAvailability, { cause: string }>;
  synchronizedCopyAvailable: boolean;
}

@Component({
  selector: 'omnia-recovery-diagnostics-dialog',
  templateUrl: './recovery-diagnostics-dialog.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatDialogModule],
})
export class RecoveryDiagnosticsDialogComponent {
  private readonly data = inject<RecoveryDiagnosticsData>(MAT_DIALOG_DATA);
  private readonly platform = inject(PLATFORM_PORT);
  readonly saveStatus = signal<'idle' | 'saving' | 'saved' | 'error'>('idle');
  readonly preview = JSON.stringify(
    {
      schemaVersion: 1,
      application: 'omnia-reader',
      format: this.data.format,
      status: this.data.availability.status,
      cause: this.data.availability.cause,
      synchronizedCopyAvailable: this.data.synchronizedCopyAvailable,
    },
    null,
    2,
  );

  async save(): Promise<void> {
    if (this.saveStatus() === 'saving') return;
    this.saveStatus.set('saving');
    const fileName = 'omnia-recovery-diagnostics.json';
    const mediaType = 'application/json';
    try {
      const blob = new Blob([this.preview], { type: mediaType });
      if (this.platform.supportsStreamingFileSave) {
        const destination = await this.platform.createFileSave({
          suggestedName: fileName,
          mediaType,
          extensions: ['json'],
        });
        if (!destination) {
          this.saveStatus.set('idle');
          return;
        }
        await blobReadableStream(blob, 'Unable to read diagnostics').pipeTo(
          destination.writable,
        );
      } else {
        downloadBlob(blob, fileName);
      }
      this.saveStatus.set('saved');
    } catch {
      this.saveStatus.set('error');
    }
  }
}
