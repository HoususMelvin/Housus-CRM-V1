import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { NextRequest } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import { CrmTestHarness, canRunLiveCrmTests, type TestUser } from './_harness';

let activeClient: SupabaseClient;
const redirectMock = vi.fn((url: string): never => {
  throw new Error(`NEXT_REDIRECT:${url}`);
});

vi.mock('next/navigation', () => ({
  redirect: (url: string) => redirectMock(url),
}));

vi.mock('@/lib/supabase/server', () => ({
  createServerClient: async () => activeClient,
}));

import { requireRole, getCurrentProfile } from '@/lib/auth';
import { middleware } from '@/middleware';
import { GET as getAgentsApi } from '@/app/api/agents/route';
import { GET as getSearchApi } from '@/app/api/search/route';
import { POST as postChatApi } from '@/app/api/chat/route';
import { canAdvance, PIPELINE_STAGES } from '@/lib/pipeline';
import { getLeadTemperature } from '@/lib/lead-temperature';

describe('CRM Middleware, Role Guards, Public APIs & Core Pure Logic', () => {
  describe('Pure Logic: Pipeline & Lead Temperature Edge Cases', () => {
    it('canAdvance only allows strict +1 forward transitions across PIPELINE_STAGES', () => {
      for (let i = 0; i < PIPELINE_STAGES.length - 1; i++) {
        expect(canAdvance(PIPELINE_STAGES[i], PIPELINE_STAGES[i + 1])).toBe(true);
        // Same stage
        expect(canAdvance(PIPELINE_STAGES[i], PIPELINE_STAGES[i])).toBe(false);
      }
      // Skipping stages
      expect(canAdvance('New Request', 'Client Selected')).toBe(false);
      expect(canAdvance('New Request', 'Closed')).toBe(false);
      // Reversing stages
      expect(canAdvance('Applied', 'New Request')).toBe(false);
      expect(canAdvance('Closed', 'Docs Pending')).toBe(false);
      // Unknown stages
      expect(canAdvance('Nonexistent', 'Applied')).toBe(false);
      expect(canAdvance('New Request', 'Nonexistent')).toBe(false);
    });

    it('getLeadTemperature handles boundaries (0d, 7d, 7.1d, 30d, 30.1d, dead)', () => {
      const now = new Date('2026-12-20T12:00:00Z');
      const daysAgo = (d: number) => new Date(now.getTime() - d * 86_400_000).toISOString();

      expect(getLeadTemperature(daysAgo(0), false, now)).toBe('hot');
      expect(getLeadTemperature(daysAgo(7), false, now)).toBe('hot');
      expect(getLeadTemperature(daysAgo(7.01), false, now)).toBe('warm');
      expect(getLeadTemperature(daysAgo(30), false, now)).toBe('warm');
      expect(getLeadTemperature(daysAgo(30.01), false, now)).toBe('cold');
      expect(getLeadTemperature(daysAgo(0), true, now)).toBeNull();
    });
  });

  describe('Middleware & Public API Endpoints', () => {
    it('middleware redirects unauthenticated requests to /dashboard and /admin to /auth/login (stripping query)', async () => {
      for (const path of ['/dashboard', '/dashboard/pipeline?tab=all', '/admin', '/admin/agents?foo=bar']) {
        const req = new NextRequest(`http://localhost:3000${path}`);
        const res = await middleware(req);
        expect(res.status).toBe(307);
        expect(res.headers.get('location')).toBe('http://localhost:3000/auth/login');
      }
    });

    it('GET /api/agents returns advisors with non-null name, phone, and photo', async () => {
      const res = await getAgentsApi();
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.count).toBeGreaterThan(0);
      for (const a of body.agents) {
        expect(a.name).toBeTruthy();
        expect(a.phone).toBeTruthy();
        expect(a.photo).toBeTruthy();
      }
    });

    it('GET /api/search filters public properties cleanly', async () => {
      const reqAll = new NextRequest('http://localhost:3000/api/search');
      const resAll = await getSearchApi(reqAll);
      expect(resAll.status).toBe(200);
      const bodyAll = await resAll.json();
      expect(bodyAll.count).toBeGreaterThan(0);

      const reqArea = new NextRequest('http://localhost:3000/api/search?area=Damansara%20Heights');
      const resArea = await getSearchApi(reqArea);
      const bodyArea = await resArea.json();
      expect(bodyArea.count).toBeGreaterThan(0);
      expect(bodyArea.count).toBeLessThan(bodyAll.count);
      for (const r of bodyArea.results) {
        expect(r.area).toBe('Damansara Heights');
      }
    });

    it('POST /api/chat returns 501 Not Implemented', async () => {
      const res = postChatApi();
      expect(res.status).toBe(501);
    });
  });

  describe.skipIf(!canRunLiveCrmTests)('Live Role & Status Access Guards (requireRole)', () => {
    const h = new CrmTestHarness('guards');
    let admin1: TestUser;
    let agentActive: TestUser;
    let agentSuspended: TestUser;
    let teamLeadActive: TestUser;

    beforeAll(async () => {
      admin1 = await h.createUser({ label: 'admin', role: 'admin', status: 'active' });
      agentActive = await h.createUser({ label: 'active', role: 'agent', status: 'active' });
      agentSuspended = await h.createUser({ label: 'suspended', role: 'agent', status: 'suspended' });
      teamLeadActive = await h.createUser({ label: 'tl', role: 'team_lead', status: 'active' });
      activeClient = admin1.client;
    }, 30_000);

    afterAll(async () => {
      await h.cleanup();
    }, 30_000);

    it('unauthenticated caller gets null from getCurrentProfile and is redirected to /auth/login by requireRole', async () => {
      activeClient = h.anon;
      expect(await getCurrentProfile()).toBeNull();
      await expect(requireRole(['agent', 'team_lead'])).rejects.toThrow('NEXT_REDIRECT:/auth/login');
    });

    it('agent is allowed on dashboard roles and redirected to /dashboard if accessing admin', async () => {
      activeClient = agentActive.client;
      const prof = await requireRole(['agent', 'team_lead']);
      expect(prof.id).toBe(agentActive.id);

      await expect(requireRole(['admin'])).rejects.toThrow('NEXT_REDIRECT:/dashboard');
    });

    it('admin is allowed on admin role and redirected to /admin if accessing agent dashboard', async () => {
      activeClient = admin1.client;
      const prof = await requireRole(['admin']);
      expect(prof.id).toBe(admin1.id);

      await expect(requireRole(['agent', 'team_lead'])).rejects.toThrow('NEXT_REDIRECT:/admin');
    });

    it('team_lead is allowed on dashboard roles and redirected to /dashboard if accessing admin', async () => {
      activeClient = teamLeadActive.client;
      const prof = await requireRole(['agent', 'team_lead']);
      expect(prof.id).toBe(teamLeadActive.id);

      await expect(requireRole(['admin'])).rejects.toThrow('NEXT_REDIRECT:/dashboard');
    });

    it('Edge Case: suspended agent must be blocked from accessing /dashboard via requireRole', async () => {
      activeClient = agentSuspended.client;
      await expect(requireRole(['agent', 'team_lead'])).rejects.toThrow(/NEXT_REDIRECT/);
    });
  });
});
