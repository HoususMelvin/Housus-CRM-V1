export type ListingCategory = 'resale' | 'new_development';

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
