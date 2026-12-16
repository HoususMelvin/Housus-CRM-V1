import { createServerClient } from '@/lib/supabase/server';
import { ListingsConsole } from '@/components/admin/ListingsConsole';

export const dynamic = 'force-dynamic';

export default async function AdminListingsPage() {
  const supabase = await createServerClient();

  const [{ data: props }, { data: agents }] = await Promise.all([
    supabase
      .from('properties')
      .select('id, title, area, price, status, verification_status, is_exclusive, exclusive_agent_id')
      .order('created_at', { ascending: false }),
    supabase.from('profiles').select('id, name').eq('status', 'active').order('name'),
  ]);

  return (
    <ListingsConsole
      properties={(props ?? []).map((p) => ({
        id: p.id as string,
        title: (p.title as string | null) ?? null,
        area: p.area as string,
        price: p.price ? Number(p.price) : null,
        status: p.status as 'available' | 'reserved' | 'sold',
        verification_status: p.verification_status as 'pending' | 'verified' | 'rejected',
        is_exclusive: Boolean(p.is_exclusive),
        exclusive_agent_id: (p.exclusive_agent_id as string | null) ?? null,
      }))}
      agents={(agents ?? []).map((a) => ({ id: a.id as string, name: a.name as string }))}
    />
  );
}
