'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@supabase/supabase-js';
import { createServerClient } from '@/lib/supabase/server';
import { findQuietLeadsForNotification, type FollowUpSourceTransaction } from '@/lib/follow-ups';

export async function markAllNotificationsRead(): Promise<void> {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('recipient_id', user.id)
    .eq('is_read', false);
  revalidatePath('/dashboard/notifications');
}

/**
 * Idempotently generate in-app notifications for quiet/overdue active leads
 * (5+ days without contact) when no reminder was sent for that client in the last 48 hours.
 */
export async function syncQuietLeadNotifications(
  agentId: string,
  transactions: FollowUpSourceTransaction[],
): Promise<number> {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!serviceKey || !supabaseUrl) return 0;

  const quietLeads = findQuietLeadsForNotification(transactions, new Date(), 5).slice(0, 5);
  if (quietLeads.length === 0) return 0;

  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
  const cutoffIso = new Date(Date.now() - 48 * 3_600_000).toISOString();

  const { data: recentNotifs } = await admin
    .from('notifications')
    .select('body')
    .eq('recipient_id', agentId)
    .gte('created_at', cutoffIso);

  const recentBodies = (recentNotifs ?? []).map((n) => String(n.body ?? ''));
  const toInsert: { recipient_id: string; body: string }[] = [];

  for (const lead of quietLeads) {
    const marker = `[deal:${lead.id.slice(0, 8)}]`;
    if (recentBodies.some((b) => b.includes(marker))) continue;

    toInsert.push({
      recipient_id: agentId,
      body: `Follow-up due — ${lead.clientName} (${lead.propertyTitle}) has been quiet for ${lead.daysSinceContact} days ${marker}`,
    });
  }

  if (toInsert.length === 0) return 0;

  const { error } = await admin.from('notifications').insert(toInsert);
  if (error) return 0;
  return toInsert.length;
}
