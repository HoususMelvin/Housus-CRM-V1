import { REGIONS, regionOf, type Region } from "@/data/regions";
import { heroImagesFor } from "@/data/propertyAssets";
import type { StaticImageData } from "next/image";

export type ListingType = "new-launch" | "for-sale";
export type PropertyImage = StaticImageData | string;

export type Property = {
  slug: string;
  name: string;
  area: string;
  type: ListingType;
  priceFrom: number; // RM
  priceTo: number; // RM
  sizeFrom: number; // sq ft
  sizeTo: number; // sq ft
  bedrooms: number[];
  tenure: string;
  completion: string;
  usp: string;
  images: PropertyImage[];
  /** Pin position on the placeholder map, as % from left / top. Replace with lat/lng when a real map is added. */
  mapPosition: { x: number; y: number };
  /** Approximate real location [longitude, latitude] for the street map. Placeholder until client gives exact addresses. */
  lngLat: [number, number];
  /** true = invented listing used only to fill the layout. */
  sample?: boolean;
};

// PLACEHOLDER DATA. Names for psq/pdh are inferred from the image filenames; all prices and sizes are dummy values.
export const properties: Property[] = [
  {
    slug: "pavilion-square-luxury-residences",
    name: "Pavilion Square Luxury Residences",
    area: "Bukit Bintang",
    type: "new-launch",
    priceFrom: 1_319_000,
    priceTo: 5_409_000,
    sizeFrom: 504,
    sizeTo: 1272,
    bedrooms: [0, 1, 2, 3],
    tenure: "Leasehold",
    completion: "Q3 2029",
    usp: "118m rooftop sky infinity pool & direct link-bridge to Pavilion KL",
    images: heroImagesFor("pavilion-square-luxury-residences"),
    mapPosition: { x: 60, y: 44 },
    lngLat: [101.7135, 3.149],
  },
  {
    // REAL DATA from Pavilion Square eBrochure (Corporate Suites); tenure & completion shared with Pavilion Square.
    slug: "pavilion-square-corporate-suites",
    name: "Pavilion Square Corporate Suites",
    area: "Bukit Bintang",
    type: "new-launch",
    priceFrom: 1_200_000,
    priceTo: 4_800_000,
    sizeFrom: 1093,
    sizeTo: 9770,
    bedrooms: [0],
    tenure: "Leasehold",
    completion: "Q3 2029",
    usp: "106 strata office suites with dedicated link-bridge to Pavilion KL",
    images: heroImagesFor("pavilion-square-corporate-suites"),
    mapPosition: { x: 60, y: 44 },
    lngLat: [101.7135, 3.149],
  },
  {
    // REAL DATA from Melvin's Drive folder "Aetas Taman Desa": ATD HOUSUS Internal Deck 2 (p2, p9, p60–62),
    // Sales Kit V3 20261020 (p34) and the FAQ (Q58). Where they disagree, the deck wins (Aariz, 17 Nov).
    slug: "taman-desa-new-residence",
    name: "Taman Desa New Residence",
    area: "Taman Desa",
    type: "new-launch",
    priceFrom: 2_150_000,
    priceTo: 3_900_000,
    sizeFrom: 2400,
    sizeTo: 3843,
    bedrooms: [3, 4, 5],
    tenure: "Freehold",
    completion: "1Q 2031",
    usp: "Freehold, low-density homes on the highest point of Taman Desa",
    images: heroImagesFor("taman-desa-new-residence"),
    mapPosition: { x: 52, y: 72 },
    lngLat: [101.687, 3.1035],
  },
  {
    // REAL DATA from the Ashbourne Sales Kit (30 Oct 2026): p21 (masterplan), p52 (price table).
    slug: "the-ashbourne",
    name: "The Ashbourne",
    area: "U-Thant",
    type: "new-launch",
    priceFrom: 2_081_000,
    priceTo: 4_274_000,
    sizeFrom: 1491,
    sizeTo: 2661,
    bedrooms: [3, 4],
    tenure: "Freehold",
    completion: "To be confirmed", // not in the sales kit
    usp: "Freehold homes in the embassy enclave of U-Thant, 600 m from Ampang Park LRT",
    images: heroImagesFor("the-ashbourne"),
    mapPosition: { x: 66, y: 40 }, // approximate, east of KLCC
    lngLat: [101.7215, 3.159], // approximate (Jalan Ampang near Jalan Tun Razak), not geocoded
  },
  {
    // REAL DATA from Melvin's Drive folder "D2 Imperial Residences RA": Floor Plan kits (Oct 2025, Apr 2026),
    // Typical e-Brochure, PDH Overview (Mar 2026), RA Payment Schedule. Pulled 30 Nov 2026.
    slug: "imperial-residences",
    name: "Imperial Residences",
    area: "Damansara Heights",
    type: "new-launch",
    // Only one price is in the files: unit RA/S-30-01 (Type H1a, level 30), list price RM6.3M. Other types: no price yet.
    priceFrom: 6_300_000,
    priceTo: 6_300_000,
    sizeFrom: 3369,
    sizeTo: 7438,
    bedrooms: [3, 4, 5],
    tenure: "Freehold",
    completion: "To be confirmed", // payment schedule: vacant possession about 52 months from SPA date
    usp: "154 residences above the Pavilion Damansara Heights MRT station and mall",
    images: heroImagesFor("imperial-residences"),
    mapPosition: { x: 35, y: 42 }, // next to the Pavilion Damansara Heights pin
    lngLat: [101.66324671, 3.14634522], // Mapbox search "Pavilion Damansara Heights", 30 Nov
  },
  {
    // REAL DATA from PDH (RC) Royal Suites.pdf (5 Jan 2022).
    slug: "royal-suites",
    name: "Royal Suites",
    area: "Damansara Heights",
    type: "new-launch",
    priceFrom: 0,
    priceTo: 0,
    sizeFrom: 452,
    sizeTo: 1679,
    bedrooms: [0, 1, 2, 3],
    tenure: "Freehold",
    completion: "To be confirmed",
    usp: "490 residences across 51 storeys, closest tower to Pavilion Damansara Heights MRT",
    images: heroImagesFor("royal-suites"),
    mapPosition: { x: 35, y: 42 },
    lngLat: [101.66324671, 3.14634522],
  },
];

export const LISTING_TYPE_LABEL: Record<ListingType, string> = {
  "new-launch": "New launch",
  "for-sale": "For sale",
};

export const PRICE_RANGES = [
  { id: "any", label: "Any price", min: 0, max: Infinity },
  { id: "u1", label: "Under RM 1M", min: 0, max: 1_000_000 },
  { id: "1-2", label: "RM 1M – 2M", min: 1_000_000, max: 2_000_000 },
  { id: "2-4", label: "RM 2M – 4M", min: 2_000_000, max: 4_000_000 },
  { id: "4+", label: "Above RM 4M", min: 4_000_000, max: Infinity },
] as const;

// C-W-65: the filter bar's third dropdown is now the size in sq ft (it used to be Area).
export const SIZE_RANGES = [
  { id: "any", label: "Any size (sq ft)", min: 0, max: Infinity },
  { id: "u1500", label: "Under 1,500 sq ft", min: 0, max: 1_500 },
  { id: "1500-3000", label: "1,500 – 3,000 sq ft", min: 1_500, max: 3_000 },
  { id: "3000-5000", label: "3,000 – 5,000 sq ft", min: 3_000, max: 5_000 },
  { id: "5000+", label: "Above 5,000 sq ft", min: 5_000, max: Infinity },
] as const;

export type PropertyFilters = {
  price: (typeof PRICE_RANGES)[number]["id"];
  bedrooms: number; // -1 = Studio, 0 = Any, 1–5 = minimum bedrooms
  size: (typeof SIZE_RANGES)[number]["id"];
  area: string; // "all" or an area name. No dropdown any more; kept for old ?area= links.
  region: Region | "all"; // C-W-64: KL Central/North/East/South/West, see src/data/regions.ts
};

export const STUDIO_FILTER = -1;
export const DEFAULT_FILTERS: PropertyFilters = { price: "any", bedrooms: 0, size: "any", area: "all", region: "all" };

export const AREAS = Array.from(new Set(properties.map((p) => p.area))).sort();

export function filterProperties(list: Property[], f: PropertyFilters) {
  const range = PRICE_RANGES.find((r) => r.id === f.price) ?? PRICE_RANGES[0];
  const size = SIZE_RANGES.find((r) => r.id === f.size) ?? SIZE_RANGES[0];
  return list.filter(
    (p) =>
      p.priceFrom < range.max &&
      p.priceTo >= range.min &&
      p.sizeFrom < size.max &&
      p.sizeTo >= size.min &&
      (f.bedrooms === 0 ||
        (f.bedrooms === STUDIO_FILTER ? p.bedrooms.includes(0) : Math.max(...p.bedrooms) >= f.bedrooms)) &&
      (f.area === "all" || p.area === f.area) &&
      (f.region === "all" || regionOf(p.lngLat) === f.region),
  );
}

export function getProperty(slug: string) {
  return properties.find((p) => p.slug === slug);
}

/** Turns URL query values (?price=&bedrooms=&size=&area=) into safe filters. Unknown values fall back to "any". */
export function parseFilters(q: Record<string, string | string[] | undefined>): PropertyFilters {
  const get = (k: string) => (Array.isArray(q[k]) ? q[k]![0] : q[k]) as string | undefined;
  const price = get("price");
  const bedrooms = Number(get("bedrooms") ?? 0);
  const area = get("area");
  const size = get("size");
  const region = get("region");
  return {
    price: PRICE_RANGES.some((r) => r.id === price) ? (price as PropertyFilters["price"]) : "any",
    bedrooms: Number.isInteger(bedrooms) && bedrooms >= STUDIO_FILTER && bedrooms <= 5 ? bedrooms : 0,
    size: SIZE_RANGES.some((r) => r.id === size) ? (size as PropertyFilters["size"]) : "any",
    area: area && AREAS.includes(area) ? area : "all",
    region: REGIONS.includes(region as Region) ? (region as Region) : "all",
  };
}
