import { describe, expect, it } from 'vitest';
import { titleFromFileName } from './publication-format';

describe('titleFromFileName', () => {
  it.each([
    ['Field_Guide--Second_Edition.PDF', 'Field Guide Second Edition'],
    ['  Étude__日本語   A-B.epub  ', 'Étude 日本語 A-B'],
    ['Book.pdf.epub', 'Book.pdf'],
    ['_-__.pdf', 'Untitled publication'],
    ['-.epub', 'Untitled publication'],
  ])('converts %j to %j', (fileName, title) => {
    expect(titleFromFileName(fileName)).toBe(title);
  });
});
