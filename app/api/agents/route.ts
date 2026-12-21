import { NextResponse } from 'next/server';
import { getPublicAgents } from '@/lib/public-data';

export const dynamic = 'force-dynamic';

// GET /api/agents — returns public advisors with non-null name, phone, and photo
export async function GET() {
  const agents = await getPublicAgents();
  const results = agents.map((a) => ({
    id: a.id ?? null,
    name: a.name,
    role: a.role,
    ren: a.ren ?? null,
    phone: a.phone ?? null,
    photo: typeof a.photo === 'string' ? a.photo : a.photo.src,
    rating: a.rating ?? null,
  }));

  return NextResponse.json({ count: results.length, agents: results });
}
