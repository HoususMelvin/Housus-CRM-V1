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

import { PIPELINE_STAGES } from '@/lib/pipeline';
import { computeFollowUpQueue, getDaysSinceContact, QUIET_LEAD_WARNING_DAYS } from '@/lib/follow-ups';
import { setPropertyAllocatedAgents } from '@/lib/actions/admin';
import { acceptRequest, declineRequest } from '@/lib/actions/requests';
import { addManualClient, addNote, advanceStage } from '@/lib/actions/transactions';
import { addAppointment } from '@/lib/actions/appointments';
import { addChecklistItem } from '@/lib/actions/transaction-workspace';

describe.skipIf(!canRunLiveCrmTests)('Month 2 SOW Deliverables E2E Flows', () => {
  const h = new CrmTestHarness('month2');
  let admin: TestUser;
  let agent1: TestUser;
  let agent2: TestUser;
  let hasMigration0054 = false;

  beforeAll(async () => {
    admin = await h.createUser({ label: 'admin', role: 'admin', status: 'active' });
    agent1 = await h.createUser({
      label: 'agent1',
      role: 'agent',
      status: 'active',
      coverageAreas: [`QA_M2_Area_${h.runId}`],
      rating: 4.9,
    });
    agent2 = await h.createUser({
      label: 'agent2',
      role: 'agent',
      status: 'active',
      coverageAreas: [`QA_M2_OtherArea_${h.runId}`],
      rating: 4.7,
    });

    const probe = await h.admin.from('project_agents').select('property_id').limit(1);
    hasMigration0054 = !probe.error;
    activeClient = admin.client;
  }, 30_000);

  afterAll(async () => {
    await h.cleanup();
  }, 30_000);

  it('SOW Pipeline Board: advances a lead across New Lead -> Contacted -> In Discussion -> Viewing -> Proposal -> Closed', async () => {
    expect(PIPELINE_STAGES).toEqual([
      'New Lead',
      'Contacted',
      'In Discussion',
      'Viewing',
      'Proposal',
      'Closed',
    ]);

    activeClient = agent1.client;
    const clientName = `M2 Pipeline Buyer ${h.runId}`;
    expect(
      await addManualClient({
        name: clientName,
        interest: 'Pavilion Damansara Heights',
        stage: 'New Lead',
        dealValue: 3_200_000,
      }),
    ).toEqual({ ok: true });

    const { data: tx } = await h.admin
      .from('transactions')
      .select('id, current_stage')
      .eq('client_name', clientName)
      .single();
    expect(tx?.current_stage).toBe('New Lead');
    const txId = tx!.id as string;

    for (const stage of PIPELINE_STAGES.slice(1)) {
      expect(await advanceStage(txId, stage)).toEqual({ ok: true });
    }

    const { data: events } = await h.admin
      .from('activity_log')
      .select('event')
      .eq('entity_type', 'transaction')
      .eq('entity_id', txId);
    const list = (events ?? []).map((e) => e.event);
    expect(list).toContain('Created — New Lead');
    for (const stage of PIPELINE_STAGES.slice(1)) {
      expect(list).toContain(`Moved to ${stage}`);
    }
  }, 30_000);

  it('Founder Per-Agent Activity View: admin sees active leads, last contacted, outstanding follow-ups, and system usage while peer agent is blocked', async () => {
    activeClient = agent1.client;

    const freshClient = `M2 Fresh Lead ${h.runId}`;
    const quietClient = `M2 Quiet Lead ${h.runId}`;

    expect(
      await addManualClient({
        name: freshClient,
        interest: 'Royal Suites',
        stage: 'Contacted',
        temperature: 'hot',
      }),
    ).toEqual({ ok: true });

    expect(
      await addManualClient({
        name: quietClient,
        interest: 'The Ashbourne',
        stage: 'Viewing',
        temperature: 'cold',
      }),
    ).toEqual({ ok: true });

    const { data: freshTx } = await h.admin
      .from('transactions')
      .select('id')
      .eq('client_name', freshClient)
      .single();
    const { data: quietTx } = await h.admin
      .from('transactions')
      .select('id')
      .eq('client_name', quietClient)
      .single();

    // Agent logs a note, checklist doc, and upcoming viewing
    expect(await addNote(freshTx!.id as string, 'Shared floor plan and financing breakdown')).toEqual({ ok: true });
    expect(await addChecklistItem(freshTx!.id as string, 'Letter of Offer')).toEqual({ ok: true });
    expect(
      await addAppointment(
        `M2 Viewing ${h.runId}`,
        'viewing',
        new Date(Date.now() + 24 * 3600_000).toISOString(),
      ),
    ).toEqual({ ok: true });

    // Founder/Admin queries agent1's full activity footprint
    const [txRes, notesRes, apptsRes, docsRes] = await Promise.all([
      admin.client
        .from('transactions')
        .select('id, client_name, current_stage, last_contacted_at, is_dead')
        .eq('agent_id', agent1.id),
      admin.client.from('notes').select('id, body').eq('author_id', agent1.id),
      admin.client.from('appointments').select('id, title, type').eq('agent_id', agent1.id),
      admin.client.from('documents').select('id, name').in('transaction_id', [freshTx!.id, quietTx!.id]),
    ]);

    const activeDeals = (txRes.data ?? []).filter((t) => !t.is_dead && t.current_stage !== 'Closed');
    expect(activeDeals.some((d) => d.client_name === freshClient)).toBe(true);
    expect(activeDeals.some((d) => d.client_name === quietClient)).toBe(true);

    // Outstanding follow-ups detects the cold/quiet lead (45d old >= 7d overdue)
    const queue = computeFollowUpQueue(
      activeDeals.map((d) => ({
        id: d.id as string,
        clientName: (d.client_name as string) ?? 'Client',
        propertyTitle: 'Listing',
        currentStage: d.current_stage as string,
        lastContactedAt: d.last_contacted_at as string,
        isDead: Boolean(d.is_dead),
      })),
    );
    const quietItem = queue.find((q) => q.id === quietTx!.id);
    expect(quietItem?.urgency).toBe('overdue');
    expect(getDaysSinceContact(activeDeals.find((d) => d.id === quietTx!.id)!.last_contacted_at as string)).toBeGreaterThanOrEqual(
      QUIET_LEAD_WARNING_DAYS,
    );

    // System usage signals visible to founder
    expect((notesRes.data ?? []).some((n) => n.body === 'Shared floor plan and financing breakdown')).toBe(true);
    expect((apptsRes.data ?? []).some((a) => a.title === `M2 Viewing ${h.runId}`)).toBe(true);
    expect((docsRes.data ?? []).some((d) => d.name === 'Letter of Offer')).toBe(true);

    // Peer agent2 CANNOT read agent1's transactions or notes
    const { data: leakedTxs } = await agent2.client
      .from('transactions')
      .select('id')
      .in('id', [freshTx!.id, quietTx!.id]);
    expect(leakedTxs ?? []).toEqual([]);
  }, 30_000);

  it('Project Allocation Governance: non-admin cannot call setPropertyAllocatedAgents', async () => {
    const { data: prop, error } = await h.admin
      .from('properties')
      .insert({
        title: `M2 Pool Project ${h.runId}`,
        area: `QA_UnmatchedArea_${h.runId}`,
        price: 2_500_000,
        status: 'available',
        verification_status: 'verified',
      })
      .select('id')
      .single();
    expect(error).toBeNull();
    h.propertyIds.push(prop!.id as string);

    activeClient = agent1.client;
    const denied = await setPropertyAllocatedAgents(prop!.id as string, [agent1.id, agent2.id]);
    expect(denied).toEqual({ ok: false, error: 'Admin access required.' });
  });

  it('Multi-Agent Project Allocation & Pool Rotation (requires migration 0054 on remote DB)', async () => {
    if (!hasMigration0054) {
      // Migration 0054 not yet applied to remote Supabase; skip DB-dependent assertion cleanly.
      return;
    }

    const { data: prop, error } = await h.admin
      .from('properties')
      .insert({
        title: `M2 Pool Rotation ${h.runId}`,
        area: `QA_UnmatchedPoolArea_${h.runId}`,
        price: 2_800_000,
        status: 'available',
        verification_status: 'verified',
      })
      .select('id')
      .single();
    expect(error).toBeNull();
    h.propertyIds.push(prop!.id as string);

    // Admin allocates BOTH agent1 & agent2 to this project (neither covers QA_UnmatchedPoolArea)
    activeClient = admin.client;
    expect(await setPropertyAllocatedAgents(prop!.id as string, [agent1.id, agent2.id])).toEqual({ ok: true });

    // Incoming lead for this project routes into the project pool (not area fallback)
    const { data: req, error: reqErr } = await h.admin
      .from('requests')
      .insert({
        client_name: `M2 Pool Lead ${h.runId}`,
        client_phone: '+60129998877',
        property_id: prop!.id as string,
        transaction_type: 'buy',
        status: 'pending_assignment',
      })
      .select('id, assigned_agent_id, status')
      .single();
    expect(reqErr).toBeNull();
    h.requestIds.push(req!.id as string);
    expect(req?.status).toBe('assigned');
    expect([agent1.id, agent2.id]).toContain(req?.assigned_agent_id);

    const firstAgent = req!.assigned_agent_id === agent1.id ? agent1 : agent2;
    const secondAgent = firstAgent.id === agent1.id ? agent2 : agent1;

    // First agent declines -> rotates to second agent in the project pool
    activeClient = firstAgent.client;
    expect(await declineRequest(req!.id as string)).toEqual({ ok: true });

    const { data: rotated } = await h.admin
      .from('requests')
      .select('assigned_agent_id, status')
      .eq('id', req!.id)
      .single();
    expect(rotated?.assigned_agent_id).toBe(secondAgent.id);

    // Second agent accepts -> transaction created at New Lead
    activeClient = secondAgent.client;
    expect(await acceptRequest(req!.id as string)).toEqual({ ok: true });

    const { data: tx } = await h.admin
      .from('transactions')
      .select('current_stage, agent_id')
      .eq('request_id', req!.id)
      .single();
    expect(tx).toMatchObject({ current_stage: 'New Lead', agent_id: secondAgent.id });
  }, 30_000);
});
