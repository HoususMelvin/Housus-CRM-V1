import { describe, it, expect } from 'vitest';
import { formatPrice, formatArea } from '../../lib/format';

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
