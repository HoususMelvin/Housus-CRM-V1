import { describe, it, expect } from 'vitest';
import { parseListingFilters } from '../../lib/listings';

describe('parseListingFilters', () => {
  it('parses area and category', () => {
    const params = new URLSearchParams('area=Taman+Desa&category=new_development');
    expect(parseListingFilters(params)).toEqual({ area: 'Taman Desa', category: 'new_development' });
  });
  it('returns empty object for no params', () => {
    expect(parseListingFilters(new URLSearchParams())).toEqual({});
  });
  it('ignores an invalid category value', () => {
    const params = new URLSearchParams('category=bogus');
    expect(parseListingFilters(params)).toEqual({});
  });
  it('parses numeric price/bed bounds', () => {
    const params = new URLSearchParams('minPrice=500000&maxPrice=2000000&minBeds=2');
    expect(parseListingFilters(params)).toEqual({ minPrice: 500000, maxPrice: 2000000, minBeds: 2 });
  });
});
