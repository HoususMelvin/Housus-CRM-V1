import { describe, it, expect } from 'vitest';
import { formatPrice, formatArea, formatRelativeTime } from '../../lib/format';

describe('formatPrice', () => {
  it('formats a single price', () => {
    expect(formatPrice(1300000)).toBe('RM 1.3 mil');
  });
  it('formats a range', () => {
    expect(formatPrice(1300000, 5800000)).toBe('RM 1.3 mil – RM 5.8 mil');
  });
  it('formats null as price on request', () => {
    expect(formatPrice(null)).toBe('Price on request');
  });
});

describe('formatArea', () => {
  it('formats sqft with thousands separator', () => {
    expect(formatArea(2400)).toBe('2,400 sqft');
  });
});

describe('formatRelativeTime', () => {
  it('formats under an hour as "Just now"', () => {
    expect(formatRelativeTime(new Date(Date.now() - 10 * 60_000).toISOString())).toBe('Just now');
  });
  it('formats hours ago', () => {
    expect(formatRelativeTime(new Date(Date.now() - 2 * 3_600_000).toISOString())).toBe('2 hrs ago');
  });
  it('formats exactly one day ago as Yesterday', () => {
    expect(formatRelativeTime(new Date(Date.now() - 30 * 3_600_000).toISOString())).toBe('Yesterday');
  });
  it('formats multiple days ago', () => {
    expect(formatRelativeTime(new Date(Date.now() - 50 * 3_600_000).toISOString())).toBe('2 days ago');
  });
});
