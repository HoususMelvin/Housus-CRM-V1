import { describe, it, expect } from 'vitest';
import { parseCsv, csvToRecords } from '../../lib/csv';

describe('parseCsv', () => {
  it('splits simple rows', () => {
    expect(parseCsv('a,b,c\n1,2,3')).toEqual([['a', 'b', 'c'], ['1', '2', '3']]);
  });

  it('handles quoted fields with commas and escaped quotes', () => {
    expect(parseCsv('name,note\n"Lim, Jane","said ""hi"""')).toEqual([
      ['name', 'note'],
      ['Lim, Jane', 'said "hi"'],
    ]);
  });

  it('ignores blank lines', () => {
    expect(parseCsv('a,b\n\n1,2\n')).toEqual([['a', 'b'], ['1', '2']]);
  });
});

describe('csvToRecords', () => {
  it('maps rows to objects by lowercased header', () => {
    expect(csvToRecords('Name,Phone\nJane,012\n')).toEqual([{ name: 'Jane', phone: '012' }]);
  });

  it('returns empty array for empty input', () => {
    expect(csvToRecords('')).toEqual([]);
  });
});
