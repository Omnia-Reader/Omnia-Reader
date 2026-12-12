import { Injectable } from '@angular/core';
import type { PublicationFormat } from '@omnia-reader/reader/domain';
import type { LibraryReadingStatus } from './library-view';

export interface LibraryReturnSnapshot {
  searchQuery: string;
  readingStatus: LibraryReadingStatus;
  logicalBookId: string;
  control: 'card' | PublicationFormat;
}

@Injectable({ providedIn: 'root' })
export class LibraryReturnState {
  pending?: LibraryReturnSnapshot;
}
