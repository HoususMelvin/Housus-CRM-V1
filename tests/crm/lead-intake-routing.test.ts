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

import { submitLead } from '@/lib/actions/leads';
import { acceptRequest, declineRequest } from '@/lib/actions/requests';
import { assignPendingRequest, updateAgentRoleOrStatus } from '@/lib/actions/admin';
import { loadDashboardData } from '@/lib/dashboard-data';
import { upsertClient } from '@/lib/supabase/website-api';

describe.skipIf(!canRunLiveCrmTests)('CRM Lead Intake, Routing, SLA & Accept/Decline Workflows', () => {
  const h = new CrmTestHarness('routing');
  let admin1: TestUser;
  let agentA: TestUser;
  let agentB: TestUser;
  let unassignedAgent: TestUser;
  let testArea: string;

  beforeAll(async () => {
    testArea = `QA_RouteArea_${h.runId}`;
    admin1 = await h.createUser({ label: 'admin', role: 'admin', status: 'active' });
    agentA = await h.createUser({
      label: 'agenta',
      role: 'agent',
      status: 'active',
      coverageAreas: [testArea],
      specialties: ['Residential'],
    });
    agentB = await h.createUser({
      label: 'agentb',
      role: 'agent',
      status: 'active',
      coverageAreas: [testArea],
      specialties: ['Residential'],
    });
    unassignedAgent = await h.createUser({
      label: 'unassigned',
      role: 'agent',
      status: 'unassigned',
      coverageAreas: [testArea],
    });
    activeClient = admin1.client;
  }, 30_000);

  afterAll(async () => {
    await h.cleanup();
  }, 30_000);

  // =========================================================================
  // 1. CHAINED HAPPY PATH WORKFLOWS
  // =========================================================================
  describe('Workflows: Lead Submission -> Auto-Assign -> Accept/Decline -> Pipeline', () => {
    it('WF5: Public submitLead -> Auto-assigned to active area agent -> Agent accepts -> Transaction + Activity log created -> Visible in dashboard', async () => {
      const leadEmail = `lead.wf5.${h.runId}@example.test`;
      const leadName = `Lead WF5 ${h.runId}`;
      const fd = new FormData();
      fd.set('name', leadName);
      fd.set('email', leadEmail);
      fd.set('phone', '+60123334444');
      fd.set('transactionType', 'rent'); // should normalize to 'rental'
      fd.set('preferredLocation', testArea);
      fd.set('budgetRange', 'RM 8,000/mo');
      fd.set('message', 'Looking for a 3-bed unit.');

      const subRes = await submitLead(fd);
      expect(subRes).toEqual({ ok: true });

      const { data: req } = await h.admin
        .from('requests')
        .select('id, status, assigned_agent_id, transaction_type, message, sla_deadline')
        .eq('client_email', leadEmail)
        .single();
      expect(req).toBeTruthy();
      h.requestIds.push(req!.id as string);

      expect(req!.status).toBe('assigned');
      expect([agentA.id, agentB.id]).toContain(req!.assigned_agent_id);
      expect(req!.assigned_agent_id).not.toBe(unassignedAgent.id);
      expect(req!.transaction_type).toBe('rental');
      expect(req!.message).toBe('Looking for a 3-bed unit.');
      expect(req!.sla_deadline).toBeTruthy();

      // Assigned agent logs in, sees request in dashboard, and accepts it
      const assignedUser = req!.assigned_agent_id === agentA.id ? agentA : agentB;
      activeClient = assignedUser.client;

      const dashBefore = await loadDashboardData();
      expect(dashBefore.requests.some((r) => r.id === req!.id && r.status === 'Assigned')).toBe(true);

      const accRes = await acceptRequest(req!.id as string);
      expect(accRes).toEqual({ ok: true });

      // Verify request became 'selected' and transaction + activity_log were created
      const { data: reqAfter } = await h.admin
        .from('requests')
        .select('status')
        .eq('id', req!.id)
        .single();
      expect(reqAfter?.status).toBe('selected');

      const { data: tx } = await h.admin
        .from('transactions')
        .select('id, current_stage, type, agent_id')
        .eq('request_id', req!.id)
        .single();
      expect(tx).toMatchObject({
        current_stage: 'New Request',
        type: 'rental',
        agent_id: assignedUser.id,
      });

      const { data: act } = await h.admin
        .from('activity_log')
        .select('event')
        .eq('entity_type', 'transaction')
        .eq('entity_id', tx!.id);
      expect((act ?? []).some((a) => a.event === 'Created — New Request')).toBe(true);

      const dashAfter = await loadDashboardData();
      expect(dashAfter.deals.some((d) => d.id === tx!.id && d.buyer === leadName)).toBe(true);
    }, 30_000);

    it('WF7: Decline rotates Agent 1 -> Agent 2 -> Exhausted (pending_assignment + Admin alert) -> Admin assigns -> Agent accepts', async () => {
      const { data: req, error } = await h.admin
        .from('requests')
        .insert({
          client_name: `WF7 Client ${h.runId}`,
          client_email: `wf7.${h.runId}@example.test`,
          client_phone: '+60125550001',
          transaction_type: 'buy',
          status: 'pending_assignment',
          preferred_location: testArea,
        })
        .select('id, assigned_agent_id, status')
        .single();
      expect(error).toBeNull();
      h.requestIds.push(req!.id as string);

      const firstAgentId = req!.assigned_agent_id as string;
      const firstAgent = firstAgentId === agentA.id ? agentA : agentB;
      const secondAgent = firstAgentId === agentA.id ? agentB : agentA;

      // Agent 1 declines -> should rotate to Agent 2
      activeClient = firstAgent.client;
      expect(await declineRequest(req!.id as string)).toEqual({ ok: true });

      const { data: afterDecline1 } = await h.admin
        .from('requests')
        .select('assigned_agent_id, status')
        .eq('id', req!.id)
        .single();
      expect(afterDecline1?.assigned_agent_id).toBe(secondAgent.id);
      expect(afterDecline1?.status).toBe('assigned');

      // Agent 2 also declines -> no agents left -> pending_assignment + admin notified
      activeClient = secondAgent.client;
      expect(await declineRequest(req!.id as string)).toEqual({ ok: true });

      const { data: afterDecline2 } = await h.admin
        .from('requests')
        .select('assigned_agent_id, status, sla_deadline')
        .eq('id', req!.id)
        .single();
      expect(afterDecline2?.assigned_agent_id).toBeNull();
      expect(afterDecline2?.status).toBe('pending_assignment');
      expect(afterDecline2?.sla_deadline).toBeNull();

      const { data: adminNotifs } = await h.admin
        .from('notifications')
        .select('id, body')
        .eq('recipient_id', admin1.id)
        .ilike('body', `%WF7 Client ${h.runId}%`);
      expect((adminNotifs ?? []).length).toBeGreaterThan(0);

      // Admin manually assigns back to Agent 1
      activeClient = admin1.client;
      expect(await assignPendingRequest(req!.id as string, firstAgent.id)).toEqual({ ok: true });

      // Agent 1 now accepts
      activeClient = firstAgent.client;
      expect(await acceptRequest(req!.id as string)).toEqual({ ok: true });
    }, 30_000);

    it('WF10: Repeat client anti-poaching routes back to active agent, but reroutes if that agent becomes unassigned', async () => {
      const phone = h.uniquePhone(81);
      const clientId = await upsertClient({
        name: `WF10 Repeat ${h.runId}`,
        phone,
        email: `wf10.${h.runId}@example.test`,
        source: 'website_contact',
      });
      expect(clientId).toBeTruthy();
      h.clientIds.push(clientId!);

      // Request 1 -> auto-assigned to either agentA or agentB
      const { data: r1 } = await h.admin
        .from('requests')
        .insert({
          client_id: clientId,
          client_name: `WF10 Repeat ${h.runId}`,
          client_phone: phone,
          transaction_type: 'buy',
          status: 'pending_assignment',
          preferred_location: testArea,
        })
        .select('id, assigned_agent_id')
        .single();
      h.requestIds.push(r1!.id as string);
      const firstId = r1!.assigned_agent_id as string;

      // Request 2 in a totally different area -> anti-poaching routes to SAME agent
      const { data: r2 } = await h.admin
        .from('requests')
        .insert({
          client_id: clientId,
          client_name: `WF10 Repeat ${h.runId}`,
          client_phone: phone,
          transaction_type: 'sell',
          status: 'pending_assignment',
          preferred_location: 'Unmatched_Other_Area_XYZ',
        })
        .select('id, assigned_agent_id')
        .single();
      h.requestIds.push(r2!.id as string);
      expect(r2!.assigned_agent_id).toBe(firstId);

      // Now deactivate firstId -> Request 3 in testArea must route to the OTHER active agent
      activeClient = admin1.client;
      expect(await updateAgentRoleOrStatus(firstId, 'agent', 'unassigned')).toEqual({ ok: true });
      try {
        const { data: r3 } = await h.admin
          .from('requests')
          .insert({
            client_id: clientId,
            client_name: `WF10 Repeat ${h.runId}`,
            client_phone: phone,
            transaction_type: 'buy',
            status: 'pending_assignment',
            preferred_location: testArea,
          })
          .select('id, assigned_agent_id')
          .single();
        h.requestIds.push(r3!.id as string);
        expect(r3!.assigned_agent_id).not.toBe(firstId);
        expect(r3!.assigned_agent_id).toBe(firstId === agentA.id ? agentB.id : agentA.id);
      } finally {
        await updateAgentRoleOrStatus(firstId, 'agent', 'active');
      }
    }, 30_000);
  });

  // =========================================================================
  // 2. EDGE CASES & FAILURE MODES
  // =========================================================================
  describe('Lead Intake, Routing & Accept/Decline Edge Cases', () => {
    it('WF6 Edge Case: Agent accepts a General Enquiry (transaction_type = NULL) assigned by Admin', async () => {
      const { data: req, error } = await h.admin
        .from('requests')
        .insert({
          client_name: `WF6 General ${h.runId}`,
          client_email: `wf6.${h.runId}@example.test`,
          client_phone: '+60125550006',
          transaction_type: null,
          status: 'pending_assignment',
          preferred_location: `NoMatch_${h.runId}`,
        })
        .select('id')
        .single();
      expect(error).toBeNull();
      h.requestIds.push(req!.id as string);

      activeClient = admin1.client;
      expect(await assignPendingRequest(req!.id as string, agentA.id)).toEqual({ ok: true });

      // Agent clicks Accept on this general enquiry — should succeed and create a transaction!
      activeClient = agentA.client;
      const accRes = await acceptRequest(req!.id as string);
      expect(accRes).toEqual({ ok: true });
    });

    it('Edge Case: Double-accepting the same request must NOT create duplicate transactions', async () => {
      const { data: req } = await h.admin
        .from('requests')
        .insert({
          client_name: `DoubleAccept ${h.runId}`,
          client_email: `dbl.${h.runId}@example.test`,
          transaction_type: 'buy',
          status: 'pending_assignment',
          preferred_location: testArea,
        })
        .select('id, assigned_agent_id')
        .single();
      h.requestIds.push(req!.id as string);

      const owner = req!.assigned_agent_id === agentA.id ? agentA : agentB;
      activeClient = owner.client;

      const first = await acceptRequest(req!.id as string);
      expect(first).toEqual({ ok: true });

      // Calling acceptRequest a second time on an already-selected request should be rejected (or idempotent without duplicate tx)
      const second = await acceptRequest(req!.id as string);
      const { data: txs } = await h.admin.from('transactions').select('id').eq('request_id', req!.id);
      expect((txs ?? []).length).toBe(1);
      expect(second.ok).toBe(false);
    });

    it('Edge Case: Unassigned agent cannot accept or decline another agent’s request', async () => {
      const { data: req } = await h.admin
        .from('requests')
        .insert({
          client_name: `StealReq ${h.runId}`,
          client_email: `steal.${h.runId}@example.test`,
          transaction_type: 'buy',
          status: 'pending_assignment',
          preferred_location: testArea,
        })
        .select('id, assigned_agent_id')
        .single();
      h.requestIds.push(req!.id as string);

      const other = req!.assigned_agent_id === agentA.id ? agentB : agentA;
      activeClient = other.client;

      expect((await acceptRequest(req!.id as string)).ok).toBe(false);
      expect((await declineRequest(req!.id as string)).ok).toBe(false);
    });

    it('Edge Case: submitLead handles transactionType = "general" or "property_management"', async () => {
      const fdPm = new FormData();
      fdPm.set('name', `PM Lead ${h.runId}`);
      fdPm.set('email', `pm.${h.runId}@example.test`);
      fdPm.set('transactionType', 'property_management');
      fdPm.set('preferredLocation', testArea);
      const pmRes = await submitLead(fdPm);
      expect(pmRes).toEqual({ ok: true });

      const { data: pmReq } = await h.admin
        .from('requests')
        .select('id')
        .eq('client_email', `pm.${h.runId}@example.test`)
        .maybeSingle();
      if (pmReq?.id) h.requestIds.push(pmReq.id as string);

      const fdGen = new FormData();
      fdGen.set('name', `Gen Lead ${h.runId}`);
      fdGen.set('email', `gen.${h.runId}@example.test`);
      fdGen.set('transactionType', 'general');
      fdGen.set('preferredLocation', `NoMatch_${h.runId}`);
      const genRes = await submitLead(fdGen);
      expect(genRes).toEqual({ ok: true });

      const { data: genReq } = await h.admin
        .from('requests')
        .select('id')
        .eq('client_email', `gen.${h.runId}@example.test`)
        .maybeSingle();
      if (genReq?.id) h.requestIds.push(genReq.id as string);
    });

    it('Edge Case: assignPendingRequest rejects non-existent requestId', async () => {
      activeClient = admin1.client;
      const missingRes = await assignPendingRequest('00000000-0000-0000-0000-000000000000', agentA.id);
      expect(missingRes.ok).toBe(false);
    });

    it('Edge Case: assignPendingRequest rejects assigning a lead to an unassigned/inactive agent', async () => {
      activeClient = admin1.client;
      const { data: req } = await h.admin
        .from('requests')
        .insert({
          client_name: `AssignInactive ${h.runId}`,
          client_email: `inactive.${h.runId}@example.test`,
          transaction_type: 'buy',
          status: 'pending_assignment',
          preferred_location: `NoMatch_${h.runId}`,
        })
        .select('id')
        .single();
      h.requestIds.push(req!.id as string);

      const badAgentRes = await assignPendingRequest(req!.id as string, unassignedAgent.id);
      expect(badAgentRes.ok).toBe(false);
    });

    it('Edge Case: assignPendingRequest rejects non-admin callers', async () => {
      activeClient = agentA.client;
      const res = await assignPendingRequest('00000000-0000-0000-0000-000000000000', agentA.id);
      expect(res.ok).toBe(false);
    });
  });
});
