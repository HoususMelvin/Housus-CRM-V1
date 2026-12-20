import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { NextRequest } from 'next/server';
import { CrmTestHarness, canRunLiveCrmTests, signInWithPassword, type TestUser } from './_harness';

let activeClient: SupabaseClient;

vi.mock('next/cache', () => ({
  revalidatePath: vi.fn(),
}));

vi.mock('@/lib/supabase/server', () => ({
  createServerClient: async () => activeClient,
}));

// Prevent real SMTP sends during live careers route workflow test
vi.mock('@/lib/mail', async (orig) => {
  const actual = await orig<typeof import('@/lib/mail')>();
  return {
    ...actual,
    sendMail: vi.fn().mockResolvedValue(undefined),
    loadHoususLogoAttachment: vi.fn().mockResolvedValue(undefined),
  };
});

import {
  createInvite,
  updateCareerApplicationStatus,
  updatePropertyAdmin,
  updateSetting,
} from '@/lib/actions/admin';
import { acceptInviteAccount } from '@/lib/actions/invites';
import { getPublicProperties } from '@/lib/public-data';
import { POST as postCareers } from '@/app/api/careers/route';

describe.skipIf(!canRunLiveCrmTests)('CRM Admin Operations: Listings, Careers, Settings & Governance', () => {
  const h = new CrmTestHarness('adminops');
  let admin1: TestUser;
  let agentA: TestUser;
  let agentB: TestUser;

  beforeAll(async () => {
    admin1 = await h.createUser({ label: 'admin', role: 'admin', status: 'active' });
    agentA = await h.createUser({
      label: 'agenta',
      role: 'agent',
      status: 'active',
      coverageAreas: [`QA_AdminArea_${h.runId}`],
    });
    agentB = await h.createUser({
      label: 'agentb',
      role: 'agent',
      status: 'active',
      coverageAreas: [`QA_OtherAdminArea_${h.runId}`],
    });
    await h.snapshotSetting('sla_hours');
    await h.snapshotSetting('agent_commission_split_pct');
    activeClient = admin1.client;
  }, 30_000);

  afterAll(async () => {
    await h.cleanup();
  }, 30_000);

  // =========================================================================
  // 1. CHAINED WORKFLOWS
  // =========================================================================
  describe('Workflows: Careers Recruitment & Listing Verification / Exclusivity', () => {
    it('WF18: Public career application -> Hidden from anon & agents -> Admin updates status -> Admin invites applicant -> Applicant accepts & logs in', async () => {
      const applicantEmail = h.uniqueEmail('wf18_applicant');
      h.inviteEmails.push(applicantEmail);

      const req = new NextRequest('http://localhost:3000/api/careers', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-forwarded-for': `198.51.100.${Math.floor(Math.random() * 200) + 10}`,
        },
        body: JSON.stringify({
          firstName: 'Amina',
          lastName: `Candidate ${h.runId}`,
          phone: '+60128889900',
          email: applicantEmail,
          income: 'RM 20k–50k/mo',
          teamSize: 'Solo',
          country: 'Malaysia',
          state: 'Kuala Lumpur',
          optIn: true,
        }),
      });

      const res = await postCareers(req);
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
      expect(body.id).toBeTruthy();
      h.careerAppIds.push(body.id);

      // Anon and regular agents CANNOT read career_applications
      const { data: anonRows } = await h.anon.from('career_applications').select('id').eq('id', body.id);
      expect(anonRows ?? []).toEqual([]);
      const { data: agentRows } = await agentA.client.from('career_applications').select('id').eq('id', body.id);
      expect(agentRows ?? []).toEqual([]);

      // Admin sees application and progresses status: new -> reviewing -> contacted -> archived
      activeClient = admin1.client;
      for (const nextStatus of ['reviewing', 'contacted', 'archived'] as const) {
        expect(await updateCareerApplicationStatus(body.id, nextStatus)).toEqual({ ok: true });
      }

      // Admin invites applicant -> applicant accepts & logs in
      const inv = await createInvite(applicantEmail, 'agent');
      expect(inv.ok).toBe(true);
      if (!inv.ok || !inv.token) return;

      const acc = await acceptInviteAccount(inv.token, 'RecruitPass123!');
      expect(acc).toEqual({ ok: true, email: applicantEmail, role: 'agent' });
      await h.trackUserByEmail(applicantEmail);

      const signed = await signInWithPassword(applicantEmail, 'RecruitPass123!');
      expect(signed.error).toBeNull();
    }, 30_000);

    it('WF19: Agent submits pending listing -> Hidden from public -> Admin verifies + assigns exclusive agent -> Public visible & routes to exclusive agent -> Admin marks rejected -> Hidden again', async () => {
      const slug = `qa-prop-${h.runId}`;
      const area = `QA_AdminArea_${h.runId}`;

      // Agent A inserts a pending listing (allowed by properties_insert_own_agent RLS)
      const { data: prop, error: insErr } = await agentA.client
        .from('properties')
        .insert({
          slug,
          title: `QA Residence ${h.runId}`,
          area,
          price: 2_800_000,
          size: 1800,
          bedrooms: 3,
          tenure: 'Freehold',
          listing_category: 'new_development',
          verification_status: 'pending',
          status: 'available',
          listed_by_agent_id: agentA.id,
        })
        .select('id')
        .single();
      expect(insErr).toBeNull();
      const propId = prop!.id as string;
      h.propertyIds.push(propId);

      // Pending listing is hidden from anon & public properties
      const { data: anonPending } = await h.anon.from('properties').select('id').eq('id', propId);
      expect(anonPending).toEqual([]);

      // Agent CAN edit own pending listing before verification
      const { error: agentEditPendingErr } = await agentA.client
        .from('properties')
        .update({ price: 2_900_000 })
        .eq('id', propId);
      expect(agentEditPendingErr).toBeNull();

      // Admin verifies listing and assigns exclusive mandate to Agent B
      activeClient = admin1.client;
      expect(
        await updatePropertyAdmin(propId, {
          verification_status: 'verified',
          status: 'available',
          is_exclusive: true,
          exclusive_agent_id: agentB.id,
        }),
      ).toEqual({ ok: true });

      // Agent A can NO LONGER directly edit the listing once verified (RLS)
      const { data: postVerifyEdit } = await agentA.client
        .from('properties')
        .update({ price: 1 })
        .eq('id', propId)
        .select('id');
      expect(postVerifyEdit ?? []).toEqual([]);

      // Listing now appears in getPublicProperties()
      const pubVerified = await getPublicProperties();
      expect(pubVerified.some((p) => p.slug === slug)).toBe(true);

      // New enquiry for this property routes to exclusive Agent B (even though Agent A covers the area!)
      const { data: req } = await h.admin
        .from('requests')
        .insert({
          client_name: `WF19 Excl ${h.runId}`,
          client_email: `wf19.${h.runId}@example.test`,
          property_id: propId,
          transaction_type: 'buy',
          status: 'pending_assignment',
          preferred_location: area,
        })
        .select('id, assigned_agent_id')
        .single();
      h.requestIds.push(req!.id as string);
      expect(req!.assigned_agent_id).toBe(agentB.id);

      // Admin marks listing rejected -> disappears from public site
      expect(
        await updatePropertyAdmin(propId, {
          verification_status: 'rejected',
          status: 'available',
          is_exclusive: false,
          exclusive_agent_id: null,
        }),
      ).toEqual({ ok: true });

      const pubAfterReject = await getPublicProperties();
      expect(pubAfterReject.some((p) => p.slug === slug)).toBe(false);

      // Verify exclusive_agent_id was cleared when is_exclusive=false
      const { data: propAfter } = await h.admin
        .from('properties')
        .select('is_exclusive, exclusive_agent_id')
        .eq('id', propId)
        .single();
      expect(propAfter).toEqual({ is_exclusive: false, exclusive_agent_id: null });
    }, 30_000);
  });

  // =========================================================================
  // 2. EDGE CASES & FAILURE MODES
  // =========================================================================
  describe('Admin Operations Edge Cases', () => {
    it('Edge Case: Verified property marked "sold" should NOT appear in public available listings (getPublicProperties)', async () => {
      const slug = `qa-sold-${h.runId}`;
      const { data: prop } = await h.admin
        .from('properties')
        .insert({
          slug,
          title: `QA Sold Condo ${h.runId}`,
          area: 'KLCC',
          price: 1_500_000,
          size: 1100,
          bedrooms: 2,
          tenure: 'Freehold',
          listing_category: 'resale',
          verification_status: 'verified',
          status: 'sold',
        })
        .select('id')
        .single();
      h.propertyIds.push(prop!.id as string);

      const pub = await getPublicProperties();
      expect(pub.some((p) => p.slug === slug)).toBe(false);
    });

    it('Edge Case: updateSetting rejects non-numeric/negative values for numeric settings like sla_hours (otherwise breaks lead auto-assign trigger!)', async () => {
      activeClient = admin1.client;
      const origSla = h.settingsToRestore.get('sla_hours') ?? 2;

      try {
        // Empty value is rejected
        expect(await updateSetting('sla_hours', '   ')).toEqual({
          ok: false,
          error: 'Value cannot be empty.',
        });

        // Non-numeric value for sla_hours should be rejected!
        const badRes = await updateSetting('sla_hours', 'not-a-number');
        if (badRes.ok) {
          // Prove the blast radius: if 'not-a-number' was saved, does inserting a lead crash?
          const { error: crashErr } = await h.admin.from('requests').insert({
            client_name: `CrashCheck ${h.runId}`,
            client_email: `crash.${h.runId}@example.test`,
            transaction_type: 'buy',
            status: 'pending_assignment',
            preferred_location: `QA_AdminArea_${h.runId}`,
          });
          // Clean up if it somehow didn't crash
          if (!crashErr) {
            await h.admin.from('requests').delete().eq('client_email', `crash.${h.runId}@example.test`);
          }
          expect(badRes.ok).toBe(false);
        }
        expect(badRes.ok).toBe(false);
      } finally {
        await h.admin.from('settings').upsert({ key: 'sla_hours', value: origSla }, { onConflict: 'key' });
      }
    });

    it('Edge Case: updateSetting rejects non-admin callers', async () => {
      activeClient = agentA.client;
      const testKey = `qa_test_setting_${h.runId}`;
      h.settingsToDelete.push(testKey);

      const res = await updateSetting(testKey, '99');
      expect(res.ok).toBe(false);
    });

    it('Edge Case: updatePropertyAdmin and updateCareerApplicationStatus reject non-admin callers and non-existent IDs', async () => {
      // Non-admin blocked
      activeClient = agentA.client;
      expect(
        (
          await updatePropertyAdmin('00000000-0000-0000-0000-000000000000', {
            verification_status: 'verified',
            status: 'available',
            is_exclusive: false,
            exclusive_agent_id: null,
          })
        ).ok,
      ).toBe(false);
      expect((await updateCareerApplicationStatus('00000000-0000-0000-0000-000000000000', 'archived')).ok).toBe(false);

      // Admin calling with non-existent ID should fail rather than silently ok: true
      activeClient = admin1.client;
      expect(
        (
          await updatePropertyAdmin('00000000-0000-0000-0000-000000000000', {
            verification_status: 'verified',
            status: 'available',
            is_exclusive: false,
            exclusive_agent_id: null,
          })
        ).ok,
      ).toBe(false);
      expect((await updateCareerApplicationStatus('00000000-0000-0000-0000-000000000000', 'archived')).ok).toBe(false);
    });
  });
});
