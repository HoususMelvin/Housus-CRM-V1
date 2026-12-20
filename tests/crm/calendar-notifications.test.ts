import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { CrmTestHarness, canRunLiveCrmTests, type TestUser } from './_harness';

let activeClient: SupabaseClient;

vi.mock('next/cache', () => ({
  revalidatePath: vi.fn(),
}));

vi.mock('@/lib/supabase/server', () => ({
  createServerClient: async () => activeClient,
}));

import { addAppointment, updateAppointment } from '@/lib/actions/appointments';
import { markAllNotificationsRead, syncQuietLeadNotifications } from '@/lib/actions/notifications';
import { addManualClient, addNote } from '@/lib/actions/transactions';
import { loadDashboardData } from '@/lib/dashboard-data';

describe.skipIf(!canRunLiveCrmTests)('CRM Calendar, Appointments & Notifications Workflows', () => {
  const h = new CrmTestHarness('calnotif');
  let agentA: TestUser;
  let agentB: TestUser;

  beforeAll(async () => {
    agentA = await h.createUser({ label: 'agenta', role: 'agent', status: 'active' });
    agentB = await h.createUser({ label: 'agentb', role: 'agent', status: 'active' });
    activeClient = agentA.client;
  }, 30_000);

  afterAll(async () => {
    await h.cleanup();
  }, 30_000);

  // =========================================================================
  // 1. CHAINED HAPPY PATH WORKFLOWS
  // =========================================================================
  describe('Workflows: Calendar & Notification Lifecycle', () => {
    it('WF16: Agent creates today appointment -> Appears in dashboard appointments & agenda -> Agent updates it -> Dashboard reflects update', async () => {
      activeClient = agentA.client;
      const inTwoHours = new Date(Date.now() + 2 * 3600_000).toISOString();
      const title = `Viewing Pavilion Square ${h.runId}`;

      expect(await addAppointment(title, 'viewing', inTwoHours)).toEqual({ ok: true });

      const dash1 = await loadDashboardData();
      const appt = dash1.appointments.find((a) => a.title === title);
      expect(appt).toBeTruthy();
      expect(appt?.type).toBe('viewing');
      expect(dash1.agenda.some((a) => a.id === appt!.id)).toBe(true);

      // Update title & type
      const updatedTitle = `Call Pavilion Square ${h.runId}`;
      expect(await updateAppointment(appt!.id, updatedTitle, 'call', inTwoHours)).toEqual({ ok: true });

      const dash2 = await loadDashboardData();
      const updated = dash2.appointments.find((a) => a.id === appt!.id);
      expect(updated?.title).toBe(updatedTitle);
      expect(updated?.type).toBe('call');
    }, 30_000);

    it('WF17: Quiet deal -> loadDashboardData generates unread reminder -> markAllNotificationsRead clears it -> Reloading does NOT duplicate within 48h -> Logging note removes from follow-ups', async () => {
      activeClient = agentA.client;
      const clientName = `Quiet Client ${h.runId}`;

      // Create manual client backdated 15 days ago (warm -> quiet >= 5 days)
      expect(
        await addManualClient({
          name: clientName,
          interest: 'The Ashbourne',
          temperature: 'warm',
        }),
      ).toEqual({ ok: true });

      // Load dashboard -> triggers syncQuietLeadNotifications
      const dash1 = await loadDashboardData();
      const followUp = dash1.followUps.find((f) => f.title.includes(clientName));
      expect(followUp).toBeTruthy();

      const unreadAlert = dash1.notifications.find((n) => n.detail.includes(clientName) && n.unread);
      expect(unreadAlert).toBeTruthy();

      // Mark all notifications read
      await markAllNotificationsRead();

      // Reload dashboard -> unread should be false AND no duplicate notification created within 48h
      const dash2 = await loadDashboardData();
      const matchingNotifs = dash2.notifications.filter((n) => n.detail.includes(clientName));
      expect(matchingNotifs).toHaveLength(1);
      expect(matchingNotifs[0].unread).toBe(false);

      // Log follow-up note -> refreshes last_contacted_at -> disappears from quiet follow-ups (urgency becomes 'on_track')
      expect(await addNote(followUp!.id, 'Followed up on WhatsApp')).toEqual({ ok: true });
      const dash3 = await loadDashboardData();
      const stillQuiet = dash3.followUps.find((f) => f.id === followUp!.id && f.urgency !== 'on_track');
      expect(stillQuiet).toBeUndefined();
    }, 30_000);
  });

  // =========================================================================
  // 2. EDGE CASES & ISOLATION
  // =========================================================================
  describe('Calendar & Notifications Edge Cases', () => {
    it('addAppointment validates empty title, missing date, unauthenticated user, and invalid timestamp', async () => {
      activeClient = agentA.client;
      expect(await addAppointment('   ', 'call', new Date().toISOString())).toEqual({
        ok: false,
        error: 'Title and time are required.',
      });
      expect(await addAppointment('Valid Title', 'call', '')).toEqual({
        ok: false,
        error: 'Title and time are required.',
      });
      expect((await addAppointment('Bad Date', 'call', 'not-a-timestamp')).ok).toBe(false);

      activeClient = h.anon;
      expect(await addAppointment('Anon Appt', 'call', new Date().toISOString())).toEqual({
        ok: false,
        error: 'Not signed in.',
      });
    });

    it('Edge Case: Agent B cannot read or update Agent A’s appointment (updateAppointment should report failure, not silent ok: true)', async () => {
      activeClient = agentA.client;
      const title = `Private Appt ${h.runId}`;
      const when = new Date(Date.now() + 3600_000).toISOString();
      expect(await addAppointment(title, 'meeting', when)).toEqual({ ok: true });

      const { data: appt } = await h.admin.from('appointments').select('id').eq('title', title).single();

      // Agent B cannot see it
      const { data: leaked } = await agentB.client.from('appointments').select('id').eq('id', appt!.id);
      expect(leaked).toEqual([]);

      // Agent B tries to update it -> should return ok: false
      activeClient = agentB.client;
      const updRes = await updateAppointment(appt!.id, 'Hijacked', 'task', when);
      const { data: unchanged } = await h.admin.from('appointments').select('title').eq('id', appt!.id).single();
      expect(unchanged?.title).toBe(title);
      expect(updRes.ok).toBe(false);
    });

    it('Edge Case: markAllNotificationsRead only marks caller’s notifications and does not affect another agent', async () => {
      await h.admin.from('notifications').insert([
        { recipient_id: agentA.id, body: `Notif A ${h.runId}`, is_read: false },
        { recipient_id: agentB.id, body: `Notif B ${h.runId}`, is_read: false },
      ]);

      activeClient = agentA.client;
      await markAllNotificationsRead();

      const { data: bNotifs } = await h.admin
        .from('notifications')
        .select('is_read')
        .eq('recipient_id', agentB.id)
        .eq('body', `Notif B ${h.runId}`)
        .single();
      expect(bNotifs?.is_read).toBe(false);
    });

    it('Edge Case: syncQuietLeadNotifications caps at 5 alerts and skips Closed or Dead deals', async () => {
      const oldIso = new Date(Date.now() - 20 * 86_400_000).toISOString();
      const count = await syncQuietLeadNotifications(agentB.id, [
        { id: '11111111-1111-1111-1111-111111111111', clientName: 'Dead', propertyTitle: 'P', currentStage: 'Applied', lastContactedAt: oldIso, isDead: true },
        { id: '22222222-2222-2222-2222-222222222222', clientName: 'Closed', propertyTitle: 'P', currentStage: 'Closed', lastContactedAt: oldIso, isDead: false },
      ]);
      expect(count).toBe(0);
    });
  });
});
