import { NextResponse, type NextRequest } from "next/server";
import { filterProperties, parseFilters, properties } from "@/data/properties";

// GET /api/search?type=new-launch&price=1-2&bedrooms=3&area=Bangsar
export function GET(req: NextRequest) {
  const filters = parseFilters(Object.fromEntries(req.nextUrl.searchParams));
  const results = filterProperties(properties, filters).map((p) => {
    const clean: Record<string, unknown> = { ...p, image: p.images[0]?.src };
    delete clean.images;
    delete clean.mapPosition;
    return clean;
  });
  return NextResponse.json({ count: results.length, results });
}
