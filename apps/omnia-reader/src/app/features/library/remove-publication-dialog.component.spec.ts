import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import type { BookRecord } from '@omnia-reader/reader/domain';
import { RemovePublicationDialogComponent } from './remove-publication-dialog.component';

const publication: BookRecord = {
  id: `sha256:${'a'.repeat(64)}`,
  format: 'pdf',
  fileName: 'field-guide.pdf',
  mediaType: 'application/pdf',
  size: 1024,
  title: 'Field Guide',
  authors: [],
  importedAt: '2026-07-26T00:00:00.000Z',
};

async function renderDialog(remoteSyncEnabled: boolean): Promise<HTMLElement> {
  await TestBed.configureTestingModule({
    imports: [RemovePublicationDialogComponent],
    providers: [
      {
        provide: MAT_DIALOG_DATA,
        useValue: {
          book: publication,
          remainingFormat: null,
          remoteSyncEnabled,
        },
      },
      { provide: MatDialogRef, useValue: { close: vi.fn() } },
    ],
  }).compileComponents();
  const fixture = TestBed.createComponent(RemovePublicationDialogComponent);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('RemovePublicationDialogComponent', () => {
  it('describes the removal as device-only when remote sync is unavailable', async () => {
    const view = await renderDialog(false);
    expect(view.textContent).toContain(
      'This removal only affects this device.',
    );
    expect(view.textContent).not.toContain('At the next successful sync');
  });

  it('distinguishes immediate local removal from later synchronized deletion', async () => {
    const view = await renderDialog(true);
    expect(view.textContent).toContain('On this device');
    expect(view.textContent).toContain('At the next successful sync');
    expect(view.textContent).toContain(
      'its remote publication file is deleted',
    );
  });
});
