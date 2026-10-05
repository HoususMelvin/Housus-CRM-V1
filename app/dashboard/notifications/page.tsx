import { getCurrentProfile } from '@/lib/auth';
import { createServerClient } from '@/lib/supabase/server';
import { MarkAllReadButton } from '@/components/dashboard/MarkAllReadButton';

function groupLabel(date: Date, now: Date): string {
  if (date.toDateString() === now.toDateString()) return 'Today';
  const yesterday = new Date(now); yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
}

export default async function NotificationsPage() {
  const profile = await getCurrentProfile();
  const supabase = await createServerClient();

  const { data } = await supabase
    .from('notifications')
    .select('id, body, is_read, created_at')
    .eq('recipient_id', profile!.id)
    .order('created_at', { ascending: false });

  const now = new Date();
  const groups = new Map<string, { id: string; body: string; isRead: boolean; createdAt: string }[]>();
  for (const n of data ?? []) {
    const label = groupLabel(new Date(n.created_at), now);
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label)!.push({ id: n.id, body: n.body, isRead: n.is_read, createdAt: n.created_at });
  }

  return (
    <div>
      <div className="flex items-baseline justify-between">
        <h1 className="font-serif text-[28px] text-navy">Notifications</h1>
        <MarkAllReadButton />
      </div>
      <div className="mt-3 h-px w-full bg-sand" />
      <div className="mt-6">
        {groups.size === 0 && <p className="text-sm text-stone">No notifications yet.</p>}
        {Array.from(groups.entries()).map(([label, items]) => (
          <div key={label} className="mb-6">
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-navy/50">{label}</p>
            <div className="flex flex-col">
              {items.map((n) => (
                <div key={n.id} className="flex items-center gap-3 border-b border-stone py-3.5">
                  <span className={`h-1.5 w-1.5 flex-shrink-0 rounded-full ${n.isRead ? 'bg-transparent' : 'bg-brick'}`} />
                  <span className={`flex-1 text-sm text-navy ${n.isRead ? 'opacity-70' : ''}`}>{n.body}</span>
                  <span className="text-xs text-navy/50">
                    {new Date(n.createdAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
