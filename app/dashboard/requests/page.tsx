import { createServerClient } from '@/lib/supabase/server';
import { RequestsList } from '@/components/dashboard/RequestsList';

export default async function RequestsPage() {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from('requests')
    .select('id, transaction_type, preferred_location, sla_deadline, client_name, budget_range, message, properties(area)')
    .eq('status', 'assigned')
    .order('sla_deadline', { ascending: true });

  const requests = (data ?? []).map((r) => ({
    id: r.id as string,
    transactionType: r.transaction_type as string,
    area: (r.properties as unknown as { area: string } | null)?.area ?? r.preferred_location ?? 'Unspecified area',
    slaDeadline: r.sla_deadline as string | null,
    clientName: r.client_name as string | null,
    budgetRange: r.budget_range as string | null,
    notes: r.message as string | null,
  }));

  return (
    <div>
      <h1 className="font-serif text-[28px] text-navy">Incoming Requests</h1>
      <div className="mt-3 h-px w-full bg-sand" />
      <div className="mt-8">
        <RequestsList requests={requests} />
      </div>
    </div>
  );
}
