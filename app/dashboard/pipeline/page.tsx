import { createServerClient } from '@/lib/supabase/server';
import { PipelineBoard } from '@/components/dashboard/PipelineBoard';

export default async function PipelinePage() {
  const supabase = await createServerClient();
  const { data } = await supabase
    .from('transactions')
    .select('id, type, current_stage, last_contacted_at, is_dead, client_interest, requests(preferred_location, properties(area))')
    .order('created_at', { ascending: false });

  const cards = (data ?? []).map((t) => {
    const request = t.requests as unknown as { preferred_location: string | null; properties: { area: string } | null } | null;
    return {
      id: t.id as string,
      type: t.type as string,
      area: request?.properties?.area ?? request?.preferred_location ?? t.client_interest ?? 'Unspecified area',
      stage: t.current_stage as string,
      lastContactedAt: t.last_contacted_at as string,
      isDead: t.is_dead as boolean,
    };
  });

  return (
    <div>
      <h1 className="font-serif text-[28px] text-navy">Pipeline</h1>
      <div className="mt-3 h-px w-full bg-sand" />
      <div className="mt-8">
        <PipelineBoard cards={cards} />
      </div>
    </div>
  );
}
