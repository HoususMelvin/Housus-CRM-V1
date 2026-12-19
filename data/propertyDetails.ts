import type { StaticImageData } from "next/image";
import type { Property, PropertyImage } from "./properties";
import { facilityImagesFor, galleryImagesFor } from "./propertyAssets";
import { agents, type Agent } from "./agents";

import psqDropOff from "@/assets/pavilion-square-luxury-residences/hero/02-drop-off.jpg";
import psqCsDropOff from "@/assets/pavilion-square-corporate-suites/hero/02-drop-off.jpg";
import psqCsFp1 from "@/assets/pavilion-square-corporate-suites/floor-plans/office-1.webp";
import psqCsFp2 from "@/assets/pavilion-square-corporate-suites/floor-plans/office-2.webp";
import psqCsFp3 from "@/assets/pavilion-square-corporate-suites/floor-plans/office-3.webp";
import psqCsFp3a from "@/assets/pavilion-square-corporate-suites/floor-plans/office-3a.webp";
import psqCsFp5 from "@/assets/pavilion-square-corporate-suites/floor-plans/office-5.webp";
import psqCsFp5a from "@/assets/pavilion-square-corporate-suites/floor-plans/office-5a.webp";
import psqCsFp5b from "@/assets/pavilion-square-corporate-suites/floor-plans/office-5b.webp";
import psqCsFpPenthouse from "@/assets/pavilion-square-corporate-suites/floor-plans/penthouse.webp";
import tdFpA1 from "@/assets/taman-desa-new-residence/floor-plans/simplified-floor-plans/type-a1.webp";
import tdFpA2 from "@/assets/taman-desa-new-residence/floor-plans/simplified-floor-plans/type-a2.webp";
import tdFpB1 from "@/assets/taman-desa-new-residence/floor-plans/simplified-floor-plans/type-b1.webp";
import tdFpB2 from "@/assets/taman-desa-new-residence/floor-plans/simplified-floor-plans/type-b2.webp";
import tdFpC1 from "@/assets/taman-desa-new-residence/floor-plans/simplified-floor-plans/type-c1.webp";
import tdFpC2 from "@/assets/taman-desa-new-residence/floor-plans/simplified-floor-plans/type-c2.webp";
import tdFpD1 from "@/assets/taman-desa-new-residence/floor-plans/simplified-floor-plans/type-d1.webp";
import tdFpD2 from "@/assets/taman-desa-new-residence/floor-plans/simplified-floor-plans/type-d2.webp";
import tdFpC1D1 from "@/assets/taman-desa-new-residence/floor-plans/simplified-floor-plans/type-c1-d1.webp";
import ashFpA from "@/assets/the-ashbourne/floor-plans/type-a.webp";
import ashFpA1 from "@/assets/the-ashbourne/floor-plans/type-a1.webp";
import ashFpA2 from "@/assets/the-ashbourne/floor-plans/type-a2.webp";
import ashFpA3 from "@/assets/the-ashbourne/floor-plans/type-a3.webp";
import ashFpB from "@/assets/the-ashbourne/floor-plans/type-b.webp";
import ashFpC from "@/assets/the-ashbourne/floor-plans/type-c.webp";
import ashFpC1 from "@/assets/the-ashbourne/floor-plans/type-c1.webp";
import ashFpD from "@/assets/the-ashbourne/floor-plans/type-d.webp";
import irFpH1 from "@/assets/damansara-height/imperial-residences/floor-plans/type-h1.webp";
import irFpH1a from "@/assets/damansara-height/imperial-residences/floor-plans/type-h1a.webp";
import irFpH2 from "@/assets/damansara-height/imperial-residences/floor-plans/type-h2.webp";
import irFpH2a from "@/assets/damansara-height/imperial-residences/floor-plans/type-h2a.webp";
import irFpIr1 from "@/assets/damansara-height/imperial-residences/floor-plans/type-ir1.webp";
import rsFpS1 from "@/assets/damansara-height/royal-suites/floor-plans/type-s1.webp";
import rsFpS2 from "@/assets/damansara-height/royal-suites/floor-plans/type-s2.webp";
import rsFpJ1 from "@/assets/damansara-height/royal-suites/floor-plans/type-j1.webp";
import rsFpJ2 from "@/assets/damansara-height/royal-suites/floor-plans/type-j2.webp";
import rsFpJ3 from "@/assets/damansara-height/royal-suites/floor-plans/type-j3.webp";
import rsFpJ4 from "@/assets/damansara-height/royal-suites/floor-plans/type-j4.webp";
import rsFpM1 from "@/assets/damansara-height/royal-suites/floor-plans/type-m1.webp";
import rsFpM2 from "@/assets/damansara-height/royal-suites/floor-plans/type-m2.webp";
import rsFpDk1 from "@/assets/damansara-height/royal-suites/floor-plans/type-dk1.webp";
import rsFpDk2 from "@/assets/damansara-height/royal-suites/floor-plans/type-dk2.webp";
import bevFpA from "@/assets/beverly-residence/floor-plans/type-a.webp";
import bevFpA1 from "@/assets/beverly-residence/floor-plans/type-a1.webp";
import bevFpB from "@/assets/beverly-residence/floor-plans/type-b.webp";
import bevFpB1 from "@/assets/beverly-residence/floor-plans/type-b1.webp";
import bevFpC from "@/assets/beverly-residence/floor-plans/type-c.webp";
import bevFpC1 from "@/assets/beverly-residence/floor-plans/type-c1.webp";
import bevFpC2 from "@/assets/beverly-residence/floor-plans/type-c2.webp";
import bevFpC3 from "@/assets/beverly-residence/floor-plans/type-c3.webp";
import bevFpD from "@/assets/beverly-residence/floor-plans/type-d.webp";
import bevFpD1 from "@/assets/beverly-residence/floor-plans/type-d1.webp";
import bevFpE from "@/assets/beverly-residence/floor-plans/type-e.webp";
import psqFpA from "@/assets/pavilion-square-luxury-residences/floor-plans/type-a.webp";
import psqFpB1 from "@/assets/pavilion-square-luxury-residences/floor-plans/type-b1.webp";
import psqFpB2 from "@/assets/pavilion-square-luxury-residences/floor-plans/type-b2.webp";
import psqFpC1 from "@/assets/pavilion-square-luxury-residences/floor-plans/type-c1.webp";
import psqFpC2 from "@/assets/pavilion-square-luxury-residences/floor-plans/type-c2.webp";
import psqFpC3 from "@/assets/pavilion-square-luxury-residences/floor-plans/type-c3.webp";
import psqFpC4 from "@/assets/pavilion-square-luxury-residences/floor-plans/type-c4.webp";
import psqFpD from "@/assets/pavilion-square-luxury-residences/floor-plans/type-d.webp";
import irSu131807 from "@/assets/damansara-height/imperial-residences/show-unit/living/20260722_131807.webp";
import irSu131852 from "@/assets/damansara-height/imperial-residences/show-unit/living/20260722_131852.webp";
import irSu131754 from "@/assets/damansara-height/imperial-residences/show-unit/living/20260722_131754.webp";
import irSu131826 from "@/assets/damansara-height/imperial-residences/show-unit/dining/20260722_131826.webp";
import irSu131835 from "@/assets/damansara-height/imperial-residences/show-unit/dining/20260722_131835.webp";
import irSu134620 from "@/assets/damansara-height/imperial-residences/show-unit/dining/20260722_134620.webp";
import irSu134655 from "@/assets/damansara-height/imperial-residences/show-unit/dining/20260722_134655.webp";
import irSu130933 from "@/assets/damansara-height/imperial-residences/show-unit/dry-kitchen/20260722_130933.webp";
import irSu134722 from "@/assets/damansara-height/imperial-residences/show-unit/dry-kitchen/20260722_134722.webp";
import irSu130049 from "@/assets/damansara-height/imperial-residences/show-unit/master-bedroom/20260722_130049.webp";
import irSu130151 from "@/assets/damansara-height/imperial-residences/show-unit/master-bedroom/20260722_130151.webp";
import irSu130207 from "@/assets/damansara-height/imperial-residences/show-unit/master-bedroom/20260722_130207.webp";
import irSu131424 from "@/assets/damansara-height/imperial-residences/show-unit/bedroom/20260722_131424.webp";
import irSu131503 from "@/assets/damansara-height/imperial-residences/show-unit/bedroom/20260722_131503.webp";
import irSu130036 from "@/assets/damansara-height/imperial-residences/show-unit/bathroom/20260722_130036.webp";
import irSu131443 from "@/assets/damansara-height/imperial-residences/show-unit/bathroom/20260722_131443.webp";
import irSu131110 from "@/assets/damansara-height/imperial-residences/show-unit/bathroom/20260722_131110.webp";
import irSu131252 from "@/assets/damansara-height/imperial-residences/show-unit/walk-in-wardrobe/20260722_131252.webp";
import irSu134735 from "@/assets/damansara-height/imperial-residences/show-unit/study/20260722_134735.webp";
import irSu132101 from "@/assets/damansara-height/imperial-residences/show-unit/lift-lobby/20260722_132101.webp";

// Everything on a development page beyond the listing card data.
// PLACEHOLDER CONTENT: the two Pavilion Square listings have hand-written sample copy; every other
// development gets generic copy from defaultDetails(). Replace with the client's real details.

export type FloorPlan = {
  type: string;
  bedrooms: number;
  bathrooms: number;
  study?: boolean;
  /** "+1" in the developer's naming, e.g. 5+1 bed = 5 bedrooms plus a utility room */
  plusOne?: boolean;
  /** Optional custom layout description (e.g. for commercial strata offices). */
  layoutLabel?: string;
  /** Optional level / floor range (e.g. "Level 3A–23A"). */
  level?: string;
  builtUp: number; // sq ft
  priceFrom: number;
  priceTo: number;
  image?: StaticImageData;
};

export type NearbyGroup = {
  category: string;
  /** lngLat = [longitude, latitude]; places that have it get a numbered pin on the Location map */
  places: { name: string; mins?: number | string; km?: number | string; lngLat?: [number, number] }[];
};

export type PropertyDetails = {
  status: "Now Selling" | "Pre-Launch";
  propertyType: string;
  city: string;
  /** Overrides p.area in the hero subtitle when a property sits inside a larger named development, keeping the h1 short */
  subtitleArea?: string;
  developer: string;
  totalUnits: number;
  storeys: number;
  priceListDate: string;
  overview: [string, string];
  highlights: { title: string; body: string; icon: "train" | "pool" | "building" | "trees" | "shield" | "car" }[];
  brochureUrl: string | null;
  videoUrl: string | null;
  floorPlans: FloorPlan[];
  facilities: { name: string; image: PropertyImage }[];
  facilityDecks: { level: string; name: string; items: string[] }[];
  facilityCount: number;
  address: string;
  mapImage: StaticImageData | null;
  /** [longitude, latitude]; when set, the Location section shows a Mapbox map with a pin here */
  mapLngLat?: [number, number];
  nearby: NearbyGroup[];
  agent: Agent & { ren?: string; replyMins: number; hours: string };
  showGallery: string;
  developerAbout: string;
  developerProjects: { name: string; year: string }[];
  /** Extra photos that appear only in the "View all photos" viewer, after the facility photos */
  showUnitPhotos?: StaticImageData[];
  /** Gallery-only photos loaded from assets/<slug>/gallery/* (shown in viewer, excluded from hero rotation) */
  galleryImages?: PropertyImage[];
};

const agentProfile = (i: number) => ({
  ...agents[((i % agents.length) + agents.length) % agents.length],
  replyMins: 15,
  hours: "9am–9pm daily",
});

const nearbyTemplate = (area: string): NearbyGroup[] => [
  { category: "Public transport", places: [{ name: `Nearest MRT / LRT station`, mins: 5, km: 0.8 }, { name: "Bus hub", mins: 6, km: 1.1 }, { name: "KL Sentral", mins: 15, km: 7.5 }] },
  { category: "Highways", places: [{ name: "SMART Tunnel", mins: 8, km: 4.0 }, { name: "Federal Highway", mins: 10, km: 5.2 }, { name: "MRR2", mins: 14, km: 8.0 }] },
  { category: "Shopping", places: [{ name: `${area} shopping street`, mins: 4, km: 0.9 }, { name: "Pavilion Kuala Lumpur", mins: 12, km: 5.0 }, { name: "Suria KLCC", mins: 14, km: 6.0 }] },
  { category: "Schools", places: [{ name: "International school", mins: 10, km: 4.5 }, { name: "Private school", mins: 12, km: 5.5 }, { name: "University campus", mins: 18, km: 9.0 }] },
  { category: "Hospitals", places: [{ name: "Private hospital", mins: 9, km: 4.0 }, { name: "Medical centre", mins: 11, km: 5.0 }, { name: "Specialist clinic", mins: 6, km: 2.0 }] },
  { category: "Business districts", places: [{ name: "KLCC", mins: 14, km: 6.0 }, { name: "Bangsar South", mins: 12, km: 6.5 }, { name: "Tun Razak Exchange", mins: 15, km: 7.0 }] },
];

function defaultDetails(p: Property, index: number): PropertyDetails {
  const min = Math.min(...p.bedrooms);
  const max = Math.max(...p.bedrooms);
  const step = (p.sizeTo - p.sizeFrom) / Math.max(1, max - min);
  const priceStep = (p.priceTo - p.priceFrom) / Math.max(1, max - min);
  return {
    status: p.type === "new-launch" ? "Pre-Launch" : "Now Selling",
    propertyType: /villa/i.test(p.name) ? "Landed villa" : "Serviced residence",
    city: "Kuala Lumpur",
    developer: "Developer name to be confirmed",
    totalUnits: 320,
    storeys: /villa/i.test(p.name) ? 2 : 45,
    priceListDate: "01/11/2026",
    overview: [
      `${p.name} is a ${p.tenure.toLowerCase()} development in ${p.area}. ${p.usp}. It suits buyers who want a well-connected home in one of Kuala Lumpur's most sought-after neighbourhoods.`,
      `Units range from ${p.sizeFrom.toLocaleString("en-MY")} to ${p.sizeTo.toLocaleString("en-MY")} sq ft, with ${min} to ${max} bedrooms. Completion: ${p.completion}. Ask us for the full price list and the latest developer promotions.`,
    ],
    highlights: [
      { title: "Well connected", body: "Minutes from rail and major highways", icon: "train" },
      { title: "Resort facilities", body: "Pool, gym and residents' lounge", icon: "pool" },
      { title: `${p.tenure} title`, body: `In the heart of ${p.area}`, icon: "shield" },
      { title: "Green surroundings", body: "Landscaped gardens and nearby parks", icon: "trees" },
    ],
    brochureUrl: null,
    videoUrl: null,
    floorPlans: Array.from({ length: max - min + 1 }, (_, i) => ({
      type: `Type ${String.fromCharCode(65 + i)}`,
      bedrooms: min + i,
      bathrooms: Math.max(1, min + i - (i % 2)),
      study: i === 1,
      builtUp: Math.round(p.sizeFrom + step * i),
      priceFrom: Math.round(p.priceFrom + priceStep * i),
      priceTo: Math.round(p.priceFrom + priceStep * (i + 1)),
    })),
    facilities: p.images.slice(0, 3).map((image, i) => ({ name: ["Infinity pool", "Residents' lounge", "Landscaped deck"][i], image })),
    facilityDecks: [
      { level: "Level 8", name: "Facility deck", items: ["Infinity pool", "Kids' pool", "Gymnasium", "Yoga deck", "BBQ area", "Children's playground"] },
      { level: "Rooftop", name: "Sky deck", items: ["Sky lounge", "Sky dining", "Observation deck", "Reading room", "Function room", "Garden terrace"] },
    ],
    facilityCount: 12,
    address: `${p.area}, Kuala Lumpur`,
    mapImage: null,
    nearby: nearbyTemplate(p.area),
    agent: agentProfile(index),
    showGallery: "",
    developerAbout:
      "Developer profile to be confirmed: track record, listed status and years in operation will appear here once the client provides them.",
    developerProjects: [],
  };
}

const overrides: Record<string, (p: Property) => Partial<PropertyDetails>> = {
  "pavilion-square-luxury-residences": (p) => ({
    status: "Pre-Launch",
    propertyType: "Serviced Apartment",
    developer: "Pavilion Group",
    // Floor plans: Housus/pavilion-square/floor-plans 04–11 (Types A–D). Prices not given yet.
    floorPlans: [
      { type: "Type A", image: psqFpA, bedrooms: 0, bathrooms: 1, builtUp: 504, priceFrom: 0, priceTo: 0 },
      { type: "Type B1", image: psqFpB1, bedrooms: 1, study: true, bathrooms: 1, builtUp: 770, priceFrom: 0, priceTo: 0 },
      { type: "Type B2", image: psqFpB2, bedrooms: 1, study: true, bathrooms: 1, builtUp: 772, priceFrom: 0, priceTo: 0 },
      { type: "Type C1", image: psqFpC1, bedrooms: 2, bathrooms: 2, builtUp: 966, priceFrom: 0, priceTo: 0 },
      { type: "Type C2", image: psqFpC2, bedrooms: 2, study: true, bathrooms: 2, builtUp: 978, priceFrom: 0, priceTo: 0 },
      { type: "Type C3", image: psqFpC3, bedrooms: 2, study: true, bathrooms: 2, builtUp: 1100, priceFrom: 0, priceTo: 0 },
      { type: "Type C4", image: psqFpC4, bedrooms: 2, study: true, bathrooms: 2, builtUp: 1272, priceFrom: 0, priceTo: 0 },
      { type: "Type D", image: psqFpD, bedrooms: 3, bathrooms: 3, builtUp: 1255, priceFrom: 0, priceTo: 0 },
    ],
    totalUnits: 960,
    storeys: 67,
    overview: [
      `${p.name} brings resort living to the heart of Bukit Bintang. Rising 67 storeys with 960 serviced apartments from 504 sq ft studios to 1,272 sq ft suites, it features over 70,000 sq ft of lifestyle facilities including a 118-metre rooftop infinity pool on Level 67.`,
      "A dedicated link-bridge connects directly to Pavilion Kuala Lumpur, with Bukit Bintang MRT and Raja Chulan Monorail within walking distance. Expected completion is Q3 2029 on a 99-year leasehold title (expiring 4 October 2122).",
    ],
    highlights: [
      { title: "Link-bridge to Pavilion KL", body: "Dedicated pedestrian link-bridge to Pavilion Kuala Lumpur", icon: "train" },
      { title: "118m sky infinity pool", body: "Longest rooftop infinity pool in KLCC at Level 67", icon: "pool" },
      { title: "15,000 sq ft Sky Wellness", body: "Largest Sky Wellness floor in KLCC at Level 63A", icon: "shield" },
      { title: "Over 70,000 sq ft facilities", body: "Courtyard Garden (L12), Sky Garden (L66) & grand lobby", icon: "building" },
    ],
    facilityCount: 30,
    address: "Jalan Raja Chulan, Bukit Bintang, 50200 Kuala Lumpur",
    mapImage: psqDropOff,
    nearby: [
      { category: "Public transport", places: [{ name: "MRT Bukit Bintang", mins: 5, km: 0.4, lngLat: [101.71197532, 3.14721685] /* Mapbox search "Bukit Bintang MRT, 55100, Malaysia", 2 Dec */ }, { name: "Monorail Raja Chulan", mins: 4, km: 0.3, lngLat: [101.71045728, 3.15083947] /* Mapbox search "Raja Chulan, 50250, Malaysia", 2 Dec */ }, { name: "LRT KLCC", mins: 8, km: 1.6, lngLat: [101.71388889, 3.15916667] /* Mapbox search "KLCC LRT station, Malaysia, Malaysia", 2 Dec */ }] },
      { category: "Highways", places: [{ name: "SMART Tunnel", mins: 7, km: 3.2 }, { name: "AKLEH", mins: 6, km: 2.5 }, { name: "Federal Highway", mins: 12, km: 5.0 }] },
      { category: "Shopping", places: [{ name: "Pavilion Kuala Lumpur", mins: 3, km: 0.3, lngLat: [101.71293888, 3.14909565] /* Mapbox search "Pavilion Kuala Lumpur, Jln Bukit Bintang, Kuala Lumpur, 55100, Malaysia", 2 Dec */ }, { name: "Starhill", mins: 4, km: 0.5, lngLat: [101.71386173, 3.14788433] /* Mapbox search "The Starhill, Jln Bukit Bintang, Kuala Lumpur, 55100, Malaysia", 2 Dec */ }, { name: "Suria KLCC", mins: 8, km: 1.8, lngLat: [101.71166201, 3.15707526] /* Mapbox search "Suria KLCC, Kuala Lumpur, 50088, Malaysia", 2 Dec */ }] },
      { category: "Hospitals", places: [{ name: "Gleneagles Kuala Lumpur", mins: 8, km: 2.8, lngLat: [101.74010861, 3.16104201] /* Mapbox search "Gleneagles Kuala Lumpur, Jln Ampang, Kuala Lumpur, 55000, Malaysia", 2 Dec */ }, { name: "Prince Court Medical Centre", mins: 6, km: 1.6, lngLat: [101.72173435, 3.14885286] /* Mapbox search "Prince Court Medical Centre, Jalan Kia Peng, Kuala Lumpur, 50450, Malaysia", 2 Dec */ }, { name: "Tung Shin Hospital", mins: 7, km: 2.0, lngLat: [101.70389224, 3.14559375] /* Mapbox search "Tung Shin Hospital, Jln Pudu, Kuala Lumpur, 55100, Malaysia", 2 Dec */ }] },
      { category: "Business districts", places: [{ name: "KLCC", mins: 8, km: 1.8, lngLat: [101.71299744, 3.1533699] /* Mapbox search "Aquaria KLCC, Kuala Lumpur, Kuala Lumpur, 50450, Malaysia", 2 Dec */ }, { name: "Tun Razak Exchange", mins: 7, km: 1.5, lngLat: [101.71764629, 3.14209463] /* Mapbox search "Tun Razak Exchange, Kuala Lumpur, 55188, Malaysia", 2 Dec */ }, { name: "Jalan Ampang", mins: 9, km: 2.2 }] },
    ],
    showGallery: `${p.name} Property Gallery, Level 3, Menara Khuan Choo, 75A Jalan Raja Chulan · Open daily 10am–6pm`,
    developerAbout:
      "Pavilion Group is known for some of Kuala Lumpur's best-known lifestyle developments, combining retail, hospitality and residences in prime city locations.",
    developerProjects: [
      { name: "Pavilion Residences", year: "2007" },
      { name: "Pavilion Suites", year: "2016" },
      { name: "Pavilion Damansara Heights", year: "2023" },
    ],
  }),
};
// REAL CONTENT for Pavilion Square Corporate Suites from Pavilion Square eBrochure (Corporate Suites).
// Shared address, nearby coordinates, showGallery and developer profile come from Luxury Residences.
overrides["pavilion-square-corporate-suites"] = (p) => {
  const {
    address,
    nearby,
    showGallery,
    developerAbout,
    developerProjects,
  } = overrides["pavilion-square-luxury-residences"](p);

  return {
    status: "Pre-Launch",
    propertyType: "Strata Office",
    developer: "Pavilion Group",
    totalUnits: 106,
    storeys: 26,
    overview: [
      `${p.name} brings 106 strata office suites to the heart of Bukit Bintang's Golden Triangle. Spanning 26 levels with typical suites from 1,093 sq ft to 2,464 sq ft and a 9,770 sq ft executive penthouse on Level 25, the tower pairs a double-volume corporate lobby with a lift destination control system.`,
      "A dedicated pedestrian link-bridge connects directly to Pavilion Kuala Lumpur, with on-site retail on Levels 1 and 2 and two basement car park levels. Strata offices of 1,400 sq ft and above include toilet and pantry provisions.",
    ],
    highlights: [
      { title: "Link-bridge to Pavilion KL", body: "Dedicated pedestrian link-bridge directly to Pavilion Kuala Lumpur", icon: "train" },
      { title: "Double-volume grand lobby", body: "Concierge lobby and covered drop-off crafted for corporate arrival", icon: "building" },
      { title: "Lift destination control", body: "Destination control system for fast, secure floor access", icon: "shield" },
      { title: "Toilet & pantry provisions", body: "Provided in strata offices of 1,400 sq ft and above, with on-site retail on L1–2", icon: "car" },
    ],
    floorPlans: [
      { type: "Office 1", image: psqCsFp1, bedrooms: 0, bathrooms: 0, layoutLabel: "Strata office · WC & pantry", level: "Level 3A–23A", builtUp: 2464, priceFrom: 0, priceTo: 0 },
      { type: "Office 2", image: psqCsFp2, bedrooms: 0, bathrooms: 0, layoutLabel: "Strata office", level: "Level 3A–23A", builtUp: 1112, priceFrom: 0, priceTo: 0 },
      { type: "Office 3", image: psqCsFp3, bedrooms: 0, bathrooms: 0, layoutLabel: "Strata office · WC & pantry", level: "Level 3A–23A", builtUp: 1481, priceFrom: 0, priceTo: 0 },
      { type: "Office 3A", image: psqCsFp3a, bedrooms: 0, bathrooms: 0, layoutLabel: "Strata office", level: "Level 3A–23A", builtUp: 1093, priceFrom: 0, priceTo: 0 },
      { type: "Office 5", image: psqCsFp5, bedrooms: 0, bathrooms: 0, layoutLabel: "Strata office · WC & pantry", level: "Level 12–23A", builtUp: 1795, priceFrom: 0, priceTo: 0 },
      { type: "Office 5A", image: psqCsFp5a, bedrooms: 0, bathrooms: 0, layoutLabel: "Strata office · WC & pantry", level: "Level 3A–9 & 11", builtUp: 1668, priceFrom: 0, priceTo: 0 },
      { type: "Office 5B", image: psqCsFp5b, bedrooms: 0, bathrooms: 0, layoutLabel: "Strata office · WC & pantry", level: "Level 10", builtUp: 1426, priceFrom: 0, priceTo: 0 },
      { type: "Penthouse", image: psqCsFpPenthouse, bedrooms: 0, bathrooms: 0, layoutLabel: "Executive penthouse", level: "Level 25", builtUp: 9770, priceFrom: 0, priceTo: 0 },
    ],
    facilityDecks: [
      {
        level: "Level 1–2",
        name: "Arrival & retail",
        items: [
          "Double-volume concierge lobby",
          "Covered corporate drop-off",
          "Lift destination control system",
          "On-site retail podium",
          "Link-bridge to Pavilion KL (Level 2)",
        ],
      },
      {
        level: "Basement",
        name: "Parking & services",
        items: ["Basement Car Park B1 & B2", "Dedicated M&E floors (Level 3 & 26)"],
      },
    ],
    facilityCount: 7,
    address,
    mapImage: psqCsDropOff,
    nearby,
    showGallery,
    developerAbout,
    developerProjects,
  };
};

// REAL CONTENT for Aetas Taman Desa, from Melvin's Drive folder "Aetas Taman Desa" (shared 15 Nov 2026).
// DECK = ATD HOUSUS Internal Deck 2, KIT = AETAS Taman Desa Sales Kit V3 20261020, FAQ = Aetas Taman Desa FAQ V1.
// Where the files disagree, the deck's figure is used (Aariz, 17 Nov). Prices may be public (Aariz, 17 Nov).
// Still placeholder: show gallery, photos (the four photos are skyline views, not facilities).
overrides["taman-desa-new-residence"] = () => ({
  agent: agentProfile(agents.findIndex((a) => a.name === "Christine Cheng")), // Aariz, 30 Nov
  status: "Pre-Launch", // DECK p9: target launch 4Q 2026
  propertyType: "Luxury condominium", // FAQ Q9
  developer: "Avaland", // FAQ Q1: The Place Properties Sdn Bhd, a subsidiary of Avaland Berhad
  totalUnits: 217, // DECK p9
  storeys: 31, // FAQ Q15
  priceListDate: "15/11/2026", // date Melvin shared DECK; the deck itself carries no price-list date
  overview: [
    "On the highest ground in Taman Desa, this residence rises in two towers with just four homes to a floor, each opening onto its own private lift lobby. Living halls that matches the full frontage of a standard terrace house.",
    "Layouts run from 3+1 to 5+1 bedrooms and are designed for pets and wheelchairs. Freehold, ten minutes from Mid Valley.",
  ], // C-W-78: Housus's own text, Landing Page Feedback 3 Dec (word for word)
  highlights: [
    { title: "Highest point of Taman Desa", body: "An elevated setting with two entrances, on Jalan Morib and Jalan Teluk Gadong", icon: "trees" }, // DECK p3
    { title: "Private lift lobby for every unit", body: "Four homes per floor across two towers", icon: "building" }, // DECK p9
    { title: "Freehold, low density", body: "217 homes on 3.93 acres, about 55 per acre", icon: "shield" }, // DECK p9–10
    { title: "EV-ready parking", body: "3 to 4 car parks per unit and a personal EV charger point for every unit", icon: "car" }, // DECK p9, p28
  ],
  floorPlans: [ // KIT p34 + FAQ Q58 (layout, size); DECK p60–62 (price)
    { type: "Type A1", image: tdFpA1, bedrooms: 5, plusOne: true, bathrooms: 6, builtUp: 3843, priceFrom: 3_650_000, priceTo: 3_900_000 },
    { type: "Type A2", image: tdFpA2, bedrooms: 5, plusOne: true, bathrooms: 6, builtUp: 3843, priceFrom: 3_650_000, priceTo: 3_900_000 },
    { type: "Type B1", image: tdFpB1, bedrooms: 4, plusOne: true, bathrooms: 6, builtUp: 3380, priceFrom: 2_920_000, priceTo: 3_100_000 },
    { type: "Type B2", image: tdFpB2, bedrooms: 4, plusOne: true, bathrooms: 6, builtUp: 3380, priceFrom: 2_920_000, priceTo: 3_100_000 },
    { type: "Type C1", image: tdFpC1, bedrooms: 3, plusOne: true, bathrooms: 5, builtUp: 2896, priceFrom: 2_520_000, priceTo: 2_700_000 },
    { type: "Type C2", image: tdFpC2, bedrooms: 3, plusOne: true, bathrooms: 5, builtUp: 2896, priceFrom: 2_520_000, priceTo: 2_700_000 },
    { type: "Type D1", image: tdFpD1, bedrooms: 3, plusOne: true, bathrooms: 4, builtUp: 2400, priceFrom: 2_150_000, priceTo: 2_300_000 },
    { type: "Type D2", image: tdFpD2, bedrooms: 3, plusOne: true, bathrooms: 4, builtUp: 2400, priceFrom: 2_150_000, priceTo: 2_300_000 },
    // Sales kit slide 62: C1 + D1 combined, 6+2 bed / 7+2 bath, 5,296 sf. Price = Type C + Type D ranges added together (no combined price in the deck).
    { type: "Type C1+D1", image: tdFpC1D1, bedrooms: 8, bathrooms: 9, builtUp: 5296, priceFrom: 4_670_000, priceTo: 5_000_000 },
  ],
  facilityDecks: [ // KIT p97
    { level: "Level 3A", name: "Main facilities podium", items: ["Heated saltwater pool", "Whirlpool", "Pool deck", "Pool pavilion", "Therapeutic water garden", "Sauna & changing room", "Wellness pavilion", "Open lawn"] },
    { level: "Levels LG1–L3", name: "Around the towers", items: ["Gymnasium with Pilates studio (L3)", "Play area (L3)", "Gazebo (L3)", "Children's water play (L3)", "Lounge pavilion & function hall (L2)", "Reading room (L1)", "Terraced gardens (L1)", "Mini hiking trail (LG1)", "Indoor multi-sport court for badminton & pickleball (LG6)", "Pet park (LG6)"] },
  ],
  facilityCount: 18, // KIT p97, items 1–18 (arrival services not counted)
  address: "Jalan Morib, Taman Desa, 58100 Kuala Lumpur", // FAQ Q20; full address not yet approved by DBKL
  mapLngLat: [101.67991652, 3.10399755], // Mapbox search result "Aetas Taman Desa, Jalan Morib", 17 Nov
  nearby: [ // DECK p2, KIT p24. Coordinates: Mapbox search, 17 Nov.
    { category: "Shopping", places: [{ name: "Mid Valley / KL Eco City", mins: 10, km: "3–4", lngLat: [101.67764744, 3.11751427] }] },
    { category: "Business districts", places: [{ name: "Bangsar South", mins: "10–15", km: "3–5", lngLat: [101.66627213, 3.1106062] }, { name: "KL Sentral", mins: 15, km: 4.5, lngLat: [101.68624178, 3.13419452] }, { name: "KL city centre", mins: "20–25", km: "10–15", lngLat: [101.7083865, 3.149234] }, { name: "KLCC", mins: 22, lngLat: [101.71499722, 3.15564722] }] },
    { category: "Neighbourhoods", places: [{ name: "Bangsar", mins: "10–15", km: "3–5", lngLat: [101.67897304, 3.12745244] }, { name: "Petaling Jaya", mins: "10–15", km: "6–12", lngLat: [101.64656, 3.099973] }, { name: "Mont Kiara", mins: 20, km: "12–13", lngLat: [101.6460547, 3.18479438] }] },
    // Airport removed 17 Nov until Housus confirms they want it: { category: "Airport", places: [{ name: "KL International Airport", mins: 45, lngLat: [101.70155139, 2.7417188] }] },
  ],
  developerAbout: // DECK p5, KIT p4–5
    "Avaland Berhad (formerly MCT, founded 1999) has been listed on Bursa Malaysia since 2015 and is a subsidiary of Ayala Land, the largest property developer in the Philippines. It has completed 16 projects and handed over more than 9,000 homes.",
  developerProjects: [],
});

// REAL CONTENT for The Ashbourne, from "Ashbourne Sales Kit_Sales Kit (20261030).pdf" (KIT). Page numbers are PDF pages.
// Photos are cropped from the kit into src/assets/the-ashbourne/. Still placeholder: completion date, map pin.
overrides["the-ashbourne"] = () => ({
  agent: agentProfile(agents.findIndex((a) => a.name === "Jonathan Cheng")), // Melvin, 4 Dec: "Put Jon" (C-W-93)
  status: "Now Selling", // NOT IN KIT: assumed from the kit's selling-price table (p52) and the open Paramount Property Gallery (p58). Confirm with Housus.
  propertyType: "Serviced apartment", // KIT p21
  developer: "Paramount Property", // KIT p58: Meridian Kuasa Sdn Bhd
  totalUnits: 458, // KIT p21: Tower A 198, Tower B 260
  storeys: 41, // KIT p21: residences on levels 8–41
  priceListDate: "30/10/2026", // date on the sales kit file name
  overview: [
    "The Ashbourne is a freehold development in Taman U-Thant, a quiet enclave of tree-lined streets, embassies and diplomatic residences, with KLCC and Tun Razak Exchange (TRX) a short drive away. It has 458 homes in two towers on 3.76 acres, and every home has its own private lift lobby, with two private lifts serving every two homes.",
    "Homes range from 1,491 to 2,661 sq ft, with 3 to 4 bedrooms and 2 to 6 car parks. Selected walls between neighbouring units can be opened up to make one larger home for families living across generations. Ampang Park LRT station is 0.6 km away, and the development is GreenRE-certified.",
  ], // KIT p4, p6, p8, p21, p39, p50
  highlights: [
    { title: "600 m to Ampang Park LRT", body: "MRT Ampang Park 0.7 km, AKLEH 1.1 km", icon: "train" }, // KIT p8
    { title: "Heated 50m saltwater pool", body: "One of 51 facilities across the ground floor and levels 6 to 8", icon: "pool" }, // KIT p21, p29
    { title: "Private lift lobby for every home", body: "Two private lifts serve every two homes", icon: "building" }, // KIT p21, p26
    { title: "Freehold in U-Thant", body: "3.76 acres among embassies and diplomatic residences", icon: "shield" }, // KIT p10, p21
  ],
  floorPlans: [ // KIT p42–49 (layout, size, rooms); p52 (price)
    { type: "Type A", image: ashFpA, bedrooms: 3, bathrooms: 2, builtUp: 1491, priceFrom: 2_081_000, priceTo: 2_173_000 },
    { type: "Type A1", image: ashFpA1, bedrooms: 3, bathrooms: 2, builtUp: 1538, priceFrom: 2_146_000, priceTo: 2_239_000 },
    { type: "Type A2", image: ashFpA2, bedrooms: 3, bathrooms: 2, builtUp: 1652, priceFrom: 2_304_000, priceTo: 2_432_000 },
    { type: "Type A3", image: ashFpA3, bedrooms: 3, bathrooms: 2, builtUp: 1607, priceFrom: 2_194_000, priceTo: 2_370_000 },
    { type: "Type B", image: ashFpB, bedrooms: 3, study: true, bathrooms: 3, builtUp: 1747, priceFrom: 2_546_000, priceTo: 2_746_000 },
    { type: "Type C", image: ashFpC, bedrooms: 3, plusOne: true, bathrooms: 5, builtUp: 2273, priceFrom: 3_297_000, priceTo: 3_508_000 },
    { type: "Type C1", image: ashFpC1, bedrooms: 3, plusOne: true, bathrooms: 5, builtUp: 2273, priceFrom: 3_411_000, priceTo: 3_647_000 },
    { type: "Type D", image: ashFpD, bedrooms: 4, plusOne: true, bathrooms: 5, builtUp: 2661, priceFrom: 3_979_000, priceTo: 4_274_000 },
  ],
  facilityDecks: [
    { level: "Ground floor", name: "Arrival lobby & services", items: ["Grand arrival", "Guard house pavilion", "Concierge", "Private lobby", "VIP guest entrance", "Parcel area", "Mailbox area", "Management office", "Waiting lounge", "Nursery", "Business lounge", "Prayer room", "Laundrette", "Convenience store", "Car wash bay", "EV charging bays (14)", "Kids' playscape", "Driver's area", "Welcome garden", "Bicycle parking"] }, // KIT p23, p27
    { level: "Levels 6–8", name: "Podium facilities & sky garden", items: ["Health & wellness centre (sauna & cold plunge)", "Zen garden", "Tea pavilion", "Reading room", "Outdoor deck", "Club lounges with private pool & jacuzzi", "Entertainment room (golf simulator)", "Function lawn", "BBQ area", "Seating lounges", "Heated saltwater 50m pool", "Kids' pool", "Family cabana", "Multipurpose hall (badminton & pickleball)", "Half basketball court", "Kids' playground", "Pet park", "Pet grooming room", "Studio (L7)", "Gymnasium (L7)", "Yoga deck (L7)", "Yoga lawn (L8)", "Party lawn & party deck (L8)", "Tennis court (L8)", "Social pods (L8)"] }, // KIT p29, p35, p37
  ],
  facilityCount: 51, // KIT p21 (p39 says 50)
  address: "Lot 20009, Jalan Ampang, Taman U-Thant, 50450 Kuala Lumpur", // KIT p21
  nearby: [ // KIT p8–14. The kit gives driving distance only, no travel times.
    { category: "Public transport", places: [{ name: "LRT Ampang Park", km: 0.6, lngLat: [101.71861111, 3.15972222] /* Mapbox search "Ampang Park LRT station, Malaysia, Malaysia", 2 Dec */ }, { name: "MRT Ampang Park", km: 0.7, lngLat: [101.71910986, 3.15985057] /* Mapbox search "Ampang Park, Kuala Lumpur, 50450, Malaysia", 2 Dec */ }, { name: "MRT Persiaran KLCC", km: 0.9, lngLat: [101.71834655, 3.15726243] /* Mapbox search "Persiaran KLCC MRT, Kuala Lumpur, 50450, Malaysia", 2 Dec */ }, { name: "LRT KLCC", km: 1.1, lngLat: [101.71388889, 3.15916667] /* Mapbox search "KLCC LRT station, Malaysia, Malaysia", 2 Dec */ }, { name: "Monorail Bukit Bintang", km: 3.0, lngLat: [101.711111, 3.145833] /* Mapbox search "Bukit Bintang monorail station, Kuala Lumpur, Malaysia", 2 Dec */ }] },
    { category: "Highways", places: [{ name: "AKLEH", km: 1.1 }, { name: "MRR2", km: 3.0 }, { name: "SPE", km: 3.0 }, { name: "MEX", km: 3.5 }, { name: "DUKE", km: 4.5 }] },
    { category: "Shopping", places: [{ name: "Ben's Independent Grocer, The LINC KL", km: 0.5 }, { name: "Ombak KLCC", km: 0.9, lngLat: [101.71770291, 3.15713374] /* Mapbox search "Ombak KLCC, Kuala Lumpur, 50450, Malaysia", 2 Dec */ }, { name: "Shoppes at Four Seasons Place", km: 1.3, lngLat: [101.71382226, 3.15838561] /* Mapbox search "Shoppes at Four Seasons Place, Jln Ampang, Kuala Lumpur, 50450, Malaysia", 2 Dec */ }, { name: "Suria KLCC", km: 1.4, lngLat: [101.71166201, 3.15707526] /* Mapbox search "Suria KLCC, Kuala Lumpur, 50088, Malaysia", 2 Dec */ }, { name: "Pavilion Kuala Lumpur", km: 3.8, lngLat: [101.71293888, 3.14909565] /* Mapbox search "Pavilion Kuala Lumpur, Jln Bukit Bintang, Kuala Lumpur, 55100, Malaysia", 2 Dec */ }, { name: "TRX Exchange Mall", km: 3.8, lngLat: [101.71694725, 3.14248771] /* Mapbox search "The Exchange TRX, Kuala Lumpur, 55188, Malaysia", 2 Dec */ }] },
    { category: "Schools", places: [{ name: "University Tun Abdul Razak", km: 0.6, lngLat: [101.71917178, 3.16144064] /* Mapbox search "Universiti Tun Abdul Razak, Kuala Lumpur, 50450, Malaysia", 2 Dec */ }, { name: "Sayfol International School", km: 1.2, lngLat: [101.73038763, 3.15975566] /* Mapbox search "Sayfol International School, Jln Ampang, Kuala Lumpur, 55000, Malaysia", 2 Dec */ }, { name: "Primrose Hill International School", km: 1.3 }, { name: "EtonHouse International School", km: 1.8, lngLat: [101.72144537, 3.15298508] /* Mapbox search "EtonHouse International School Malaysia, Kuala Lumpur, 50450, Malaysia", 2 Dec */ }, { name: "The International School of Kuala Lumpur", km: 2.4, lngLat: [101.73916428, 3.15435556] /* Mapbox search "The International School of Kuala Lumpur, Kuala Lumpur, 55000, Malaysia", 2 Dec */ }] },
    { category: "Hospitals", places: [{ name: "ALTY Orthopaedic Hospital", km: 0.1, lngLat: [101.72761701, 3.16022114] /* Mapbox search "alty hospital kuala lumpur, Kuala Lumpur, 55000, Malaysia", 2 Dec */ }, { name: "Gleneagles Hospital Kuala Lumpur", km: 1.9, lngLat: [101.73934391, 3.16132097] /* Mapbox search "Gleneagles Hospital, 286 & 288 Block A, Kuala Lumpur, 55000, Malaysia", 2 Dec */ }, { name: "Prince Court Medical Centre", km: 2.2, lngLat: [101.72173435, 3.14885286] /* Mapbox search "Prince Court Medical Centre, Jalan Kia Peng, Kuala Lumpur, 50450, Malaysia", 2 Dec */ }, { name: "National Heart Institute", km: 2.3, lngLat: [101.70899342, 3.17008412] /* Mapbox search "National Heart Institute, Jln Tun Razak, Kuala Lumpur, 50586, Malaysia", 2 Dec */ }] },
    { category: "Business districts", places: [{ name: "Menara Binjai", km: 0.7, lngLat: [101.71851186, 3.15936889] /* Mapbox search "ELITAS CLINIC MENARA BINJAI, Kuala Lumpur, 50450, Malaysia", 2 Dec */ }, { name: "Petronas Twin Towers", km: 1.7, lngLat: [101.71176147, 3.15797043] /* Mapbox search "Petronas Twin Towers, Kuala Lumpur, Kuala Lumpur, 50088, Malaysia", 2 Dec */ }, { name: "Menara Merdeka Maybank", km: 4.6, lngLat: [101.70075807, 3.14173625] /* Mapbox search "Maybank Private & Premier Centre Menara Merdeka Maybank, Kuala Lumpur, 50150, Malaysia", 2 Dec */ }, { name: "Tun Razak Exchange (TRX)", km: 4.6, lngLat: [101.71764629, 3.14209463] /* Mapbox search "Tun Razak Exchange, Kuala Lumpur, 55188, Malaysia", 2 Dec */ }] },
    { category: "Embassies", places: [{ name: "Royal Thai Embassy", km: 0.4, lngLat: [101.72602219, 3.16059014] /* Mapbox search "Royal Thai Embassy, Jln Ampang, Kuala Lumpur, 55000, Malaysia", 2 Dec */ }, { name: "Embassy of the People's Republic of China", km: 0.6, lngLat: [101.72779592, 3.1596662] /* Mapbox search "Embassy of the People's Republic of China, Jln Ampang, Kuala Lumpur, 55000, Malaysia", 2 Dec */ }, { name: "British High Commission", km: 0.7, lngLat: [101.71853054, 3.15949068] /* Mapbox search "British High Commission, Kuala Lumpur, 50450, Malaysia", 2 Dec */ }, { name: "Embassy of the United States of America", km: 1.4, lngLat: [101.72256742, 3.15495123] /* Mapbox search "Embassy of the United States of America, Jln Tun Razak, Kuala Lumpur, 55000, Malaysia", 2 Dec */ }] },
    { category: "Parks & clubs", places: [{ name: "KLCC Park", km: 1.4, lngLat: [101.71499722, 3.15564722] /* Mapbox search "KLCC Park, Malaysia, Malaysia", 2 Dec */ }, { name: "Kuala Lumpur Polo Club", km: 2.3, lngLat: [101.73855623, 3.1543575] /* Mapbox search "Kuala Lumpur Polo Club, Lorong Kelab Polo Di Raja, Kuala Lumpur, 55000, Malaysia", 2 Dec */ }, { name: "The Royal Selangor Golf Club", km: 2.3, lngLat: [101.72598558, 3.14528969] /* Mapbox search "The Royal Selangor Golf Club, Kuala Lumpur, 55000, Malaysia", 2 Dec */ }] },
  ],
  showGallery: "", // KIT p58
  developerAbout: // KIT p54, p58
    "Paramount Property, a subsidiary of Paramount Corporation Berhad, has more than four decades in property development, starting in Sungai Petani, Kedah. It now builds across the Klang Valley, Kedah and Penang, from townships and residences to industrial parks and university campuses. Its Kuala Lumpur residences include The Ashwood and The Atrium in U-Thant. It was named a Hubexo Asia Top 10 Developer in 2011, 2020, 2021 and every year from 2023 to 2026.",
  developerProjects: [], // KIT p57 lists projects without completion years
});

// REAL CONTENT for Imperial Residences, from Melvin's Drive folder "D2 Imperial Residences RA" (pulled 30 Nov 2026).
// OCT = (Oct 2025) PDH RA Floor Plan, APR = (April 2026) RA Floor Plan, EB = Typical e-Brochure,
// OV = (March 2026) PDH Overview, PAY = RA Payment Schedule. Page numbers are PDF pages.
// Still placeholder: agent, show gallery, completion date, prices for every type except H1a.
overrides["imperial-residences"] = () => ({
  agent: agentProfile(agents.findIndex((a) => a.name === "Melvin Teh")),
  status: "Now Selling", // OV p5: "Launching now"; PAY has a live unit price
  propertyType: "Luxury residence", // OV p3: "Luxury Residences"
  subtitleArea: "Pavilion Damansara Heights",
  developer: "Pavilion Group", // OV p3: Jendela Mayang Sdn Bhd; OV p12: JV of Pavilion Group and CPP Investments
  totalUnits: 154, // APR p3, OV p3
  storeys: 50, // OV p3
  priceListDate: "11/10/2026", // Imperial Residence Price Chart as at 11_10_2026
  overview: [
    "Imperial Residences is the most exclusive residential tower in Pavilion Damansara Heights, with 154 homes across 50 storeys in a North Wing and a South Wing. It sits directly above the Pavilion Damansara Heights MRT station and Pavilion Lifestyle Mall, which has over 1 million sq ft of shopping and dining. Every home has its own private lift lobby, a lanai with an open outdoor view, and Pavilion's concierge service.",
    "Homes range from 3,369 to 4,090 sq ft on levels 8 to 45, facing Damansara Heights, the KL city skyline, or Bangsar, and every bedroom has its own bathroom. Levels 46 to 48 hold the 7,438 sq ft Imperial Penthouses with five ensuite bedrooms. Residents have two facility floors: The Courtyard on Level 6 and The Clouds on Level 50, with a heated lap pool.",
  ], // EB p4, APR p3, APR p7–15, OCT p4
  highlights: [
    { title: "Connected to the MRT", body: "Pavilion Damansara Heights station: 2 stops to KL Sentral, 5 to the city centre", icon: "train" }, // EB p4, OV p5
    { title: "Private lift lobby for every home", body: "Only 154 homes, each with a lanai", icon: "building" }, // APR p3
    { title: "Two facility floors", body: "The Courtyard on Level 6 and The Clouds on Level 50", icon: "pool" }, // PDF p2, p15–16
    { title: "Above Pavilion Lifestyle Mall", body: "Over 1 million sq ft of shopping and dining downstairs", icon: "shield" }, // EB p4
  ],
  floorPlans: [ // EB p12, p14 (H types); APR p14 (IR1). Bathrooms = ensuites as listed in OCT p4. Prices: Imperial Residence Price Chart (11/10/2026).
    { type: "Type H1", image: irFpH1, bedrooms: 4, bathrooms: 4, builtUp: 3369, priceFrom: 5_470_000, priceTo: 7_750_000 },
    // H1a: "3 Ensuites + Studio + Lanai"; the studio has its own bath (EB p12).
    { type: "Type H1a", image: irFpH1a, bedrooms: 3, study: true, bathrooms: 4, builtUp: 3369, priceFrom: 5_170_000, priceTo: 7_150_000 },
    { type: "Type H2", image: irFpH2, bedrooms: 4, bathrooms: 4, builtUp: 4090, priceFrom: 6_935_000, priceTo: 7_535_000 },
    { type: "Type H2a", image: irFpH2a, bedrooms: 4, bathrooms: 4, builtUp: 4090, priceFrom: 6_635_000, priceTo: 8_815_000 },
    { type: "Type IR1 Penthouse", image: irFpIr1, bedrooms: 5, bathrooms: 5, builtUp: 7438, priceFrom: 0, priceTo: 0 },
  ],
  facilityDecks: [ // PDF p15–16 legends (washrooms left out).
    { level: "Level 6", name: "The Courtyard", items: ["Leisure pool", "Children's pool", "Jacuzzi", "Sunken lounge", "Lounger deck", "Herb garden", "Children's play area", "Wet play area", "Garden fitness area", "Game/recreation room", "Conference room", "Sitting lounge", "Pre-function room", "Function room with gourmet kitchen", "Social Sphere", "Club Lounge", "Terrace BBQ"] },
    { level: "Level 50", name: "The Clouds", items: ["Heated lap pool", "Submerged lounger", "Layback jacuzzi", "Aqua gym", "Sky terrace", "Sky lounge", "Gymnasium", "Dance & yoga studio", "Therapy room", "Sauna room", "Steam room", "SPA & changing room"] },
  ],
  facilityCount: 29, // the items listed above
  address: "Pavilion Damansara Heights, Jalan Damanlela, Damansara Heights, 50490 Kuala Lumpur", // EB p4 map (Jalan Damanlela); postcode from Mapbox
  mapLngLat: [101.66324671, 3.14634522], // Mapbox search "Pavilion Damansara Heights", 30 Nov
  nearby: [ // EB p4 and OV p2 name these places but give no distances or times. Coordinates: Mapbox search, 30 Nov.
    { category: "Public transport", places: [{ name: "Pavilion Damansara Heights MRT (connected)", lngLat: [101.66324671, 3.14634522] /* Mapbox search "Pavilion Damansara Heights, Level 4, Kuala Lumpur, 50490, Malaysia", 2 Dec */ }, { name: "Semantan MRT", lngLat: [101.66548611, 3.151125] /* Mapbox search "Semantan MRT station, Kuala Lumpur, Malaysia", 2 Dec */ }, { name: "KL Sentral (2 MRT stops)", lngLat: [101.68624178, 3.13419452] }] },
    { category: "Shopping", places: [{ name: "Pavilion Lifestyle Mall (in the development)", lngLat: [101.66328738, 3.14796701] /* Mapbox search "Bhumi Lifestyle Pavilion Damansara Heights, Kuala Lumpur, 50490, Malaysia", 2 Dec */ }] },
    { category: "Schools", places: [{ name: "Mont' Kiara International School", lngLat: [101.6525986, 3.171141] }, { name: "Garden International School", lngLat: [101.64775541, 3.16705664] }, { name: "Cempaka International School", lngLat: [101.65677979, 3.15182464] }] },
    { category: "Hospitals", places: [{ name: "Pantai Hospital Kuala Lumpur", lngLat: [101.66647403, 3.12001992] }] },
    { category: "Parks & clubs", places: [{ name: "Kuala Lumpur Golf & Country Club", lngLat: [101.64072275, 3.13978648] }, { name: "Bukit Kiara Equestrian & Country Resort", lngLat: [101.64277498, 3.14358517] }, { name: "Bukit Kiara Recreational Park", lngLat: [101.64595938, 3.14056921] /* Mapbox search "Skatepark Bukit Kiara, Kuala Lumpur, 60000, Malaysia", 2 Dec */ }, { name: "Royal Selangor Golf Club", lngLat: [101.72598558, 3.14528969] /* Mapbox search "The Royal Selangor Golf Club, Kuala Lumpur, 55000, Malaysia", 2 Dec */ }] },
    { category: "Neighbourhoods", places: [{ name: "Bangsar", lngLat: [101.67092987, 3.12964866] /* Mapbox search "Bangsar Village, Jalan Telawi 1, Kuala Lumpur, 59100, Malaysia", 2 Dec */ }, { name: "Bukit Tunku", lngLat: [101.67735333, 3.16290166] /* Mapbox search "Bukit Tunku Photo View, Kuala Lumpur, 50480, Malaysia", 2 Dec */ }, { name: "Mont Kiara", lngLat: [101.65966786, 3.17859582] /* Mapbox search "Mont Kiara, 51200, Malaysia", 2 Dec */ }] },
  ],
  developerAbout: // OV p11–12
    "Pavilion Group is the developer behind Pavilion Kuala Lumpur, which holds 64 local and international awards. Pavilion Damansara Heights is a joint venture between Pavilion Group and CPP Investments, which manages the Canada Pension Plan fund for 20 million Canadians. The development's Phase 1 corporate towers are completed and handed over, and its Phase 1 mall opened in October 2023.",
  developerProjects: [{ name: "Pavilion Damansara Heights Corporate Towers 1–9", year: "Completed" }], // OV p3: completed and handed over (no year given)
  showUnitPhotos: [ // 20 photos from Drive "D2 Imperial Residences RA / Show unit / Photos", grouped by room.
    irSu131807, irSu131852, irSu131754, irSu131826, irSu131835, irSu134620, irSu134655, irSu130933, irSu134722, irSu130049, irSu130151, irSu130207, irSu131424, irSu131503, irSu130036, irSu131443, irSu131110, irSu131252, irSu134735, irSu132101,
  ],
});

// REAL DATA from PDH (RC) Royal Suites.pdf (5 January 2022). Text only; images pending.
overrides["royal-suites"] = () => ({
  agent: agentProfile(agents.findIndex((a) => a.name === "Jonathan Cheng")),
  status: "Pre-Launch",
  propertyType: "Luxury residence",
  subtitleArea: "Pavilion Damansara Heights",
  developer: "Pavilion Group",
  totalUnits: 490,
  storeys: 51,
  priceListDate: "18/11/2026", // RC Price list 18.11.2026.pdf
  overview: [
    "Royal Suites (Tower RC) is a 51-storey residential tower in Pavilion Damansara Heights offering 490 units — a mix of suites, compact 1- and 2-bedroom layouts, and dual-key residences designed for both own-stay and investment. It is the closest residential tower to the Pavilion Damansara Heights MRT Station and features a grand residents' lobby, dedicated drop-off, and on-demand concierge services.",
    "Units range from 452 sq ft suites to 1,679 sq ft dual-key homes across the Low Zone (Levels 8–29) and High Zone (Levels 30–49), with panoramic views overlooking KL City, Bukit Kiara, and Bangsar. Residents enjoy two dedicated facilities floors — The Palms on Level 6 and The Skies on Level 51 — and every residence comes equipped with branded appliances and fittings.",
  ],
  highlights: [
    { title: "Closest tower to MRT", body: "Direct access to Pavilion Damansara Heights MRT Station", icon: "train" },
    { title: "51-storey panoramic views", body: "Overlooking KL City, Bukit Kiara and Bangsar", icon: "building" },
    { title: "Two exclusive facility floors", body: "The Palms on Level 6 and The Skies on Level 51", icon: "pool" },
    { title: "On-demand concierge", body: "Grand residents' lobby, dedicated drop-off & dual-key options", icon: "shield" },
  ],
  floorPlans: [
    { type: "Type S1", image: rsFpS1, bedrooms: 0, bathrooms: 1, builtUp: 452, priceFrom: 700_000, priceTo: 1_065_000, layoutLabel: "Suite · 1 bath" },
    { type: "Type S2", image: rsFpS2, bedrooms: 1, bathrooms: 1, builtUp: 538, priceFrom: 771_000, priceTo: 1_295_000, layoutLabel: "Suite (1 bed) · 1 bath" },
    { type: "Type J1", image: rsFpJ1, bedrooms: 1, study: true, bathrooms: 1, builtUp: 635, priceFrom: 1_077_000, priceTo: 1_527_000 },
    { type: "Type J3", image: rsFpJ3, bedrooms: 2, bathrooms: 2, builtUp: 743, priceFrom: 1_410_000, priceTo: 1_830_000 },
    { type: "Type J2", image: rsFpJ2, bedrooms: 1, study: true, bathrooms: 2, builtUp: 753, priceFrom: 1_280_000, priceTo: 1_745_000 },
    { type: "Type J4", image: rsFpJ4, bedrooms: 1, study: true, bathrooms: 2, builtUp: 850, priceFrom: 1_381_000, priceTo: 1_936_000 },
    { type: "Type M1", image: rsFpM1, bedrooms: 2, study: true, bathrooms: 2, builtUp: 1119, priceFrom: 1_873_000, priceTo: 2_573_000 },
    { type: "Type DK1", image: rsFpDk1, bedrooms: 3, bathrooms: 3, builtUp: 1302, priceFrom: 2_431_000, priceTo: 2_891_000, layoutLabel: "2 bed + 1 studio (Dual Key) · 3 bath" },
    { type: "Type M2", image: rsFpM2, bedrooms: 3, study: true, bathrooms: 2, builtUp: 1550, priceFrom: 2_596_000, priceTo: 3_756_000 },
    { type: "Type DK2", image: rsFpDk2, bedrooms: 3, study: true, bathrooms: 3, builtUp: 1679, priceFrom: 3_412_000, priceTo: 4_062_000, layoutLabel: "2 bed + 1 study + 1 studio (Dual Key) · 3 bath" },
  ],
  facilityDecks: [
    {
      level: "Level 6",
      name: "The Palms",
      items: [
        "Lap pool",
        "Children's pool",
        "Submerged lounger",
        "Children's play area",
        "Outdoor lounge",
        "Terrace BBQ",
        "Lounger deck",
        "Pre-function room",
        "Function room with gourmet kitchen",
        "Social Sphere",
        "Game / recreation room",
      ],
    },
    {
      level: "Level 51",
      name: "The Skies",
      items: [
        "Heated lap pool",
        "Submerged lounger",
        "Layback jacuzzi",
        "Aqua gym",
        "Sky terrace",
        "Outdoor lounge",
        "Sky lounge",
        "Gymnasium",
        "Dance / yoga studio",
        "Therapy room",
        "Sauna room",
        "Steam room",
        "SPA & changing room",
      ],
    },
  ],
  facilityCount: 24,
  address: "Pavilion Damansara Heights, Jalan Damanlela, Damansara Heights, 50490 Kuala Lumpur",
  mapLngLat: [101.66324671, 3.14634522],
  nearby: [
    { category: "Public transport", places: [{ name: "Pavilion Damansara Heights MRT (connected)", lngLat: [101.66324671, 3.14634522] }, { name: "Semantan MRT", lngLat: [101.66548611, 3.151125] }, { name: "KL Sentral (2 MRT stops)", lngLat: [101.68624178, 3.13419452] }] },
    { category: "Shopping", places: [{ name: "Pavilion Lifestyle Mall (in the development)", lngLat: [101.66328738, 3.14796701] }] },
    { category: "Schools", places: [{ name: "Mont' Kiara International School", lngLat: [101.6525986, 3.171141] }, { name: "Garden International School", lngLat: [101.64775541, 3.16705664] }, { name: "Cempaka International School", lngLat: [101.65677979, 3.15182464] }] },
    { category: "Hospitals", places: [{ name: "Pantai Hospital Kuala Lumpur", lngLat: [101.66647403, 3.12001992] }] },
    { category: "Parks & clubs", places: [{ name: "Kuala Lumpur Golf & Country Club", lngLat: [101.64072275, 3.13978648] }, { name: "Bukit Kiara Equestrian & Country Resort", lngLat: [101.64277498, 3.14358517] }, { name: "Bukit Kiara Recreational Park", lngLat: [101.64595938, 3.14056921] }, { name: "Royal Selangor Golf Club", lngLat: [101.72598558, 3.14528969] }] },
    { category: "Neighbourhoods", places: [{ name: "Bangsar", lngLat: [101.67092987, 3.12964866] }, { name: "Bukit Tunku", lngLat: [101.67735333, 3.16290166] }, { name: "Mont Kiara", lngLat: [101.65966786, 3.17859582] }] },
  ],
  developerAbout:
    "Pavilion Group is the developer behind Pavilion Kuala Lumpur, which holds 64 local and international awards. Pavilion Damansara Heights is a joint venture between Pavilion Group and CPP Investments, which manages the Canada Pension Plan fund for 20 million Canadians. The development's Phase 1 corporate towers are completed and handed over, and its Phase 1 mall opened in October 2023.",
  developerProjects: [{ name: "Pavilion Damansara Heights Corporate Towers 1–9", year: "Completed" }],
});

// REAL DATA from Beverly Residence Sales Kit_v9 (261117). Individual unit-type prices are not in Sales Kit v9 (priceFrom/priceTo = 0).
overrides["beverly-residence"] = () => ({
  agent: agentProfile(agents.findIndex((a) => a.name === "Melvin Teh")),
  status: "Pre-Launch",
  propertyType: "Serviced residence",
  subtitleArea: "Tun Razak Exchange (TRX)",
  developer: "Beverly Group",
  totalUnits: 315, // KIT p24, p53
  storeys: 53, // KIT p24
  priceListDate: "17/11/2026", // Sales Kit v9 date 261117
  overview: [
    "Beverly Residence TRX is a 53-storey freehold residential tower on 1.08 acres at the southern edge of Tun Razak Exchange (TRX), comprising 315 residences with only 6 to 10 units per floor. Developed by Beverly Group (Beverly 37 Sdn Bhd) in partnership with MYM Land Sdn. Bhd. and Admantime Capital, the LEED-certified tower sits steps from The Exchange TRX mall and the TRX MRT interchange.",
    "Residences span 700 sq ft 1-bedroom layouts to 3,649 sq ft 4-bedroom suites with private lift lobbies, 3.5 m floor-to-floor ceiling heights, column-free living spaces, and private balconies up to 1.8 m deep. Four curated facility levels — The Arrival on the Ground Floor, The Retreat on Level 8, The Sky Lounge on Level 51, and The Horizon on Level 52 — pair a reservable Private Wellness Atelier with sky dining and a rooftop pool.",
  ],
  highlights: [
    { title: "Steps from TRX MRT", body: "800 m to TRX interchange (Putrajaya & Kajang lines) and 150 m to The Exchange TRX", icon: "train" },
    { title: "Four facility levels", body: "Level 8 Retreat, Private Wellness Atelier, Level 51 Sky Lounge & Level 52 Sky Pool", icon: "pool" },
    { title: "3.5 m ceiling heights", body: "Column-free layouts, balconies up to 1.8 m deep & private lift lobbies on larger types", icon: "building" },
    { title: "Freehold in TRX", body: "Low-density 315 units on 1.08 acres with 6–10 units per floor & LEED certification", icon: "shield" },
  ],
  floorPlans: [
    { type: "Type A", image: bevFpA, bedrooms: 1, bathrooms: 2, builtUp: 700, priceFrom: 0, priceTo: 0, layoutLabel: "1 bed · 1 bath + powder room" },
    { type: "Type A1", image: bevFpA1, bedrooms: 1, bathrooms: 2, builtUp: 883, priceFrom: 0, priceTo: 0, layoutLabel: "1 bed (Duplex) · 2 bath" },
    { type: "Type B", image: bevFpB, bedrooms: 2, bathrooms: 2, builtUp: 893, priceFrom: 0, priceTo: 0 },
    { type: "Type B1", image: bevFpB1, bedrooms: 2, bathrooms: 2, builtUp: 1119, priceFrom: 0, priceTo: 0, layoutLabel: "2 bed · 2 bath + powder room" },
    { type: "Type C", image: bevFpC, bedrooms: 3, bathrooms: 3, builtUp: 1496, priceFrom: 0, priceTo: 0 },
    { type: "Type C1", image: bevFpC1, bedrooms: 3, bathrooms: 3, builtUp: 1658, priceFrom: 0, priceTo: 0, layoutLabel: "3 bed · 3 bath + powder room" },
    { type: "Type C2", image: bevFpC2, bedrooms: 3, bathrooms: 3, plusOne: true, builtUp: 1916, priceFrom: 0, priceTo: 0, layoutLabel: "3+1 bed · 3 bath + powder room" },
    { type: "Type C3", image: bevFpC3, bedrooms: 3, bathrooms: 3, plusOne: true, builtUp: 1981, priceFrom: 0, priceTo: 0, layoutLabel: "3+1 bed + family room · 3 bath + powder room" },
    { type: "Type E", image: bevFpE, bedrooms: 4, bathrooms: 4, plusOne: true, study: true, builtUp: 2293, priceFrom: 0, priceTo: 0, layoutLabel: "4+1 bed + study · 4 bath + powder room" },
    { type: "Type D", image: bevFpD, bedrooms: 4, bathrooms: 4, plusOne: true, builtUp: 3358, priceFrom: 0, priceTo: 0, layoutLabel: "4+1 bed + family room · 4 bath + powder room" },
    { type: "Type D1", image: bevFpD1, bedrooms: 4, bathrooms: 4, plusOne: true, builtUp: 3649, priceFrom: 0, priceTo: 0, layoutLabel: "4+1 bed + family room · 4 bath + powder room" },
  ],
  facilityDecks: [
    {
      level: "Ground Floor",
      name: "The Arrival",
      items: ["The Arrival", "Lobby", "Parcel Room", "Management Office", "Mail Room", "Resident's Club", "Play Atelier", "The Verdant Screen", "Perimeter Tree Planting"],
    },
    {
      level: "Level 8",
      name: "The Retreat",
      items: [
        "The Retreat (Private Wellness Atelier)",
        "The Pilates",
        "The Training Lab",
        "The Kinetic Grove",
        "The Timber Tiles Plinth",
        "The Shallow Threshold",
        "The Kid Oasis",
        "The Banded Veranda",
        "The Obsidian Pool",
        "Surau",
      ],
    },
    {
      level: "Level 51",
      name: "The Sky Lounge",
      items: ["Culinary Studio", "Social Room", "Cloud Deck", "Melody Lounge", "Cloud Terrace", "Outdoor BBQ Terrace"],
    },
    {
      level: "Level 52",
      name: "The Horizon",
      items: ["Sunset Pavilion", "Sky Pool", "Pool Terrace", "Cloud Terrace", "Sunlit Pavilion", "The Dink and Social"],
    },
  ],
  facilityCount: 31, // KIT p26, p29, p33, p36 (excluding guard house, lift lobby, toilets & changing rooms)
  address: "Tun Razak Exchange (TRX), 55188 Kuala Lumpur", // KIT p8–10
  mapLngLat: [101.7182, 3.1398],
  nearby: [
    {
      category: "Public transport",
      places: [{ name: "Tun Razak Exchange MRT (KG20 / PY23)", km: 0.8, lngLat: [101.7195, 3.1425] }],
    },
    {
      category: "Shopping",
      places: [
        { name: "The Exchange TRX", km: 0.15, lngLat: [101.719, 3.142] },
        { name: "TREC KL", km: 0.7 },
        { name: "Berjaya Times Square", km: 1.6 },
        { name: "IKEA Cheras", km: 1.9 },
        { name: "LaLaport Bukit Bintang City Centre", km: 1.9 },
        { name: "Pavilion Kuala Lumpur", km: 2.4, lngLat: [101.7133, 3.1489] },
        { name: "Suria KLCC", km: 3.5, lngLat: [101.7119, 3.1578] },
      ],
    },
    {
      category: "Schools",
      places: [
        { name: "Monash University Malaysia (Upcoming)", km: 0.65, lngLat: [101.7165, 3.1392] },
        { name: "Taylor's International School Kuala Lumpur", km: 2.4 },
        { name: "The International School of Kuala Lumpur (ISKL)", km: 4.1, lngLat: [101.7376, 3.1583] },
        { name: "Alice Smith School", km: 5.1 },
      ],
    },
    {
      category: "Hospitals",
      places: [
        { name: "Prince Court Medical Centre", km: 2.2, lngLat: [101.7219, 3.1494] },
        { name: "Sunway Medical Centre Velocity", km: 2.8, lngLat: [101.7235, 3.1282] },
        { name: "National Heart Institute (IJN)", km: 4.8 },
        { name: "Gleneagles Hospital Kuala Lumpur", km: 4.9 },
      ],
    },
    {
      category: "Parks & clubs",
      places: [
        { name: "The Royal Selangor Golf Club", km: 1.9, lngLat: [101.7259, 3.1453] },
        { name: "KLCC Park", km: 2.9 },
        { name: "Kuala Lumpur Forest Eco Park", km: 3.4 },
        { name: "Royal Selangor Polo Club", km: 4.0 },
      ],
    },
    {
      category: "Embassies",
      places: [
        { name: "Indonesian Embassy", km: 1.3 },
        { name: "Embassy of Japan", km: 2.1 },
        { name: "High Commission of Singapore", km: 2.3 },
        { name: "British High Commission", km: 3.1 },
        { name: "Embassy of the United States", km: 3.7 },
      ],
    },
  ],
  developerAbout:
    "Established in 1980, Beverly Group has built a track record across residential, hospitality, mixed-use, and golf and country club developments in Singapore, China, Brunei, and Malaysia — including its flagship Marc Residence at KLCC. Recognised by the StarProperty Awards, BCA Green Building Index, and Malaysia's Top 100 Property Developer Brands, Beverly Group develops Beverly Residence TRX through Beverly 37 Sdn Bhd alongside MYM Land Sdn. Bhd. and Admantime Capital.",
  developerProjects: [
    { name: "Marc Residence (KLCC)", year: "Completed" },
    { name: "28 Blvd", year: "Completed" },
    { name: "Equine", year: "Completed" },
    { name: "One Equine", year: "Completed" },
    { name: "Lexa / Fera", year: "Completed" },
    { name: "Henna", year: "Completed" },
    { name: "Altris", year: "Completed" },
    { name: "Milla", year: "Completed" },
  ],
});

export function getPropertyDetails(p: Property, index: number): PropertyDetails {
  const base = defaultDetails(p, index);
  const extra = overrides[p.slug]?.(p) ?? {};
  const merged = { ...base, ...extra };
  return {
    ...merged,
    facilities: facilityImagesFor(p.slug, merged.facilities),
    galleryImages: galleryImagesFor(p.slug, merged.galleryImages),
  };
}
