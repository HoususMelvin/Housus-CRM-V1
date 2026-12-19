import { createServerClient } from '@/lib/supabase/server';
import { AgentsConsole } from '@/components/admin/AgentsConsole';
import type { Role } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function AdminAgentsPage() {
  const supabase = await createServerClient();

  const [{ data: authData }, { data: profiles }, { data: details }, { data: invites }] = await Promise.all([
    supabase.auth.getUser(),
    supabase.from('profiles').select('id, name, email, phone, role, status').order('name'),
    supabase.from('agent_details').select('profile_id, ren_number'),
    supabase.from('invites').select('id, email, role, status, token, created_at').order('created_at', { ascending: false }).limit(20),
  ]);

  const renByProfile = new Map((details ?? []).map((d) => [d.profile_id as string, d.ren_number as string | null]));

  const agents = (profiles ?? []).map((p) => ({
    id: p.id as string,
    name: p.name as string,
    email: p.email as string,
    phone: (p.phone as string | null) ?? null,
    role: p.role as Role,
    status: p.status as 'active' | 'unassigned' | 'inactive',
    ren_number: renByProfile.get(p.id as string) ?? null,
  }));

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
