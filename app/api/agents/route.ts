import { NextResponse, type NextRequest } from 'next/server';
import { getPublicAgents } from '@/lib/public-data';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

// GET /api/agents — returns public advisors with non-null name, phone, and photo
export async function GET(req: NextRequest) {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`api:agents:${ip}`, 30, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many requests' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSec) } }
    );
  }

  const agents = await getPublicAgents();
  const results = agents.map((a) => ({
    id: a.id ?? null,
    name: a.name,
    role: a.role,
    ren: a.ren ?? null,
    phone: a.phone ?? null,
    photo: typeof a.photo === 'string' ? a.photo : a.photo.src,
  }));

  return NextResponse.json({ count: results.length, agents: results });
}
