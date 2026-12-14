import type { StaticImageData } from 'next/image';
import { createPublicClient } from '@/lib/supabase/public';
import { agents as staticAgents, getAgentPhones, type Agent } from '@/data/agents';
import { reviews as staticReviews, type Review } from '@/data/reviews';
import defaultAvatar from '@assets/melvin-teh.png';

export type PublicAgent = Omit<Agent, 'photo'> & {
  id?: string;
  photo: StaticImageData | string;
};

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

export async function getPublicAgents(): Promise<PublicAgent[]> {
  if (!hasPublicSupabaseEnv()) return staticAgents;

  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from('profiles')
      .select(
        'id, name, agent_details!agent_details_profile_id_fkey(ren_number, photo_url, specialties, quote, blurb)',
      )
      .eq('role', 'agent')
      .eq('status', 'active');

    if (error || !data || data.length === 0) {
      return staticAgents;
    }

    type Row = {
      id: string;
      name: string;
      agent_details: {
        ren_number: string | null;
        photo_url: string | null;
        specialties: string[] | null;
        quote: string | null;
        blurb: string | null;
      } | null;
    };

    return (data as unknown as Row[]).map((row) => {
      const staticMatch = staticAgents.find(
        (a) => a.name.toLowerCase() === row.name.toLowerCase(),
      );
      const phones = getAgentPhones(row.name);
      return {
        id: row.id,
        name: row.name,
        role:
          staticMatch?.role ??
          (row.agent_details?.specialties?.length
            ? row.agent_details.specialties.join(' · ')
            : 'Housus Real Estate'),
        photo: row.agent_details?.photo_url || staticMatch?.photo || defaultAvatar,
        phone: staticMatch?.phone ?? phones[0],
        email: staticMatch?.email,
        ren: row.agent_details?.ren_number ?? staticMatch?.ren,
        photoBg: staticMatch?.photoBg,
      };
    });
  } catch {
    return staticAgents;
  }
}

export async function getPublicReviews(): Promise<Review[]> {
  if (!hasPublicSupabaseEnv()) return staticReviews;

  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from('agent_reviews')
      .select('client_name, comment, profiles!agent_reviews_agent_id_fkey(name)')
      .eq('is_published', true)
      .order('created_at', { ascending: false });

    if (error || !data || data.length === 0) {
      return staticReviews;
    }

    type Row = {
      client_name: string;
      comment: string | null;
      profiles: { name: string } | null;
    };

    return (data as unknown as Row[])
      .filter((r) => Boolean(r.comment?.trim()))
      .map((r) => ({
        name: r.client_name,
        initials: initialsFromName(r.client_name),
        text: r.comment!.trim(),
        agents: r.profiles?.name ? [r.profiles.name] : undefined,
      }));
  } catch {
    return staticReviews;
  }
}

export type ResolvedPropertyAgent = {
  propertyId: string | null;
  agentId: string | null;
  name: string;
  ren: string;
  photo: StaticImageData | string;
  phone?: string;
};

export async function getAssignedAgentForProperty(
  propertyName: string,
  fallback: { name: string; ren: string; photo: StaticImageData; phone?: string },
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

    const staticMatch = staticAgents.find(
      (a) => a.name.toLowerCase() === profile.name.toLowerCase(),
    );
    const phones = getAgentPhones(profile.name);

    return {
      propertyId: prop.id,
      agentId: profile.id,
      name: profile.name,
      ren: details?.ren_number ?? staticMatch?.ren ?? fallback.ren,
      photo: details?.photo_url || staticMatch?.photo || fallback.photo,
      phone: staticMatch?.phone ?? phones[0] ?? fallback.phone,
    };
  } catch {
    return { propertyId: null, agentId: null, ...fallback };
  }
}
