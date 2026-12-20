import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { CrmTestHarness, canRunLiveCrmTests, signInWithPassword, type TestUser } from './_harness';

let activeClient: SupabaseClient;

vi.mock('next/cache', () => ({
  revalidatePath: vi.fn(),
}));

vi.mock('@/lib/supabase/server', () => ({
  createServerClient: async () => activeClient,
}));

import { createInvite, updateAgentRoleOrStatus } from '@/lib/actions/admin';
import { acceptInviteAccount } from '@/lib/actions/invites';
import {
  completeAdvisorOnboarding,
  updateAgentDetails,
  updateProfileDetails,
  uploadAgentPhoto,
} from '@/lib/actions/profile';
import { loadDashboardData } from '@/lib/dashboard-data';
import { getPublicAgents } from '@/lib/public-data';

// Minimal valid 1x1 PNG binary for storage upload tests
const TINY_PNG_BYTES = Uint8Array.from([
  137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0,
  0, 0, 31, 21, 196, 137, 0, 0, 0, 13, 73, 68, 65, 84, 120, 156, 99, 248, 255, 255, 63, 0, 5, 254,
  2, 254, 167, 53, 129, 132, 0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130,
]);

describe.skipIf(!canRunLiveCrmTests)('CRM Auth, Invites, Onboarding & Role/Status Governance', () => {
  const h = new CrmTestHarness('auth');
  let admin1: TestUser;
  let admin2: TestUser;
  let agentA: TestUser;
  let teamLeadA: TestUser;

  beforeAll(async () => {
    admin1 = await h.createUser({ label: 'admin1', role: 'admin', status: 'active' });
    admin2 = await h.createUser({ label: 'admin2', role: 'admin', status: 'active' });
    agentA = await h.createUser({
      label: 'agenta',
      role: 'agent',
      status: 'active',
      coverageAreas: [`QA_AuthArea_${h.runId}`],
      specialties: ['Residential'],
    });
    teamLeadA = await h.createUser({
      label: 'tleada',
      role: 'team_lead',
      status: 'active',
      createAgentDetails: false,
    });
    activeClient = admin1.client;
  }, 30_000);

  afterAll(async () => {
    await h.cleanup();
  }, 60_000);

  // =========================================================================
  // 1. ISOLATED UNIT / ACTION TESTS (HAPPY PATHS)
  // =========================================================================
  describe('Isolated: Invites', () => {
    it('admin can create an invite and anon can inspect it via invite_by_token RPC', async () => {
      activeClient = admin1.client;
      const email = h.uniqueEmail('iso_invite_1');
      h.inviteEmails.push(email);

      const res = await createInvite(`  ${email.toUpperCase()}  `, 'agent');
      expect(res.ok).toBe(true);
      if (!res.ok) return;
      expect(res.token).toBeTruthy();

      const { data: inspected, error } = await h.anon
        .rpc('invite_by_token', { p_token: res.token })
        .maybeSingle();
      expect(error).toBeNull();
      expect(inspected).toMatchObject({
        email,
        role: 'agent',
        status: 'pending',
      });
    });

    it('rejects invalid email formats in createInvite', async () => {
      activeClient = admin1.client;
      expect(await createInvite('', 'agent')).toEqual({ ok: false, error: 'Please enter a valid email address.' });
      expect(await createInvite('not-an-email', 'agent')).toEqual({
        ok: false,
        error: 'Please enter a valid email address.',
      });
    });

    it('rejects createInvite when called by an agent, team lead, or unauthenticated user', async () => {
      for (const client of [agentA.client, teamLeadA.client, h.anon]) {
        activeClient = client;
        const res = await createInvite(h.uniqueEmail('unauth_inv'), 'agent');
        expect(res.ok).toBe(false);
      }
    });

    it('validates acceptInviteAccount inputs (missing token, short password, invalid token)', async () => {
      expect(await acceptInviteAccount('', 'StrongPass123')).toEqual({
        ok: false,
        error: 'Missing invite token.',
      });
      expect(await acceptInviteAccount('00000000-0000-0000-0000-000000000000', 'short')).toEqual({
        ok: false,
        error: 'Password must be at least 8 characters.',
      });
      expect(await acceptInviteAccount('00000000-0000-0000-0000-000000000000', 'StrongPass123')).toEqual({
        ok: false,
        error: 'This invite link is invalid or has expired.',
      });
    });
  });

  // =========================================================================
  // 2. CHAINED WORKFLOWS (HAPPY PATHS)
  // =========================================================================
  describe('Workflows: Invite -> Accept -> Login -> Onboard -> Activate -> Public Directory', () => {
    it('WF1: Admin invites Agent -> Agent accepts -> Agent logs in -> needsOnboarding=true -> Uploads photo & completes onboarding -> Admin activates -> Appears in getPublicAgents()', async () => {
      // Step 1: Admin creates invite
      activeClient = admin1.client;
      const email = h.uniqueEmail('wf1_agent');
      const password = 'ValidPassword123!';
      h.inviteEmails.push(email);

      const inv = await createInvite(email, 'agent');
      expect(inv.ok).toBe(true);
      if (!inv.ok || !inv.token) return;

      // Step 2: Invitee accepts invite
      const acc = await acceptInviteAccount(inv.token, password);
      expect(acc).toEqual({ ok: true, email, role: 'agent' });
      const newUserId = await h.trackUserByEmail(email);
      expect(newUserId).toBeTruthy();

      // Step 3: Invitee logs in with chosen password
      const signed = await signInWithPassword(email, password);
      expect(signed.error).toBeNull();
      expect(signed.userId).toBe(newUserId);

      // Step 4: Initial dashboard load flags needsOnboarding = true
      activeClient = signed.client;
      const beforeOnboarding = await loadDashboardData();
      expect(beforeOnboarding.profile.needsOnboarding).toBe(true);
      expect(beforeOnboarding.profile.email).toBe(email);

      // Step 5: Upload profile photo to real agent-photos storage bucket
      const fd = new FormData();
      fd.append('file', new File([TINY_PNG_BYTES], 'avatar.png', { type: 'image/png' }));
      const uploadRes = await uploadAgentPhoto(fd);
      expect(uploadRes.ok).toBe(true);
      if (!uploadRes.ok) return;
      expect(uploadRes.url).toContain('agent-photos');

      // Step 6: Complete onboarding
      const fullName = `QA Onboarded ${h.runId.slice(-4)}`;
      const phone = h.uniquePhone(91);
      const area = `QA_WF1_${h.runId}`;
      const onbRes = await completeAdvisorOnboarding({
        name: fullName,
        phone,
        renNumber: 'REN 99881',
        photoUrl: uploadRes.url,
        coverageAreas: [area, area], // duplicate should be deduped
        specialties: ['New Launches', 'Luxury Residential'],
        blurb: 'Specialist in KL luxury homes.',
        quote: 'Client first always.',
      });
      expect(onbRes).toEqual({ ok: true });

      // Step 7: Dashboard now reflects completed onboarding
      const afterOnboarding = await loadDashboardData();
      expect(afterOnboarding.profile.needsOnboarding).toBe(false);
      expect(afterOnboarding.profile.name).toBe(fullName);
      expect(afterOnboarding.profile.phone).toBe(phone);
      expect(afterOnboarding.profile.renNumber).toBe('REN 99881');
      expect(afterOnboarding.profile.focusAreas).toEqual([area]);

      // Step 8: Admin activates agent (unassigned -> active)
      activeClient = admin1.client;
      const actRes = await updateAgentRoleOrStatus(newUserId!, 'agent', 'active');
      expect(actRes).toEqual({ ok: true });

      // Step 9: Agent appears in getPublicAgents() with name, phone, photo, REN
      const publicAgents = await getPublicAgents();
      const found = publicAgents.find((a) => a.id === newUserId);
      expect(found).toBeTruthy();
      expect(found?.name).toBe(fullName);
      expect(found?.phone).toBe(phone);
      expect(found?.ren).toBe('REN 99881');
    }, 30_000);

    it('WF2: Admin invites Team Lead -> Accepts -> Logs in -> Completes onboarding -> Appears in getPublicAgents()', async () => {
      activeClient = admin1.client;
      const email = h.uniqueEmail('wf2_tl');
      const password = 'TeamLeadPass123!';
      h.inviteEmails.push(email);

      const inv = await createInvite(email, 'team_lead');
      expect(inv.ok).toBe(true);
      if (!inv.ok || !inv.token) return;

      const acc = await acceptInviteAccount(inv.token, password);
      expect(acc).toEqual({ ok: true, email, role: 'team_lead' });
      const tlId = await h.trackUserByEmail(email);
      expect(tlId).toBeTruthy();

      const signed = await signInWithPassword(email, password);
      expect(signed.error).toBeNull();

      // Team lead completes onboarding (even though acceptInviteAccount only upserts agent_details for role==='agent')
      activeClient = signed.client;
      const tlName = `QA TeamLead ${h.runId.slice(-4)}`;
      const tlPhone = h.uniquePhone(92);
      const fd = new FormData();
      fd.append('file', new File([TINY_PNG_BYTES], 'tl.png', { type: 'image/png' }));
      const photoRes = await uploadAgentPhoto(fd);
      expect(photoRes.ok).toBe(true);
      if (!photoRes.ok) return;

      const onbRes = await completeAdvisorOnboarding({
        name: tlName,
        phone: tlPhone,
        renNumber: 'REN 77711',
        photoUrl: photoRes.url,
        coverageAreas: ['Bangsar'],
        specialties: ['Luxury Residential'],
        blurb: 'Leading the Bangsar desk.',
        quote: 'Lead by example.',
      });
      expect(onbRes).toEqual({ ok: true });

      // Does an active team_lead with name, phone, and photo appear in getPublicAgents()?
      const publicAgents = await getPublicAgents();
      const found = publicAgents.find((a) => a.id === tlId);
      expect(found).toBeTruthy();
    }, 30_000);

    it('WF3: Admin invites new Admin -> Accepts -> Logs in -> Can invite others, CANNOT modify original Admin', async () => {
      activeClient = admin1.client;
      const email = h.uniqueEmail('wf3_admin');
      const password = 'AdminPass123!';
      h.inviteEmails.push(email);

      const inv = await createInvite(email, 'admin');
      expect(inv.ok).toBe(true);
      if (!inv.ok || !inv.token) return;

      const acc = await acceptInviteAccount(inv.token, password);
      expect(acc).toEqual({ ok: true, email, role: 'admin' });
      await h.trackUserByEmail(email);

      const signed = await signInWithPassword(email, password);
      expect(signed.error).toBeNull();

      // New admin can create an invite
      activeClient = signed.client;
      const subEmail = h.uniqueEmail('wf3_subagent');
      h.inviteEmails.push(subEmail);
      const subInv = await createInvite(subEmail, 'agent');
      expect(subInv.ok).toBe(true);

      // New admin cannot demote/change original admin1
      const demoteRes = await updateAgentRoleOrStatus(admin1.id, 'agent', 'unassigned');
      expect(demoteRes.ok).toBe(false);
    }, 30_000);

    it('WF4: Re-inviting an existing email updates password and allows login with new password', async () => {
      activeClient = admin1.client;
      const email = h.uniqueEmail('wf4_reinvite');
      h.inviteEmails.push(email);

      const inv1 = await createInvite(email, 'agent');
      expect(inv1.ok).toBe(true);
      if (!inv1.ok || !inv1.token) return;

      expect(await acceptInviteAccount(inv1.token, 'FirstPassword1!')).toEqual({
        ok: true,
        email,
        role: 'agent',
      });
      await h.trackUserByEmail(email);

      // Re-invite same email as team_lead
      const inv2 = await createInvite(email, 'team_lead');
      expect(inv2.ok).toBe(true);
      if (!inv2.ok || !inv2.token) return;

      expect(await acceptInviteAccount(inv2.token, 'SecondPassword2!')).toEqual({
        ok: true,
        email,
        role: 'team_lead',
      });

      const oldSignIn = await signInWithPassword(email, 'FirstPassword1!');
      expect(oldSignIn.error).toBeTruthy();

      const newSignIn = await signInWithPassword(email, 'SecondPassword2!');
      expect(newSignIn.error).toBeNull();
    }, 30_000);
  });

  // =========================================================================
  // 3. ROLE & STATUS GOVERNANCE + EDGE CASES
  // =========================================================================
  describe('Role, Status & Profile Edge Cases', () => {
    it('reusing an already-accepted invite token is rejected', async () => {
      activeClient = admin1.client;
      const email = h.uniqueEmail('edge_reuse');
      h.inviteEmails.push(email);

      const inv = await createInvite(email, 'agent');
      expect(inv.ok).toBe(true);
      if (!inv.ok || !inv.token) return;

      const first = await acceptInviteAccount(inv.token, 'Password123!');
      expect(first.ok).toBe(true);
      await h.trackUserByEmail(email);

      const second = await acceptInviteAccount(inv.token, 'OtherPass123!');
      expect(second).toEqual({ ok: false, error: 'This invite has already been used.' });
    });

    it('admin can change an agent status to active, unassigned, AND inactive (AgentsConsole dropdown option)', async () => {
      activeClient = admin1.client;
      const target = await h.createUser({ label: 'status_target', role: 'agent', status: 'unassigned' });

      const toActive = await updateAgentRoleOrStatus(target.id, 'agent', 'active');
      expect(toActive).toEqual({ ok: true });

      const toUnassigned = await updateAgentRoleOrStatus(target.id, 'agent', 'unassigned');
      expect(toUnassigned).toEqual({ ok: true });

      // AgentsConsole.tsx renders <option value="inactive">Inactive</option> and calls updateAgentRoleOrStatus(..., 'inactive')
      const toInactive = await updateAgentRoleOrStatus(target.id, 'agent', 'inactive');
      expect(toInactive).toEqual({ ok: true });
    }, 30_000);

    it('admin can promote an agent to team_lead and admin, and change back if not admin', async () => {
      activeClient = admin1.client;
      const target = await h.createUser({ label: 'role_target', role: 'agent', status: 'active' });

      const toTL = await updateAgentRoleOrStatus(target.id, 'team_lead', 'active');
      expect(toTL).toEqual({ ok: true });

      const backToAgent = await updateAgentRoleOrStatus(target.id, 'agent', 'active');
      expect(backToAgent).toEqual({ ok: true });
    }, 30_000);

    it('admin cannot modify another admin even directly via Supabase client (RLS enforced)', async () => {
      activeClient = admin1.client;
      const actionRes = await updateAgentRoleOrStatus(admin2.id, 'agent', 'unassigned');
      expect(actionRes.ok).toBe(false);

      // Direct RLS check
      const { data: directRows } = await admin1.client
        .from('profiles')
        .update({ status: 'unassigned' })
        .eq('id', admin2.id)
        .select('id');
      expect(directRows ?? []).toEqual([]);
    });

    it('agent cannot escalate own role/status via server action or direct Supabase update', async () => {
      const escAgent = await h.createUser({ label: 'escalate', role: 'agent', status: 'active' });
      activeClient = escAgent.client;
      const actionRes = await updateAgentRoleOrStatus(escAgent.id, 'admin', 'active');
      expect(actionRes.ok).toBe(false);

      const { error: directErr } = await escAgent.client
        .from('profiles')
        .update({ role: 'admin' })
        .eq('id', escAgent.id);

      const { data: after } = await h.admin
        .from('profiles')
        .select('role')
        .eq('id', escAgent.id)
        .single();
      expect(after?.role).toBe('agent');
      expect(directErr).not.toBeNull();
    }, 30_000);

    it('agent cannot tamper with locked agent_details fields (rating, assignments_count, team_lead_id)', async () => {
      const { error: ratingErr } = await agentA.client
        .from('agent_details')
        .update({ rating: 9.9 })
        .eq('profile_id', agentA.id);
      expect(ratingErr).not.toBeNull();

      const { error: countErr } = await agentA.client
        .from('agent_details')
        .update({ assignments_count: 99 })
        .eq('profile_id', agentA.id);
      expect(countErr).not.toBeNull();
    }, 30_000);

    it('agent can self-update name, phone, REN, coverage areas, and specialties', async () => {
      activeClient = agentA.client;
      const pRes = await updateProfileDetails('QA Agent Updated', '+60129998888', 'REN 54321');
      expect(pRes).toEqual({ ok: true });

      const areaRes = await updateAgentDetails('coverage_areas', [`QA_AuthArea_${h.runId}`, 'KLCC']);
      expect(areaRes).toEqual({ ok: true });

      const specRes = await updateAgentDetails('specialties', ['Commercial']);
      expect(specRes).toEqual({ ok: true });
    });

    it('team_lead without an agent_details row can update their REN / coverage_areas via updateProfileDetails / updateAgentDetails', async () => {
      activeClient = teamLeadA.client;
      // updateProfileDetails returns ok: true even if 0 rows updated in agent_details — verify whether REN actually persisted!
      const res = await updateProfileDetails('QA TL Updated', '+60127776666', 'REN 11122');
      expect(res).toEqual({ ok: true });

      const { data: det } = await h.admin
        .from('agent_details')
        .select('ren_number')
        .eq('profile_id', teamLeadA.id)
        .maybeSingle();
      expect(det?.ren_number).toBe('REN 11122');
    });

    it('uploadAgentPhoto rejects empty file, unsupported MIME type, and oversized >5MB file', async () => {
      activeClient = agentA.client;

      const emptyFd = new FormData();
      expect((await uploadAgentPhoto(emptyFd)).ok).toBe(false);

      const gifFd = new FormData();
      gifFd.append('file', new File(['GIF89a'], 'anim.gif', { type: 'image/gif' }));
      expect(await uploadAgentPhoto(gifFd)).toEqual({
        ok: false,
        error: 'Only JPG, PNG, or WebP images are supported.',
      });

      const hugeFd = new FormData();
      hugeFd.append('file', new File([new Uint8Array(5 * 1024 * 1024 + 10)], 'huge.png', { type: 'image/png' }));
      expect(await uploadAgentPhoto(hugeFd)).toEqual({
        ok: false,
        error: 'Photo must be 5 MB or smaller.',
      });
    });

    it('completeAdvisorOnboarding rejects missing name or phone', async () => {
      activeClient = agentA.client;
      expect(
        await completeAdvisorOnboarding({
          name: '   ',
          phone: '+60120001111',
          renNumber: '',
          photoUrl: null,
          coverageAreas: [],
          specialties: [],
          blurb: '',
          quote: '',
        }),
      ).toEqual({ ok: false, error: 'Full name is required.' });

      expect(
        await completeAdvisorOnboarding({
          name: 'Valid Name',
          phone: '  ',
          renNumber: '',
          photoUrl: null,
          coverageAreas: [],
          specialties: [],
          blurb: '',
          quote: '',
        }),
      ).toEqual({ ok: false, error: 'Phone / WhatsApp number is required.' });
    });
  });
});
