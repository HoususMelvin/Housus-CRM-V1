import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  findPropertyIdBySlug,
  findRecentDuplicateRequest,
  upsertClient,
} from '@/lib/supabase/website-api';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const canRunFlows = Boolean(url && anonKey && serviceKey);

describe.skipIf(!canRunFlows)('Full Lifecycle Flows (Live Supabase — self-cleaning)', () => {
  let admin: SupabaseClient;
  let anon: SupabaseClient;

  const runStartIso = new Date().toISOString();
  const suffix = String(Date.now()).slice(-7);
  const createdRequestIds: string[] = [];
  const createdTransactionIds: string[] = [];
  const createdClientIds: string[] = [];
  const createdPropertyIds: string[] = [];
  const initialAssignmentCounts = new Map<string, number>();

  let activeProfiles: Array<{ id: string; role: string; name: string; email: string }> = [];
  let adminProfileId = '';
  let activeAgentIds: string[] = [];

  beforeAll(async () => {
    admin = createClient(url!, serviceKey!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    anon = createClient(url!, anonKey!);

    const { data: profs, error } = await admin
      .from('profiles')
      .select('id, role, name, email, status')
      .eq('status', 'active');
    if (error) throw error;

    activeProfiles = (profs ?? []) as Array<{ id: string; role: string; name: string; email: string }>;
    adminProfileId = activeProfiles.find((p) => p.role === 'admin')?.id ?? '';
    activeAgentIds = activeProfiles.map((p) => p.id);

    const { data: details } = await admin
      .from('agent_details')
      .select('profile_id, assignments_count')
      .in('profile_id', activeAgentIds);
    for (const d of details ?? []) {
      initialAssignmentCounts.set(d.profile_id as string, d.assignments_count as number);
    }
  });

  afterAll(async () => {
    if (!admin) return;
    // Clean up in FK-safe order
    if (createdTransactionIds.length > 0) {
      await admin.from('transactions').delete().in('id', createdTransactionIds);
    }
    if (createdRequestIds.length > 0) {
      await admin.from('request_agent_history').delete().in('request_id', createdRequestIds);
      await admin.from('requests').delete().in('id', createdRequestIds);
    }
    if (createdPropertyIds.length > 0) {
      await admin.from('properties').delete().in('id', createdPropertyIds);
    }
    if (createdClientIds.length > 0) {
      await admin.from('clients').delete().in('id', createdClientIds);
    }
    // Clean up notifications generated during this test run for test leads
    await admin
      .from('notifications')
      .delete()
      .gte('created_at', runStartIso)
      .or(`body.ilike.%E2E_%,body.ilike.%Mars Colony%,body.ilike.%Bukit Bintang%,body.ilike.%U-Thant%`);

    // Restore original assignments_count so tests don't skew round-robin fairness
    for (const [profileId, count] of Array.from(initialAssignmentCounts.entries())) {
      await admin.from('agent_details').update({ assignments_count: count }).eq('profile_id', profileId);
    }
  });

  it('Flow 1: Buyer enquiry links seeded property, upserts client, auto-assigns active agent, and notifies them', async () => {
    const phone = `0199${suffix}`;
    const clientId = await upsertClient({
      name: `E2E_Buyer_${suffix}`,
      phone,
      email: `e2e.buyer.${suffix}@example.test`,
      source: 'website_property',
    });
    expect(clientId).toBeTruthy();
    createdClientIds.push(clientId!);

    const propId = await findPropertyIdBySlug('pavilion-square-luxury-residences');
    expect(propId).toBeTruthy();

    const { data: req, error } = await admin
      .from('requests')
      .insert({
        client_id: clientId,
        client_name: `E2E_Buyer_${suffix}`,
        client_email: `e2e.buyer.${suffix}@example.test`,
        client_phone: phone,
        property_id: propId,
        transaction_type: 'buy',
        status: 'pending_assignment',
        preferred_location: 'Bukit Bintang',
        message: 'E2E happy path test',
      })
      .select('id, status, assigned_agent_id, sla_deadline, property_id, client_id')
      .single();

    expect(error).toBeNull();
    expect(req).toBeTruthy();
    createdRequestIds.push(req!.id as string);

    expect(req!.status).toBe('assigned');
    expect(req!.assigned_agent_id).toBeTruthy();
    expect(activeAgentIds).toContain(req!.assigned_agent_id);
    expect(req!.sla_deadline).toBeTruthy();

    // Dedup helper immediately detects this recent request (Edge Case #5)
    const dup = await findRecentDuplicateRequest({
      clientId: clientId!,
      propertyId: propId,
      transactionType: 'buy',
      windowMinutes: 2,
    });
    expect(dup?.id).toBe(req!.id);

    // Notification was inserted for the assigned agent
    const { data: notifs } = await admin
      .from('notifications')
      .select('id, recipient_id, body')
      .eq('recipient_id', req!.assigned_agent_id)
      .gte('created_at', runStartIso);
    expect((notifs ?? []).length).toBeGreaterThan(0);

    // Flow 2 (Edge Case #1): Repeat enquiry from same client routes back to the SAME agent
    const { data: req2, error: err2 } = await admin
      .from('requests')
      .insert({
        client_id: clientId,
        client_name: `E2E_Buyer_${suffix}`,
        client_email: `e2e.buyer.${suffix}@example.test`,
        client_phone: phone,
        property_id: null,
        transaction_type: 'rental',
        status: 'pending_assignment',
        preferred_location: 'U-Thant',
        message: 'E2E repeat enquirer anti-poaching test',
      })
      .select('id, assigned_agent_id')
      .single();

    expect(err2).toBeNull();
    createdRequestIds.push(req2!.id as string);
    expect(req2!.assigned_agent_id).toBe(req!.assigned_agent_id);
  });

  it('Flow 3 (Edge Case #2): General enquiry (NULL transaction_type) with unmatched area alerts Admin', async () => {
    const { data: req, error } = await admin
      .from('requests')
      .insert({
        client_name: `E2E_General_${suffix}`,
        client_email: `e2e.general.${suffix}@example.test`,
        client_phone: `0188${suffix}`,
        property_id: null,
        transaction_type: null,
        status: 'pending_assignment',
        preferred_location: 'Mars Colony',
        message: 'E2E unmatched area general enquiry',
      })
      .select('id, status, assigned_agent_id, transaction_type')
      .single();

    expect(error).toBeNull();
    createdRequestIds.push(req!.id as string);
    expect(req!.status).toBe('pending_assignment');
    expect(req!.assigned_agent_id).toBeNull();
    expect(req!.transaction_type).toBeNull();

    // Active Admin received an unassigned-lead notification
    expect(adminProfileId).toBeTruthy();
    const { data: adminNotifs } = await admin
      .from('notifications')
      .select('id, body')
      .eq('recipient_id', adminProfileId)
      .ilike('body', `%E2E_General_${suffix}%`);
    expect((adminNotifs ?? []).length).toBeGreaterThan(0);
  });

  it('Flow 4 (Edge Case #3): Exclusive listing agent takes priority over round-robin', async () => {
    const targetExclusiveAgent = activeProfiles.find((p) => p.role === 'agent')?.id ?? activeAgentIds[0];
    expect(targetExclusiveAgent).toBeTruthy();

    const { data: prop, error: propErr } = await admin
      .from('properties')
      .insert({
        slug: `e2e-exclusive-${suffix}`,
        title: `E2E Exclusive Property ${suffix}`,
        area: 'Bukit Bintang',
        price: 2500000,
        size: 1500,
        bedrooms: 3,
        tenure: 'Freehold',
        listing_category: 'new_development',
        verification_status: 'verified',
        status: 'available',
        is_exclusive: true,
        exclusive_agent_id: targetExclusiveAgent,
        listed_by_agent_id: targetExclusiveAgent,
      })
      .select('id')
      .single();
    expect(propErr).toBeNull();
    createdPropertyIds.push(prop!.id as string);

    const { data: req, error: reqErr } = await admin
      .from('requests')
      .insert({
        client_name: `E2E_Exclusive_${suffix}`,
        client_phone: `0177${suffix}`,
        property_id: prop!.id,
        transaction_type: 'buy',
        status: 'pending_assignment',
        preferred_location: 'Bukit Bintang',
      })
      .select('id, assigned_agent_id')
      .single();
    expect(reqErr).toBeNull();
    createdRequestIds.push(req!.id as string);
    expect(req!.assigned_agent_id).toBe(targetExclusiveAgent);
  });

  it('Flow 5 (Edge Case #7): Expired SLA rotates lead to next active agent and logs history', async () => {
    const { data: req, error } = await admin
      .from('requests')
      .insert({
        client_name: `E2E_SLA_${suffix}`,
        client_phone: `0166${suffix}`,
        property_id: null,
        transaction_type: 'buy',
        status: 'pending_assignment',
        preferred_location: 'Bukit Bintang',
      })
      .select('id, assigned_agent_id')
      .single();
    expect(error).toBeNull();
    createdRequestIds.push(req!.id as string);
    const firstAgent = req!.assigned_agent_id as string;
    expect(firstAgent).toBeTruthy();

    // Force SLA deadline into the past
    const past = new Date(Date.now() - 10 * 60_000).toISOString();
    await admin.from('requests').update({ sla_deadline: past }).eq('id', req!.id);

    const { data: rotatedCount, error: rotErr } = await admin.rpc('rotate_expired_sla_requests');
    expect(rotErr).toBeNull();
    expect(rotatedCount).toBeGreaterThanOrEqual(1);

    const { data: after } = await admin
      .from('requests')
      .select('assigned_agent_id, status')
      .eq('id', req!.id)
      .single();
    expect(after!.assigned_agent_id).not.toBe(firstAgent);

    const { data: hist } = await admin
      .from('request_agent_history')
      .select('agent_id')
      .eq('request_id', req!.id);
    expect((hist ?? []).map((h) => h.agent_id)).toContain(firstAgent);
  });

  it('Flow 6 (Edge Case #6): Public tracker blocks direct anon SELECT and exposes is_dead via RPC', async () => {
    // Direct anon SELECT on transactions must be blocked by 0046
    const { error: directErr } = await anon.from('transactions').select('id').limit(1);
    expect(directErr?.code).toBe('42501');

    const agentId = activeAgentIds[0];
    const { data: tx, error: txErr } = await admin
      .from('transactions')
      .insert({
        agent_id: agentId,
        type: 'buy',
        client_name: `E2E_Track_${suffix}`,
        current_stage: 'Viewing',
        is_dead: false,
      })
      .select('id')
      .single();
    expect(txErr).toBeNull();
    createdTransactionIds.push(tx!.id as string);

    const { data: liveStatus, error: rpcErr1 } = await anon.rpc('get_public_transaction_status', {
      p_id: tx!.id,
    });
    expect(rpcErr1).toBeNull();
    expect(liveStatus?.[0]).toMatchObject({
      id: tx!.id,
      type: 'buy',
      current_stage: 'Viewing',
      is_dead: false,
    });

    // Mark deal dead -> RPC reflects is_dead: true
    await admin.from('transactions').update({ is_dead: true }).eq('id', tx!.id);
    const { data: deadStatus, error: rpcErr2 } = await anon.rpc('get_public_transaction_status', {
      p_id: tx!.id,
    });
    expect(rpcErr2).toBeNull();
    expect(deadStatus?.[0]?.is_dead).toBe(true);
  });

  it('Flow 7 (Edge Case #9): Placeholder @pending.housus.co agents are unassigned and hidden from anon', async () => {
    const { data: pending } = await admin
      .from('profiles')
      .select('id, status')
      .ilike('email', '%@pending.housus.co');
    expect((pending ?? []).length).toBeGreaterThan(0);
    for (const p of pending ?? []) {
      expect(p.status).toBe('unassigned');
    }

    const { data: publicProfiles, error } = await anon.from('profiles').select('id, role, status');
    expect(error).toBeNull();
    for (const p of publicProfiles ?? []) {
      expect(p.role).toBe('agent');
      expect(p.status).toBe('active');
    }
  });
});
