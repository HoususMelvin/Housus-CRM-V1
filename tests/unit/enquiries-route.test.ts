import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

const mocks = vi.hoisted(() => ({
  isSupabaseConfigured: vi.fn(),
  upsertClient: vi.fn(),
  findPropertyIdBySlug: vi.fn(),
  findRecentDuplicateRequest: vi.fn(),
  insertPropertyRequest: vi.fn(),
  findProfileById: vi.fn(),
  sendMail: vi.fn(),
  loadHoususLogoAttachment: vi.fn(),
}));

vi.mock('@/data/properties', () => ({
  properties: [
    {
      slug: 'pavilion-square-luxury-residences',
      name: 'Pavilion Square Luxury Residences',
      area: 'Bukit Bintang',
    },
  ],
}));

vi.mock('@/data/propertyDetails', () => ({
  getPropertyDetails: () => ({
    agent: { name: 'Christine Cheng', email: 'Christine@housus.co' },
  }),
}));

vi.mock('@/lib/supabase/website-api', () => ({
  isSupabaseConfigured: mocks.isSupabaseConfigured,
  upsertClient: mocks.upsertClient,
  findPropertyIdBySlug: mocks.findPropertyIdBySlug,
  findRecentDuplicateRequest: mocks.findRecentDuplicateRequest,
  insertPropertyRequest: mocks.insertPropertyRequest,
  findProfileById: mocks.findProfileById,
}));

vi.mock('@/lib/mail', async () => {
  const actual = await vi.importActual<typeof import('@/lib/mail')>('@/lib/mail');
  return {
    ...actual,
    sendMail: mocks.sendMail,
    loadHoususLogoAttachment: mocks.loadHoususLogoAttachment,
  };
});

import { POST } from '@/app/api/enquiries/route';

let ipCounter = 1;
function makeEnquiryRequest(body: unknown, ip?: string): NextRequest {
  const clientIp = ip ?? `10.0.1.${ipCounter++}`;
  return new NextRequest('http://localhost:3000/api/enquiries', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-nf-client-connection-ip': clientIp,
    },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

describe('POST /api/enquiries route', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isSupabaseConfigured.mockReturnValue(true);
    mocks.upsertClient.mockResolvedValue('client-1');
    mocks.findPropertyIdBySlug.mockResolvedValue('prop-1');
    mocks.findRecentDuplicateRequest.mockResolvedValue(null);
    mocks.insertPropertyRequest.mockResolvedValue({
      id: 'req-1',
      assigned_agent_id: 'agent-1',
      created_at: '2026-12-15T06:00:00Z',
    });
    mocks.findProfileById.mockResolvedValue({
      id: 'agent-1',
      name: 'Jonathan Cheng',
      email: 'Joncheng@housus.co',
    });
    mocks.loadHoususLogoAttachment.mockResolvedValue(undefined);
    mocks.sendMail.mockResolvedValue(undefined);
  });

  it('rejects malformed JSON and missing required fields', async () => {
    const badJson = await POST(makeEnquiryRequest('{invalid'));
    expect(badJson.status).toBe(400);

    const noPhone = await POST(makeEnquiryRequest({ name: 'Alice' }));
    expect(noPhone.status).toBe(400);

    const badEmail = await POST(makeEnquiryRequest({ name: 'Alice', phone: '0171234567', email: 'not-an-email' }));
    expect(badEmail.status).toBe(400);
  });

  it('sinkholes honeypot bots with 200 without touching Supabase or SMTP', async () => {
    const res = await POST(
      makeEnquiryRequest({ name: 'Bot', phone: '0171234567', website: 'https://spam.example' }),
    );
    expect(res.status).toBe(200);
    expect(mocks.upsertClient).not.toHaveBeenCalled();
    expect(mocks.sendMail).not.toHaveBeenCalled();
  });

  it('enforces per-IP rate limiting with 429 and Retry-After', async () => {
    const ip = '198.51.100.77';
    for (let i = 0; i < 8; i++) {
      const res = await POST(makeEnquiryRequest({ name: 'User', phone: '0171234567' }, ip));
      expect(res.status).toBe(200);
    }
    const ninth = await POST(makeEnquiryRequest({ name: 'User', phone: '0171234567' }, ip));
    expect(ninth.status).toBe(429);
    expect(ninth.headers.get('Retry-After')).toBeTruthy();
  });

  it('maps transactionType values including property_management and general (null)', async () => {
    const cases: Array<[string | undefined, string | null]> = [
      ['buy', 'buy'],
      ['rent', 'rental'],
      ['rental', 'rental'],
      ['sell', 'sell'],
      ['valuation', 'sell'],
      ['property_management', 'property_management'],
      ['manage', 'property_management'],
      ['general', null],
      [undefined, 'buy'],
    ];

    for (const [input, expected] of cases) {
      mocks.insertPropertyRequest.mockClear();
      const res = await POST(
        makeEnquiryRequest({ name: 'Buyer', phone: '0171234567', transactionType: input }),
      );
      expect(res.status).toBe(200);
      expect(mocks.insertPropertyRequest).toHaveBeenCalledWith(
        expect.objectContaining({ transaction_type: expected }),
      );
    }
  });

  it('Edge Case #5: deduplicates rapid double-click submissions', async () => {
    mocks.findRecentDuplicateRequest.mockResolvedValue({
      id: 'req-existing',
      created_at: '2026-12-15T06:00:00Z',
      assigned_agent_id: 'agent-1',
    });

    const res = await POST(makeEnquiryRequest({ name: 'Buyer', phone: '0171234567' }));
    const json = await res.json();
    expect(res.status).toBe(200);
    expect(json).toMatchObject({ success: true, id: 'req-existing', deduplicated: true });
    expect(mocks.insertPropertyRequest).not.toHaveBeenCalled();
    expect(mocks.sendMail).not.toHaveBeenCalled();
  });

  it('Edge Case #3: syncs email agentName with actual CRM-assigned agent', async () => {
    const res = await POST(
      makeEnquiryRequest({
        source: 'property',
        name: 'Buyer',
        phone: '0171234567',
        projectName: 'Pavilion Square Luxury Residences',
      }),
    );
    expect(res.status).toBe(200);
    expect(mocks.sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        html: expect.stringContaining('Jonathan Cheng'),
      }),
    );
  });

  it('Edge Case #4: returns 200 when DB saved the lead even if SMTP fails', async () => {
    mocks.sendMail.mockRejectedValueOnce(new Error('SMTP timeout'));

    const res = await POST(makeEnquiryRequest({ name: 'Buyer', phone: '0171234567' }));
    const json = await res.json();
    expect(res.status).toBe(200);
    expect(json).toMatchObject({ success: true, id: 'req-1' });
  });

  it('returns 502 when DB is not configured and SMTP fails', async () => {
    mocks.isSupabaseConfigured.mockReturnValue(false);
    mocks.sendMail.mockRejectedValueOnce(new Error('SMTP down'));

    const res = await POST(makeEnquiryRequest({ name: 'Buyer', phone: '0171234567' }));
    expect(res.status).toBe(502);
  });
});
