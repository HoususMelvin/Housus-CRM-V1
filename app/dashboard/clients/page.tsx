import { createServerClient } from '@/lib/supabase/server';
import { getLeadTemperature } from '@/lib/lead-temperature';
import { ClientTable } from '@/components/dashboard/ClientTable';

const TYPE_LABEL: Record<string, string> = { buy: 'Buy', sell: 'Sell', rental: 'Rent' };

export default async function ClientDatabasePage() {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from('transactions')
    .select('id, type, current_stage, last_contacted_at, is_dead, request_id, client_name, client_interest, requests(client_name, preferred_location, properties(area))')
    .order('last_contacted_at', { ascending: false });

  const rows = (data ?? []).map((t) => {
    const request = t.requests as unknown as { client_name: string | null; preferred_location: string | null; properties: { area: string } | null } | null;
    return {
      id: t.id as string,
      name: request?.client_name ?? t.client_name ?? 'Client',
      stage: t.current_stage as string,
      interest: `${TYPE_LABEL[t.type as string] ?? t.type} · ${request?.properties?.area ?? request?.preferred_location ?? t.client_interest ?? 'Unspecified'}`,
      lastContactedAt: t.last_contacted_at as string,
      temperature: getLeadTemperature(t.last_contacted_at, t.is_dead),
      isManual: t.request_id === null,
    };
  });

  return (
    <div>
      <h1 className="font-serif text-[28px] text-navy">Clients</h1>
      <div className="mt-3 h-px w-full bg-sand" />
      <div className="mt-8">
        <ClientTable rows={rows} />
      </div>
    </div>
  );
}
