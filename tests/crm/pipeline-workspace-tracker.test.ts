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

import {
  addManualClient,
  addManualClientsBulk,
  addNote,
  advanceStage,
  deleteManualClient,
  updateLeadQuality,
} from '@/lib/actions/transactions';
import {
  addChecklistItem,
  updateDocumentStatus,
  updateTransactionFinancials,
} from '@/lib/actions/transaction-workspace';
import { acceptRequest } from '@/lib/actions/requests';
import { loadDashboardData } from '@/lib/dashboard-data';
import { csvToRecords } from '@/lib/csv';
import { PIPELINE_STAGES } from '@/lib/pipeline';

describe.skipIf(!canRunLiveCrmTests)('CRM Pipeline, Clients, Workspace, Notes, Docs & Public Tracker', () => {
  const h = new CrmTestHarness('pipeline');
  let admin1: TestUser;
  let teamLead: TestUser;
  let agentA: TestUser;
  let agentB: TestUser;
  let testArea: string;

  beforeAll(async () => {
    testArea = `QA_PipeArea_${h.runId}`;
    admin1 = await h.createUser({ label: 'admin', role: 'admin', status: 'active' });
    teamLead = await h.createUser({ label: 'tl', role: 'team_lead', status: 'active' });
    agentA = await h.createUser({
      label: 'agenta',
      role: 'agent',
      status: 'active',
      teamLeadId: teamLead.id,
      coverageAreas: [testArea],
    });
    agentB = await h.createUser({
      label: 'agentb',
      role: 'agent',
      status: 'active',
      coverageAreas: [`QA_OtherArea_${h.runId}`],
    });
    activeClient = agentA.client;
  }, 30_000);

  afterAll(async () => {
    await h.cleanup();
  }, 30_000);

  // =========================================================================
  // 1. CHAINED HAPPY PATH WORKFLOWS
  // =========================================================================
  describe('Workflows: Full Deal Lifecycle, Manual Book & Team Lead Visibility', () => {
    it('WF11: Accept request -> Quality -> Note bumps last_contacted -> Financials -> Checklist -> Advance all 6 stages -> Activity Log & Public Tracker stay in sync', async () => {
      // Create & auto-assign request to Agent A
      const { data: req } = await h.admin
        .from('requests')
        .insert({
          client_name: `WF11 Buyer ${h.runId}`,
          client_email: `wf11.${h.runId}@example.test`,
          transaction_type: 'buy',
          status: 'pending_assignment',
          preferred_location: testArea,
        })
        .select('id, assigned_agent_id')
        .single();
      h.requestIds.push(req!.id as string);
      expect(req!.assigned_agent_id).toBe(agentA.id);

      activeClient = agentA.client;
      expect(await acceptRequest(req!.id as string)).toEqual({ ok: true });

      const { data: tx } = await h.admin
        .from('transactions')
        .select('id, last_contacted_at')
        .eq('request_id', req!.id)
        .single();
      const txId = tx!.id as string;

      // Update lead quality
      expect(await updateLeadQuality(txId, 'good')).toEqual({ ok: true });

      // Backdate last_contacted_at to 40 days ago (cold), then addNote should refresh it to now (hot)
      const fortyDaysAgo = new Date(Date.now() - 40 * 86_400_000).toISOString();
      await h.admin.from('transactions').update({ last_contacted_at: fortyDaysAgo }).eq('id', txId);

      expect(await addNote(txId, 'Called client, booked private viewing for Saturday.')).toEqual({ ok: true });

      const { data: afterNote } = await h.admin
        .from('transactions')
        .select('last_contacted_at, lead_quality')
        .eq('id', txId)
        .single();
      expect(afterNote?.lead_quality).toBe('good');
      expect(new Date(afterNote!.last_contacted_at).getTime()).toBeGreaterThan(Date.now() - 60_000);

      // Update financials
      expect(await updateTransactionFinancials(txId, 3_200_000, 2.5)).toEqual({ ok: true });

      // Add checklist item & toggle verified -> rejected -> pending
      expect(await addChecklistItem(txId, 'Booking Form & 2% Deposit')).toEqual({ ok: true });
      const { data: docs } = await agentA.client
        .from('documents')
        .select('id, name, stage, status')
        .eq('transaction_id', txId);
      expect(docs).toHaveLength(1);
      expect(docs![0]).toMatchObject({ name: 'Booking Form & 2% Deposit', stage: 'New Request', status: 'pending' });

      expect(await updateDocumentStatus(docs![0].id, txId, 'verified')).toEqual({ ok: true });
      expect(await updateDocumentStatus(docs![0].id, txId, 'rejected')).toEqual({ ok: true });
      expect(await updateDocumentStatus(docs![0].id, txId, 'verified')).toEqual({ ok: true });

      // Advance through EVERY stage sequentially and verify public tracker RPC matches each stage
      for (let i = 1; i < PIPELINE_STAGES.length; i++) {
        const next = PIPELINE_STAGES[i];
        expect(await advanceStage(txId, next)).toEqual({ ok: true });

        const { data: pub } = await h.anon.rpc('get_public_transaction_status', { p_id: txId });
        expect(pub?.[0]?.current_stage).toBe(next);
      }

      // Cannot advance past Closed
      expect((await advanceStage(txId, 'Closed')).ok).toBe(false);

      // Activity log contains creation + every stage move
      const { data: activity } = await agentA.client
        .from('activity_log')
        .select('event')
        .eq('entity_type', 'transaction')
        .eq('entity_id', txId);
      const events = (activity ?? []).map((a) => a.event);
      expect(events).toContain('Created — New Request');
      for (const st of PIPELINE_STAGES.slice(1)) {
        expect(events).toContain(`Moved to ${st}`);
      }
    }, 30_000);

    it('WF12 & WF13: Manual client + CSV bulk upload -> Appears in dashboard & follow-up queue -> Delete manual client', async () => {
      activeClient = agentA.client;

      // Single manual client with cold temperature + initial note + dealValue
      expect(
        await addManualClient({
          name: `Manual Cold ${h.runId}`,
          phone: '+60120001122',
          email: `manual.${h.runId}@example.test`,
          type: 'buy',
          interest: 'Pavilion Damansara Heights',
          stage: 'In Progress',
          temperature: 'cold',
          dealValue: 4_500_000,
          note: 'Initial intro note',
        }),
      ).toEqual({ ok: true });

      // Bulk CSV import
      const csv = [
        'Name,Phone,Email,Type,Interest,Stage,Temperature',
        `CSV Buyer 1 ${h.runId},+60120001123,csv1.${h.runId}@test.local,buy,KLCC,Applied,warm`,
        `CSV Buyer 2 ${h.runId},+60120001124,csv2.${h.runId}@test.local,rental,Bangsar,New Request,hot`,
        `,+60120001125,blank@test.local,buy,Ignored,New Request,hot`,
      ].join('\n');
      const parsed = csvToRecords(csv);
      const bulkRes = await addManualClientsBulk(
        parsed.map((r) => ({
          name: r.name ?? '',
          phone: r.phone,
          email: r.email,
          type: r.type,
          interest: r.interest,
          stage: r.stage,
          temperature: r.temperature,
        })),
      );
      expect(bulkRes).toEqual({ ok: true, count: 2 });

      // Verify all 3 appear in dashboard
      const dash = await loadDashboardData();
      const coldDeal = dash.deals.find((d) => d.buyer === `Manual Cold ${h.runId}`);
      expect(coldDeal).toBeTruthy();
      expect(coldDeal?.price).toBe(4_500_000);
      expect(dash.deals.some((d) => d.buyer === `CSV Buyer 1 ${h.runId}`)).toBe(true);
      expect(dash.deals.some((d) => d.buyer === `CSV Buyer 2 ${h.runId}`)).toBe(true);

      // Delete the manual client
      expect(await deleteManualClient(coldDeal!.id)).toEqual({ ok: true });
      const { data: gone } = await h.admin.from('transactions').select('id').eq('id', coldDeal!.id).maybeSingle();
      expect(gone).toBeNull();
    }, 30_000);

    it('WF15: Team Lead can view team member Agent A records but NOT unrelated Agent B records', async () => {
      activeClient = agentA.client;
      expect(await addManualClient({ name: `TL Visible ${h.runId}`, interest: 'KLCC' })).toEqual({ ok: true });
      activeClient = agentB.client;
      expect(await addManualClient({ name: `TL Hidden ${h.runId}`, interest: 'Mont Kiara' })).toEqual({ ok: true });

      const { data: tlVisibleProfiles } = await teamLead.client
        .from('profiles')
        .select('id')
        .in('id', [agentA.id, agentB.id]);
      const visibleIds = (tlVisibleProfiles ?? []).map((p) => p.id);
      expect(visibleIds).toContain(agentA.id);
      expect(visibleIds).not.toContain(agentB.id);

      const { data: tlVisibleTxs } = await teamLead.client
        .from('transactions')
        .select('client_name')
        .in('client_name', [`TL Visible ${h.runId}`, `TL Hidden ${h.runId}`]);
      const txNames = (tlVisibleTxs ?? []).map((t) => t.client_name);
      expect(txNames).toContain(`TL Visible ${h.runId}`);
      expect(txNames).not.toContain(`TL Hidden ${h.runId}`);
    });
  });

  // =========================================================================
  // 2. EDGE CASES, ISOLATION & FAILURE MODES
  // =========================================================================
  describe('Pipeline, Workspace & Cross-Agent Edge Cases', () => {
    it('Edge Case: addManualClient preserves "cold" temperature even when an initial note is provided', async () => {
      // If addManualClient inserts a note after setting backdated last_contacted_at,
      // trg_touch_last_contacted fires and resets last_contacted_at to NOW() (making a cold client hot!)
      activeClient = agentA.client;
      const name = `ColdWithNote ${h.runId}`;
      expect(
        await addManualClient({
          name,
          temperature: 'cold',
          note: 'Old lead imported with context note',
        }),
      ).toEqual({ ok: true });

      const { data: tx } = await h.admin
        .from('transactions')
        .select('last_contacted_at')
        .eq('client_name', name)
        .single();
      const daysOld = (Date.now() - new Date(tx!.last_contacted_at).getTime()) / 86_400_000;
      expect(daysOld).toBeGreaterThan(30);
    });

    it('Edge Case: addManualClient supports transaction type "property_management"', async () => {
      activeClient = agentA.client;
      const name = `Manual PM ${h.runId}`;
      expect(await addManualClient({ name, type: 'property_management', interest: 'KLCC' })).toEqual({ ok: true });

      const { data: tx } = await h.admin.from('transactions').select('type').eq('client_name', name).single();
      expect(tx?.type).toBe('property_management');
    });

    it('Edge Case: advanceStage blocks skipping stages, reversing stages, and advancing dead transactions', async () => {
      activeClient = agentA.client;
      const name = `StageRules ${h.runId}`;
      await addManualClient({ name, stage: 'Applied' });
      const { data: tx } = await h.admin.from('transactions').select('id').eq('client_name', name).single();
      const txId = tx!.id as string;

      // Skip from Applied -> In Progress
      expect(await advanceStage(txId, 'In Progress')).toEqual({
        ok: false,
        error: 'Cannot skip or reverse stages.',
      });
      // Reverse from Applied -> New Request
      expect(await advanceStage(txId, 'New Request')).toEqual({
        ok: false,
        error: 'Cannot skip or reverse stages.',
      });

      // Mark transaction dead -> advancing a dead deal should be blocked
      await h.admin.from('transactions').update({ is_dead: true }).eq('id', txId);
      const deadAdvance = await advanceStage(txId, 'Client Selected');
      expect(deadAdvance.ok).toBe(false);
    });

    it('Edge Case: Cross-Agent Isolation — Agent B cannot read, advance, edit financials/docs, update quality, or delete Agent A’s transaction', async () => {
      activeClient = agentA.client;
      const name = `AgentA Private ${h.runId}`;
      await addManualClient({ name, stage: 'New Request' });
      const { data: tx } = await h.admin.from('transactions').select('id').eq('client_name', name).single();
      const txId = tx!.id as string;
      await addChecklistItem(txId, 'Private IC Copy');
      const { data: docs } = await h.admin.from('documents').select('id').eq('transaction_id', txId);
      const docId = docs![0].id as string;

      // Switch to Agent B
      activeClient = agentB.client;

      // Read blocked by RLS
      const { data: leakedTx } = await agentB.client.from('transactions').select('id').eq('id', txId);
      expect(leakedTx).toEqual([]);

      // Stage advance, financials, checklist add/update blocked
      expect((await advanceStage(txId, 'Applied')).ok).toBe(false);
      expect((await updateTransactionFinancials(txId, 999, 5)).ok).toBe(false);
      expect((await addChecklistItem(txId, 'Injected Doc')).ok).toBe(false);
      expect((await updateDocumentStatus(docId, txId, 'verified')).ok).toBe(false);

      // Lead quality update on someone else's deal should report failure (not silent ok: true)
      const lqRes = await updateLeadQuality(txId, 'bad');
      expect(lqRes.ok).toBe(false);

      // Delete on someone else's deal should report failure (not silent ok: true)
      const delRes = await deleteManualClient(txId);
      expect(delRes.ok).toBe(false);
    }, 30_000);

    it('Edge Case (Security): Agent B cannot inject a note onto Agent A’s transaction via addNote', async () => {
      activeClient = agentA.client;
      const name = `AgentA NoteTarget ${h.runId}`;
      await addManualClient({ name, stage: 'New Request' });
      const { data: tx } = await h.admin.from('transactions').select('id').eq('client_name', name).single();
      const txId = tx!.id as string;

      activeClient = agentB.client;
      const noteRes = await addNote(txId, 'Malicious cross-agent note injection');
      const { data: injected } = await h.admin
        .from('notes')
        .select('id, author_id, body')
        .eq('transaction_id', txId)
        .eq('author_id', agentB.id);
      expect(injected ?? []).toEqual([]);
      expect(noteRes.ok).toBe(false);
    }, 30_000);

    it('Edge Case: deleteManualClient on a request-linked transaction should fail (not silently return ok: true)', async () => {
      const { data: req } = await h.admin
        .from('requests')
        .insert({
          client_name: `NonDeletable ${h.runId}`,
          client_email: `nodel.${h.runId}@example.test`,
          transaction_type: 'buy',
          status: 'pending_assignment',
          preferred_location: testArea,
        })
        .select('id')
        .single();
      h.requestIds.push(req!.id as string);

      activeClient = agentA.client;
      await acceptRequest(req!.id as string);
      const { data: tx } = await h.admin.from('transactions').select('id').eq('request_id', req!.id).single();

      const delRes = await deleteManualClient(tx!.id as string);
      // Verify row still exists in DB (RLS protects audit trail)
      const { data: stillThere } = await h.admin.from('transactions').select('id').eq('id', tx!.id).maybeSingle();
      expect(stillThere?.id).toBe(tx!.id);
      // Action should inform caller it failed rather than claiming { ok: true }
      expect(delRes.ok).toBe(false);
    });

    it('Edge Case: updateTransactionFinancials rejects NaN, negative deal value, or invalid commission rate', async () => {
      activeClient = agentA.client;
      const name = `FinEdge ${h.runId}`;
      await addManualClient({ name });
      const { data: tx } = await h.admin.from('transactions').select('id').eq('client_name', name).single();
      const txId = tx!.id as string;

      expect((await updateTransactionFinancials(txId, -500_000, 2)).ok).toBe(false);
      expect((await updateTransactionFinancials(txId, 1_000_000, -5)).ok).toBe(false);
      expect((await updateTransactionFinancials(txId, 1_000_000, 150)).ok).toBe(false);
      expect((await updateTransactionFinancials(txId, Number.NaN, 2)).ok).toBe(false);
    });

    it('Edge Case: loadDashboardData calculates commission fee accurately when commission_rate is 1% or 0.5%', async () => {
      activeClient = agentA.client;
      const name = `FeeMath ${h.runId}`;
      await addManualClient({ name, dealValue: 1_000_000 });
      const { data: tx } = await h.admin.from('transactions').select('id').eq('client_name', name).single();
      const txId = tx!.id as string;

      // FinancialsPanel stores commission_rate as percentage points (e.g. 1.0 = 1%, 0.5 = 0.5%)
      await updateTransactionFinancials(txId, 1_000_000, 1);
      const dash1 = await loadDashboardData();
      const deal1 = dash1.deals.find((d) => d.id === txId);
      // 1% of RM 1,000,000 = RM 10,000 (NOT RM 1,000,000!)
      expect(deal1?.fee).toBe(10_000);

      await updateTransactionFinancials(txId, 1_000_000, 0.5);
      const dashHalf = await loadDashboardData();
      const dealHalf = dashHalf.deals.find((d) => d.id === txId);
      // 0.5% of RM 1,000,000 = RM 5,000 (NOT RM 500,000!)
      expect(dealHalf?.fee).toBe(5_000);
    });
  });
});
