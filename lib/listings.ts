export type ListingCategory = 'resale' | 'new_development';

// Explicit column list matching the anon column grant in
// supabase/migrations/0021_restrict_public_columns.sql. Keep in sync with that grant.
export const PROPERTY_FIELDS =
  'id, title, description, area, price, price_max, size, bedrooms, bathrooms, photos, listing_category, is_featured, listed_by_agent_id, created_at, verification_status, status' as const;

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
