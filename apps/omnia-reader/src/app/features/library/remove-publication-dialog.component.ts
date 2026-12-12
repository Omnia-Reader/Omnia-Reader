import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import type {
  BookRecord,
  PublicationFormat,
} from '@omnia-reader/reader/domain';

export interface RemovePublicationDialogData {
  book: BookRecord;
  remainingFormat: PublicationFormat | null;
  remoteSyncEnabled: boolean;
}

@Component({
  selector: 'omnia-remove-publication-dialog',
  templateUrl: './remove-publication-dialog.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatDialogModule],
})
export class RemovePublicationDialogComponent {
  readonly data = inject<RemovePublicationDialogData>(MAT_DIALOG_DATA);
  readonly book = this.data.book;
}
