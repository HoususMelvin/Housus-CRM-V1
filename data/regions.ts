// C-W-64: the five KL regions on the properties map.
// Each region is a group of KL's 11 parliamentary constituencies, so its border follows real roads and rivers.
// Shapes: kl-regions.json, built by kl-regions.build.py from the 2018 constituency map (the current one) in the
// Malaysian Election Corpus, https://github.com/Thevesh/paper-meco-maps (CC0, free to use). Grouping (2 Dec):
//   Central = Bukit Bintang · North = Kepong, Batu, Wangsa Maju · East = Setiawangsa, Titiwangsa, Cheras
//   South = Seputeh, Bandar Tun Razak · West = Segambut, Lembah Pantai
// To regroup, edit GROUPS in kl-regions.build.py and run it again (instructions at the top of that file).
// The same shapes decide which listings belong to a region and what is outlined on the map, so the two always agree.
import shapes from "./kl-regions.json";

export const REGIONS = ["Central", "North", "East", "South", "West"] as const;
export type Region = (typeof REGIONS)[number];

type Ring = [number, number][];
type Feature = { type: "Feature"; properties: { region: Region }; geometry: { type: "Polygon"; coordinates: Ring[] } | { type: "MultiPolygon"; coordinates: Ring[][] } };
const FEATURES = (shapes as unknown as { features: Feature[] }).features;

function inRing([x, y]: [number, number], ring: Ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[j];
    if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) inside = !inside;
  }
  return inside;
}

function polygons(f: Feature): Ring[][] {
  return f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
}

/** The region a listing sits in, or null when it is outside Kuala Lumpur (it then only shows under "All regions"). */
export function regionOf(lngLat: [number, number]): Region | null {
  for (const f of FEATURES) {
    // Inside the outer ring and not inside any hole.
    if (polygons(f).some(([outer, ...holes]) => inRing(lngLat, outer) && !holes.some((h) => inRing(lngLat, h)))) return f.properties.region;
  }
  return null;
}

/** The region's shape, for drawing on the map. */
export function regionShape(region: Region) {
  return FEATURES.find((f) => f.properties.region === region)!;
}

/** The region's bounding box [[west, south], [east, north]], for moving the map so the whole region is in view. */
export function regionBounds(region: Region): [[number, number], [number, number]] {
  const pts = polygons(regionShape(region)).flatMap(([outer]) => outer);
  const lngs = pts.map((p) => p[0]);
  const lats = pts.map((p) => p[1]);
  return [
    [Math.min(...lngs), Math.min(...lats)],
    [Math.max(...lngs), Math.max(...lats)],
  ];
}
