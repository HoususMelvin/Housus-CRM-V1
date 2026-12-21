import type { StaticImageData } from 'next/image';
import { createClient } from '@supabase/supabase-js';
import { createPublicClient } from '@/lib/supabase/public';
import { agents as staticAgents, findStaticAgent, getAgentPhones, type Agent } from '@/data/agents';
import { reviews as staticReviews, type Review } from '@/data/reviews';
import { properties as staticProperties, type Property } from '@/data/properties';
import { getPropertyDetails, type FloorPlan, type PropertyDetails } from '@/data/propertyDetails';
import { PROPERTY_FIELDS, type PublicProperty, type UnitType } from '@/lib/listings';

export type PublicAgent = Omit<Agent, 'photo'> & {
  id?: string;
  photo: StaticImageData | string;
  rating?: number | null;
};

const FOUNDER_ORDER = ['melvin teh', 'christine cheng', 'jonathan cheng'];

function sortPublicAgents(list: PublicAgent[]): PublicAgent[] {
  return [...list].sort((a, b) => {
    const ai = FOUNDER_ORDER.indexOf(a.name.toLowerCase());
    const bi = FOUNDER_ORDER.indexOf(b.name.toLowerCase());
    if (ai !== -1 || bi !== -1) {
      if (ai === -1) return 1;
      if (bi === -1) return -1;
      return ai - bi;
    }
    return a.name.localeCompare(b.name);
  });
}

function hasPublicSupabaseEnv(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
  );
}

function initialsFromName(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('')
    .slice(0, 2);
}

type AgentRow = {
  id: string;
  name: string | null;
  phone?: string | null;
  email?: string | null;
  ren_number: string | null;
  photo_url: string | null;
  specialties: string[] | null;
  rating?: number | string | null;
};

function normalizeRating(raw: number | string | null | undefined): number | null {
  if (raw === null || raw === undefined) return null;
  const value = typeof raw === 'number' ? raw : Number(raw);
  return Number.isFinite(value) ? Math.round(value * 10) / 10 : null;
}

const DISPLAY_NAME_OVERRIDES: Record<string, string> = {
  'daphne poh cing-vern': 'Daphne Poh',
  'tan chee yun (isabel)': 'Isabel Tan',
  'tan chee yun': 'Isabel Tan',
  'lee gy zhe (isaac)': 'Isaac Lee',
  'lee gy zhe': 'Isaac Lee',
  'daryl toh chen chien': 'Daryl Toh',
  'zech': 'Zech Pharamond',
  'rhyss': 'Rhyss Chung',
  'joanne': 'Joanne Choong',
  'jason yap jia wey': 'Jason Yap',
  'mani mala a/p ponnampalam': 'Mani Mala',
};

function formatDisplayAgentName(raw: string): string {
  const trimmed = raw.trim();
  return DISPLAY_NAME_OVERRIDES[trimmed.toLowerCase()] ?? trimmed;
}

function mapRowsToPublicAgents(rows: AgentRow[]): PublicAgent[] {
  const mapped: PublicAgent[] = [];
  const seenStaticNames = new Set<string>();

  for (const row of rows) {
    const rawName = row.name?.trim();
    if (!rawName) continue;

    const name = formatDisplayAgentName(rawName);
    const staticMatch = findStaticAgent(name) ?? findStaticAgent(rawName);
    const photo = staticMatch?.photo || row.photo_url?.trim();
    const phone = row.phone?.trim() || staticMatch?.phone || getAgentPhones(name)[0] || getAgentPhones(rawName)[0];

    // Never render an agent card without a name, phone, and real photo
    if (!photo || !phone) continue;

    if (staticMatch) seenStaticNames.add(staticMatch.name.toLowerCase());
    seenStaticNames.add(name.toLowerCase());

    const rawRen = (row.ren_number ?? staticMatch?.ren)?.trim();
    const ren = rawRen && !/\bncc\b/i.test(rawRen) ? rawRen : undefined;
    const rawEmail = row.email?.trim() || staticMatch?.email;
    const email = rawEmail && !rawEmail.toLowerCase().endsWith('@pending.housus.co') ? rawEmail : undefined;

    mapped.push({
      id: row.id,
      name,
      role: staticMatch?.role ?? 'Housus Real Estate',
      photo,
      phone,
      email,
      ren,
      rating: normalizeRating(row.rating),
      photoBg: staticMatch?.photoBg,
    });
  }

  for (const sa of staticAgents) {
    if (!seenStaticNames.has(sa.name.toLowerCase()) && sa.photo && sa.phone) {
      mapped.push(sa);
    }
  }

  return sortPublicAgents(mapped);
}

export async function getPublicAgents(): Promise<PublicAgent[]> {
  if (!hasPublicSupabaseEnv()) return sortPublicAgents(staticAgents);

  try {
    const supabase = createPublicClient();

    // Prefer the get_public_agents() RPC so active admins (Melvin) and phone numbers
    // are returned safely without exposing profiles.email or opening raw phone column grants.
    const { data: rpcData, error: rpcError } = await supabase.rpc('get_public_agents');
    if (!rpcError && Array.isArray(rpcData) && rpcData.length > 0) {
      const rows = rpcData as AgentRow[];
      const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      if (serviceKey && supabaseUrl) {
        const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
        const ids = rows.map((r) => r.id).filter(Boolean);
        if (ids.length > 0) {
          const [{ data: emailRows }, { data: ratingRows }] = await Promise.all([
            admin.from('profiles').select('id, email').in('id', ids),
            admin.from('agent_details').select('profile_id, rating').in('profile_id', ids),
          ]);
          if (Array.isArray(emailRows)) {
            const emailById = new Map(emailRows.map((e) => [e.id, e.email as string | null]));
            for (const r of rows) {
              if (!r.email && emailById.has(r.id)) r.email = emailById.get(r.id) ?? null;
            }
          }
          if (Array.isArray(ratingRows)) {
            const ratingByProfileId = new Map(
              ratingRows.map((r) => [r.profile_id as string, r.rating as number | null]),
            );
            for (const r of rows) {
              if (ratingByProfileId.has(r.id)) r.rating = ratingByProfileId.get(r.id) ?? null;
            }
          }
        }
      }
      const agents = mapRowsToPublicAgents(rows);
      if (agents.length > 0) return agents;
    }

    const { data, error } = await supabase
      .from('profiles')
      .select(
        'id, name, agent_details!agent_details_profile_id_fkey(ren_number, photo_url, specialties, quote, blurb, rating)',
      )
      .eq('role', 'agent')
      .eq('status', 'active');

    if (error || !data || data.length === 0) {
      return sortPublicAgents(staticAgents);
    }

    type FallbackRow = {
      id: string;
      name: string | null;
      agent_details: {
        ren_number: string | null;
        photo_url: string | null;
        specialties: string[] | null;
        rating?: number | null;
      } | null;
    };

    const rows: AgentRow[] = (data as unknown as FallbackRow[]).map((r) => ({
      id: r.id,
      name: r.name,
      ren_number: r.agent_details?.ren_number ?? null,
      photo_url: r.agent_details?.photo_url ?? null,
      specialties: r.agent_details?.specialties ?? null,
      rating: r.agent_details?.rating ?? null,
    }));

    const agents = mapRowsToPublicAgents(rows);
    return agents.length > 0 ? agents : sortPublicAgents(staticAgents);
  } catch {
    return sortPublicAgents(staticAgents);
  }
}

export async function getPublicReviews(): Promise<Review[]> {
  if (!hasPublicSupabaseEnv()) return staticReviews;

  try {
    const supabase = createPublicClient();
    const [{ data, error }, agents] = await Promise.all([
      supabase
        .from('agent_reviews')
        .select('agent_id, client_name, comment, profiles!agent_reviews_agent_id_fkey(name)')
        .eq('is_published', true)
        .order('created_at', { ascending: false }),
      getPublicAgents(),
    ]);

    if (error || !data || data.length === 0) {
      return staticReviews;
    }

    // Resolve agent names via getPublicAgents() (backed by get_public_agents RPC)
    // because profiles RLS hides non-active/admin rows (e.g. Melvin, Daryl) from anon joins.
    const agentNameById = new Map<string, string>();
    for (const a of agents) {
      if (a.id) agentNameById.set(a.id, a.name);
    }

    type Row = {
      agent_id: string | null;
      client_name: string;
      comment: string | null;
      profiles: { name: string } | null;
    };

    return (data as unknown as Row[])
      .filter((r) => Boolean(r.comment?.trim()))
      .map((r) => {
        const agentName = (r.agent_id ? agentNameById.get(r.agent_id) : undefined) ?? r.profiles?.name;
        return {
          name: r.client_name,
          initials: initialsFromName(r.client_name),
          text: r.comment!.trim(),
          agents: agentName ? [agentName] : undefined,
        };
      });
  } catch {
    return staticReviews;
  }
}

export type ResolvedPropertyAgent = {
  propertyId: string | null;
  agentId: string | null;
  name: string;
  ren?: string;
  photo: StaticImageData | string;
  phone?: string;
};

export async function getAssignedAgentForProperty(
  propertyName: string,
  fallback: { name: string; ren?: string; photo: StaticImageData; phone?: string },
): Promise<ResolvedPropertyAgent> {
  if (!hasPublicSupabaseEnv()) {
    return { propertyId: null, agentId: null, ...fallback };
  }

  try {
    const supabase = createPublicClient();
    const { data: prop } = await supabase
      .from('properties')
      .select('id, listed_by_agent_id')
      .ilike('title', propertyName)
      .eq('verification_status', 'verified')
      .maybeSingle();

    if (!prop?.listed_by_agent_id) {
      return { propertyId: prop?.id ?? null, agentId: null, ...fallback };
    }

    const [{ data: profile }, { data: details }] = await Promise.all([
      supabase.from('profiles').select('id, name').eq('id', prop.listed_by_agent_id).maybeSingle(),
      supabase
        .from('agent_details')
        .select('ren_number, photo_url')
        .eq('profile_id', prop.listed_by_agent_id)
        .maybeSingle(),
    ]);

    if (!profile) {
      return { propertyId: prop.id, agentId: null, ...fallback };
    }

    const name = formatDisplayAgentName(profile.name);
    const staticMatch = findStaticAgent(name) ?? findStaticAgent(profile.name);
    const phones = getAgentPhones(name).length > 0 ? getAgentPhones(name) : getAgentPhones(profile.name);

    return {
      propertyId: prop.id,
      agentId: profile.id,
      name,
      ren: details?.ren_number ?? staticMatch?.ren ?? fallback.ren,
      photo: details?.photo_url || staticMatch?.photo || fallback.photo,
      phone: staticMatch?.phone ?? phones[0] ?? fallback.phone,
    };
  } catch {
    return { propertyId: null, agentId: null, ...fallback };
  }
}

type DbPropertyRow = PublicProperty & { slug: string | null };

function slugifyTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function bedroomsFromUnitTypes(unitTypes: UnitType[] | null, fallbackBedrooms: number | null): number[] {
  if (unitTypes && unitTypes.length > 0) {
    const set = new Set<number>();
    for (const u of unitTypes) {
      const m = u.bedBath?.match(/^(\d+)/);
      if (m) set.add(Number(m[1]));
      else if (u.bedBath?.toLowerCase().includes('suite') || u.bedBath?.toLowerCase().includes('office')) {
        set.add(0);
      }
    }
    if (set.size > 0) return Array.from(set).sort((a, b) => a - b);
  }
  return fallbackBedrooms != null ? [fallbackBedrooms] : [0];
}

function mapDbRowToProperty(row: DbPropertyRow): Property {
  const slug = row.slug?.trim() || slugifyTitle(row.title);
  const staticMatch = staticProperties.find((s) => s.slug === slug);

  const unitSizes = (row.unit_types ?? [])
    .map((u) => u.size)
    .filter((n): n is number => typeof n === 'number' && n > 0);
  const sizeFrom = row.size ?? (unitSizes.length > 0 ? Math.min(...unitSizes) : staticMatch?.sizeFrom ?? 0);
  const sizeTo =
    unitSizes.length > 0
      ? Math.max(...unitSizes)
      : staticMatch?.sizeTo ?? row.size ?? sizeFrom;

  const images =
    row.photos && row.photos.length > 0
      ? row.photos
      : staticMatch?.images ?? [];

  return {
    slug,
    name: row.title || staticMatch?.name || 'Untitled Property',
    area: row.area || staticMatch?.area || 'Kuala Lumpur',
    type: row.listing_category === 'resale' ? 'for-sale' : 'new-launch',
    priceFrom: row.price ?? staticMatch?.priceFrom ?? 0,
    priceTo: row.price_max ?? row.price ?? staticMatch?.priceTo ?? 0,
    sizeFrom,
    sizeTo,
    bedrooms: staticMatch?.bedrooms ?? bedroomsFromUnitTypes(row.unit_types, row.bedrooms),
    tenure: row.tenure || staticMatch?.tenure || 'Freehold',
    completion: row.completion_stage || staticMatch?.completion || 'To be confirmed',
    usp: row.highlight || staticMatch?.usp || '',
    images,
    mapPosition: staticMatch?.mapPosition ?? { x: 50, y: 50 },
    lngLat: staticMatch?.lngLat ?? [101.6869, 3.139],
  };
}

export async function getPublicProperties(): Promise<Property[]> {
  if (!hasPublicSupabaseEnv()) return staticProperties;

  try {
    const supabase = createPublicClient();
    const [{ data, error }, agents] = await Promise.all([
      supabase
        .from('properties')
        .select(`slug, listed_by_agent_id, ${PROPERTY_FIELDS}`)
        .eq('verification_status', 'verified'),
      getPublicAgents(),
    ]);

    if (error || !data || data.length === 0) {
      return staticProperties;
    }

    const phoneByAgentId = new Map<string, string>();
    for (const a of agents) {
      if (a.id && a.phone) phoneByAgentId.set(a.id, a.phone);
    }

    type RowWithAgent = DbPropertyRow & { listed_by_agent_id?: string | null };
    const rows = data as unknown as RowWithAgent[];
    const staticOrder = new Map(staticProperties.map((p, idx) => [p.slug, idx]));
    const mapped = rows.map((row) => {
      const prop = mapDbRowToProperty(row);
      const agentPhone = row.listed_by_agent_id ? phoneByAgentId.get(row.listed_by_agent_id) : undefined;
      return agentPhone ? { ...prop, agentPhone } : prop;
    });

    const dbSlugs = new Set(mapped.map((p) => p.slug));
    for (const sp of staticProperties) {
      if (!dbSlugs.has(sp.slug)) {
        mapped.push(sp);
      }
    }

    mapped.sort((a, b) => {
      const ai = staticOrder.get(a.slug);
      const bi = staticOrder.get(b.slug);
      if (ai !== undefined && bi !== undefined) return ai - bi;
      if (ai !== undefined) return -1;
      if (bi !== undefined) return 1;
      return a.name.localeCompare(b.name);
    });

    return mapped;
  } catch {
    return staticProperties;
  }
}

export async function getPublicPropertyBySlug(
  slug: string,
): Promise<{ property: Property; details: PropertyDetails; index: number } | null> {
  const all = await getPublicProperties();
  const index = all.findIndex((p) => p.slug === slug);
  if (index === -1) return null;

  const property = all[index];
  const baseDetails = getPropertyDetails(property, index);

  if (!hasPublicSupabaseEnv()) {
    return { property, details: baseDetails, index };
  }

  try {
    const supabase = createPublicClient();
    const { data } = await supabase
      .from('properties')
      .select(`slug, ${PROPERTY_FIELDS}`)
      .eq('slug', slug)
      .eq('verification_status', 'verified')
      .maybeSingle();

    if (!data) {
      return { property, details: baseDetails, index };
    }

    const row = data as unknown as DbPropertyRow;
    const paragraphs = (row.description ?? '')
      .split(/\n\s*\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    const overview: [string, string] =
      paragraphs.length >= 2
        ? [paragraphs[0], paragraphs.slice(1).join('\n\n')]
        : paragraphs.length === 1
          ? [paragraphs[0], baseDetails.overview[1]]
          : baseDetails.overview;

    const floorPlans: FloorPlan[] =
      baseDetails.floorPlans.length > 0
        ? baseDetails.floorPlans
        : (row.unit_types ?? []).map((u) => {
            const m = u.bedBath?.match(/^(\d+)/);
            return {
              type: u.type,
              bedrooms: m ? Number(m[1]) : 0,
              bathrooms: 1,
              layoutLabel: u.layout ?? u.bedBath ?? undefined,
              builtUp: u.size,
              priceFrom: u.price ?? 0,
              priceTo: u.price ?? 0,
            };
          });

    const details: PropertyDetails = {
      ...baseDetails,
      developer: row.developer || baseDetails.developer,
      overview,
      floorPlans,
      facilityDecks:
        baseDetails.facilityDecks.length > 0
          ? baseDetails.facilityDecks
          : row.amenities && row.amenities.length > 0
            ? [{ level: 'Facilities', name: 'Amenities', items: row.amenities }]
            : baseDetails.facilityDecks,
    };

    return { property, details, index };
  } catch {
    return { property, details: baseDetails, index };
  }
}
