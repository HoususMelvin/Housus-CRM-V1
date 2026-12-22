import { createServerClient } from '@/lib/supabase/server';
import { AgentsConsole } from '@/components/admin/AgentsConsole';
import { getDaysSinceContact, QUIET_LEAD_WARNING_DAYS } from '@/lib/follow-ups';
import type { ProfileStatus, Role } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function AdminAgentsPage() {
  const supabase = await createServerClient();

  const [
    { data: authData },
    { data: profiles },
    { data: details },
    { data: invites },
    { data: transactions },
    { data: notes },
    { data: appointments },
  ] = await Promise.all([
    supabase.auth.getUser(),
    supabase.from('profiles').select('id, name, email, phone, role, status').order('name'),
    supabase.from('agent_details').select('profile_id, ren_number'),
    supabase.from('invites').select('id, email, role, status, token, created_at').order('created_at', { ascending: false }).limit(20),
    supabase.from('transactions').select('agent_id, current_stage, is_dead, last_contacted_at'),
    supabase.from('notes').select('author_id, created_at'),
    supabase.from('appointments').select('agent_id, created_at'),
  ]);

  const renByProfile = new Map((details ?? []).map((d) => [d.profile_id as string, d.ren_number as string | null]));

  const now = new Date();
  const activeLeadsByAgent = new Map<string, number>();
  const followUpsDueByAgent = new Map<string, number>();
  const lastActivityByAgent = new Map<string, string>();

  const bumpLatest = (agentId: string, iso: string | null) => {
    if (!iso) return;
    const prev = lastActivityByAgent.get(agentId);
    if (!prev || iso > prev) {
      lastActivityByAgent.set(agentId, iso);
    }
  };

  for (const t of transactions ?? []) {
    const aid = t.agent_id as string;
    bumpLatest(aid, t.last_contacted_at as string | null);
    if (!t.is_dead && t.current_stage !== 'Closed') {
      activeLeadsByAgent.set(aid, (activeLeadsByAgent.get(aid) ?? 0) + 1);
      if (getDaysSinceContact(t.last_contacted_at as string, now) >= QUIET_LEAD_WARNING_DAYS) {
        followUpsDueByAgent.set(aid, (followUpsDueByAgent.get(aid) ?? 0) + 1);
      }
    }
  }
  for (const n of notes ?? []) {
    bumpLatest(n.author_id as string, n.created_at as string | null);
  }
  for (const a of appointments ?? []) {
    bumpLatest(a.agent_id as string, a.created_at as string | null);
  }

  const agents = (profiles ?? []).map((p) => {
    const id = p.id as string;
    return {
      id,
      name: p.name as string,
      email: p.email as string,
      phone: (p.phone as string | null) ?? null,
      role: p.role as Role,
      status: p.status as ProfileStatus,
      ren_number: renByProfile.get(id) ?? null,
      active_leads_count: activeLeadsByAgent.get(id) ?? 0,
      follow_ups_due_count: followUpsDueByAgent.get(id) ?? 0,
      last_activity_at: lastActivityByAgent.get(id) ?? null,
    };
  });

  return (
    <AgentsConsole
      currentUserId={authData.user?.id ?? ''}
      agents={agents}
      invites={(invites ?? []).map((i) => ({
        id: i.id as string,
        email: i.email as string,
        role: i.role as Role,
        status: i.status as string,
        token: i.token as string,
        created_at: i.created_at as string,
      }))}
    />
  );
}
