import { getCurrentProfile } from '@/lib/auth';
import { createServerClient } from '@/lib/supabase/server';
import { CalendarView } from '@/components/dashboard/CalendarView';

export default async function CalendarPage() {
  const profile = await getCurrentProfile();
  const supabase = await createServerClient();

  const { data } = await supabase
    .from('appointments')
    .select('id, title, type, scheduled_at')
    .eq('agent_id', profile!.id)
    .order('scheduled_at');

  return (
    <div>
      <h1 className="font-serif text-[28px] text-navy">Calendar</h1>
      <div className="mt-3 h-px w-full bg-sand" />
      <div className="mt-8">
        <CalendarView appointments={(data ?? []).map((a) => ({ id: a.id, title: a.title, type: a.type, scheduledAt: a.scheduled_at }))} />
      </div>
    </div>
  );
}
