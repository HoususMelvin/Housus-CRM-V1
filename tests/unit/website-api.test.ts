import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  findProfileById,
  findPropertyIdBySlug,
  findRecentDuplicateRequest,
  normalizePhoneMY,
  upsertClient,
} from '@/lib/supabase/website-api';

describe('website-api helpers', () => {
  const originalFetch = globalThis.fetch;
  const origUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const origServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  beforeEach(() => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'eyJ.test.key';
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    if (origUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    else process.env.NEXT_PUBLIC_SUPABASE_URL = origUrl;
    if (origServiceKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    else process.env.SUPABASE_SERVICE_ROLE_KEY = origServiceKey;
    vi.restoreAllMocks();
  });

  describe('normalizePhoneMY', () => {
    it('normalizes local Malaysian numbers to +60 E.164', () => {
      expect(normalizePhoneMY('017-771 0642')).toBe('+60177710642');
      expect(normalizePhoneMY('(012) 345-6789')).toBe('+60123456789');
      expect(normalizePhoneMY('60177710642')).toBe('+60177710642');
      expect(normalizePhoneMY('+60 17-771 0642')).toBe('+60177710642');
      expect(normalizePhoneMY('0060177710642')).toBe('+60177710642');
    });

    it('preserves non-MY international numbers and returns null for empty input', () => {
      expect(normalizePhoneMY('+65 9123 4567')).toBe('+6591234567');
      expect(normalizePhoneMY('   ')).toBeNull();
    });
  });

  describe('upsertClient', () => {
    it('updates existing client when normalized phone matches', async () => {
      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce(new Response(JSON.stringify([{ id: 'client-123' }]), { status: 200 }))
        .mockResolvedValueOnce(new Response(null, { status: 204 }));
      globalThis.fetch = fetchMock as unknown as typeof fetch;

      const id = await upsertClient({
        name: 'Updated Name',
        phone: '017-771 0642',
        email: 'Buyer@Example.com',
        source: 'website_contact',
      });

      expect(id).toBe('client-123');
      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(fetchMock.mock.calls[0][0]).toContain('phone_normalized=eq.%2B60177710642');
      expect(fetchMock.mock.calls[1][1]?.method).toBe('PATCH');
    });

    it('inserts new client when phone is not found', async () => {
      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce(new Response(JSON.stringify([]), { status: 200 }))
        .mockResolvedValueOnce(new Response(JSON.stringify([{ id: 'client-new' }]), { status: 201 }));
      globalThis.fetch = fetchMock as unknown as typeof fetch;

      const id = await upsertClient({
        name: 'New Buyer',
        phone: '019-111 2222',
        email: 'new@example.com',
      });

      expect(id).toBe('client-new');
      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(fetchMock.mock.calls[1][1]?.method).toBe('POST');
    });
  });

  describe('findPropertyIdBySlug & findProfileById', () => {
    it('resolves property UUID by slug and returns null on miss', async () => {
      globalThis.fetch = vi
        .fn()
        .mockResolvedValueOnce(new Response(JSON.stringify([{ id: 'prop-uuid' }]), { status: 200 }))
        .mockResolvedValueOnce(new Response(JSON.stringify([]), { status: 200 })) as unknown as typeof fetch;

      expect(await findPropertyIdBySlug('pavilion-square-luxury-residences')).toBe('prop-uuid');
      expect(await findPropertyIdBySlug('unknown-slug')).toBeNull();
    });

    it('resolves profile name and email by UUID', async () => {
      globalThis.fetch = vi
        .fn()
        .mockResolvedValueOnce(
          new Response(JSON.stringify([{ id: 'p1', name: 'Christine Cheng', email: 'Christine@housus.co' }]), {
            status: 200,
          }),
        ) as unknown as typeof fetch;

      const prof = await findProfileById('p1');
      expect(prof).toEqual({ id: 'p1', name: 'Christine Cheng', email: 'Christine@housus.co' });
    });
  });

  describe('findRecentDuplicateRequest', () => {
    it('queries with is.null for nullable property_id and transaction_type', async () => {
      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce(
          new Response(JSON.stringify([{ id: 'req-dup', created_at: '2026-12-15T10:00:00Z', assigned_agent_id: null }]), {
            status: 200,
          }),
        );
      globalThis.fetch = fetchMock as unknown as typeof fetch;

      const dup = await findRecentDuplicateRequest({
        clientId: 'client-1',
        propertyId: null,
        transactionType: null,
        windowMinutes: 2,
      });

      expect(dup?.id).toBe('req-dup');
      const calledUrl = String(fetchMock.mock.calls[0][0]);
      expect(calledUrl).toContain('property_id=is.null');
      expect(calledUrl).toContain('transaction_type=is.null');
    });
  });
});
