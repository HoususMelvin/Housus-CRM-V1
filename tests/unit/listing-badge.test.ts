import { describe, it, expect } from 'vitest';
import { getListingBadge } from '../../lib/listings';

describe('getListingBadge', () => {
  it('badges a new development with its completion stage, sand variant', () => {
    expect(getListingBadge({ listing_category: 'new_development', completion_stage: 'Pre-Launch' }))
      .toEqual({ text: 'PRE-LAUNCH', variant: 'sand' });
  });
  it('falls back to NEW DEV when completion_stage is null', () => {
    expect(getListingBadge({ listing_category: 'new_development', completion_stage: null }))
      .toEqual({ text: 'NEW DEV', variant: 'sand' });
  });
  it('badges a resale listing as Resale, outline variant', () => {
    expect(getListingBadge({ listing_category: 'resale', completion_stage: null }))
      .toEqual({ text: 'RESALE', variant: 'outline' });
  });
});
