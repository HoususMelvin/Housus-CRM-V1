import { createServerClient } from '@/lib/supabase/server';
import { LeadsConsole } from '@/components/admin/LeadsConsole';

export const dynamic = 'force-dynamic';

export default async function AdminLeadsPage() {
  const supabase = await createServerClient();

  const [{ data: pending }, { data: agents }, { data: apps }] = await Promise.all([
    supabase
      .from('requests')
      .select('id, client_name, client_phone, transaction_type, preferred_location, budget_range, created_at')
      .eq('status', 'pending_assignment')
      .order('created_at', { ascending: false }),
    supabase.from('profiles').select('id, name').eq('status', 'active').order('name'),
    supabase
      .from('career_applications')
      .select('id, first_name, last_name, phone, email, state, income, team_size, status, created_at')
      .order('created_at', { ascending: false })
      .limit(50),
  ]);

  return (
    <LeadsConsole
      pendingRequests={(pending ?? []).map((r) => ({
        id: r.id as string,
        client_name: r.client_name as string | null,
        client_phone: r.client_phone as string | null,
        transaction_type: r.transaction_type as string | null,
        preferred_location: r.preferred_location as string | null,
        budget_range: r.budget_range as string | null,
        created_at: r.created_at as string,
      }))}
      activeAgents={(agents ?? []).map((a) => ({ id: a.id as string, name: a.name as string }))}
      applications={(apps ?? []).map((a) => ({
        id: a.id as string,
        first_name: a.first_name as string,
        last_name: a.last_name as string,
        phone: a.phone as string,
        email: a.email as string,
        state: a.state as string,
        income: a.income as string | null,
        team_size: a.team_size as string | null,
        status: a.status as 'new' | 'reviewing' | 'contacted' | 'archived',
        created_at: a.created_at as string,
      }))}
    />
  );
}
