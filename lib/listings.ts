export type ListingCategory = 'resale' | 'new_development';

export type UnitType = {
  type: string;
  layout: string | null;
  size: number;
  units: number | null;
  bedBath: string | null;
  parking: string | null;
  price: number | null;
};

// Explicit column list matching the anon column grant in
// supabase/migrations/0021_restrict_public_columns.sql and 0024_public_site_fidelity.sql.
// Keep in sync with those grants.
export const PROPERTY_FIELDS =
  'id, title, description, area, price, price_max, size, bedrooms, bathrooms, photos, listing_category, is_featured, listed_by_agent_id, created_at, verification_status, status, tenure, developer, completion_stage, maintenance_fee, unit_types, amenities, nearest_transit, rental_yield, highlight' as const;

export type PublicProperty = {
  id: string;
  title: string;
  description: string | null;
  area: string;
  price: number | null;
  price_max: number | null;
  size: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  photos: string[];
  listing_category: ListingCategory;
  is_featured: boolean;
  listed_by_agent_id: string | null;
  status: 'available' | 'reserved' | 'sold';
  tenure: string | null;
  developer: string | null;
  completion_stage: string | null;
  maintenance_fee: number | null;
  unit_types: UnitType[] | null;
  amenities: string[];
  nearest_transit: string | null;
  rental_yield: number | null;
  highlight: string | null;
};

export type ListingFilters = {
  area?: string;
  category?: ListingCategory;
  minPrice?: number;
  maxPrice?: number;
  minBeds?: number;
};

const CATEGORIES: ListingCategory[] = ['resale', 'new_development'];

export function parseListingFilters(searchParams: URLSearchParams): ListingFilters {
  const filters: ListingFilters = {};
  const area = searchParams.get('area');
  if (area) filters.area = area;

  const category = searchParams.get('category');
  if (category && (CATEGORIES as string[]).includes(category)) {
    filters.category = category as ListingCategory;
  }

  const minPrice = searchParams.get('minPrice');
  if (minPrice && !Number.isNaN(Number(minPrice))) filters.minPrice = Number(minPrice);

  const maxPrice = searchParams.get('maxPrice');
  if (maxPrice && !Number.isNaN(Number(maxPrice))) filters.maxPrice = Number(maxPrice);

  const minBeds = searchParams.get('minBeds');
  if (minBeds && !Number.isNaN(Number(minBeds))) filters.minBeds = Number(minBeds);

  return filters;
}

export function getListingBadge(
  property: Pick<PublicProperty, 'listing_category' | 'completion_stage'>
): { text: string; variant: 'sand' | 'outline' } {
  if (property.listing_category === 'new_development') {
    return { text: (property.completion_stage ?? 'NEW DEV').toUpperCase(), variant: 'sand' };
  }
  return { text: 'RESALE', variant: 'outline' };
}
