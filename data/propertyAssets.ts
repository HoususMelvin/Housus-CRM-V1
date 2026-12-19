import type { StaticImageData } from "next/image";
import type { PropertyImage } from "./properties";

/**
 * Type definitions and fallback stubs for property asset discovery.
 * At build/dev time, `scripts/property-assets-loader.cjs` replaces this module
 * with static ES imports generated from:
 * - `src/assets/<slug>/hero/*`
 * - `src/assets/<slug>/facilities/<facility>/*`
 */

export function getHeroImages(_slug: string): StaticImageData[] {
  return [];
}

export function getFacilityImages(_slug: string): { name: string; image: StaticImageData }[] {
  return [];
}

export function heroImagesFor(_slug: string, fallback: StaticImageData[] = []): StaticImageData[] {
  return fallback;
}

export function facilityImagesFor(
  _slug: string,
  fallback: { name: string; image: PropertyImage }[] = [],
): { name: string; image: PropertyImage }[] {
  return fallback;
}

export function getGalleryImages(_slug: string): StaticImageData[] {
  return [];
}

export function galleryImagesFor(_slug: string, fallback: PropertyImage[] = []): PropertyImage[] {
  return fallback;
}
