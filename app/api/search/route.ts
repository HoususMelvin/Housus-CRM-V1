import { NextResponse, type NextRequest } from "next/server";
import { filterProperties, parseFilters } from "@/data/properties";
import { getPublicProperties } from "@/lib/public-data";

// GET /api/search?type=new-launch&price=1-2&bedrooms=3&area=Bangsar
export async function GET(req: NextRequest) {
  const filters = parseFilters(Object.fromEntries(req.nextUrl.searchParams));
  const all = await getPublicProperties();
  const results = filterProperties(all, filters).map((p) => {
    const first = p.images[0];
    const clean: Record<string, unknown> = {
      ...p,
      image: typeof first === "string" ? first : first?.src,
    };
    delete clean.images;
    delete clean.mapPosition;
    return clean;
  });
  return NextResponse.json({ count: results.length, results });
}
