import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

const mocks = vi.hoisted(() => ({
  isSupabaseConfigured: vi.fn(),
  insertCareerApplication: vi.fn(),
  sendMail: vi.fn(),
  loadHoususLogoAttachment: vi.fn(),
}));

vi.mock('@/lib/supabase/website-api', () => ({
  isSupabaseConfigured: mocks.isSupabaseConfigured,
  insertCareerApplication: mocks.insertCareerApplication,
}));

vi.mock('@/lib/mail', async () => {
  const actual = await vi.importActual<typeof import('@/lib/mail')>('@/lib/mail');
  return {
    ...actual,
    sendMail: mocks.sendMail,
    loadHoususLogoAttachment: mocks.loadHoususLogoAttachment,
  };
});

import * as careersRoute from '@/app/api/careers/route';

let ipCounter = 1;
function makeCareersRequest(body: unknown, ip?: string): NextRequest {
  const clientIp = ip ?? `10.0.2.${ipCounter++}`;
  return new NextRequest('http://localhost:3000/api/careers', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-nf-client-connection-ip': clientIp,
    },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

describe('POST /api/careers route', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isSupabaseConfigured.mockReturnValue(true);
    mocks.insertCareerApplication.mockResolvedValue({
      id: 'app-1',
      created_at: '2026-12-15T06:00:00Z',
    });
    mocks.loadHoususLogoAttachment.mockResolvedValue(undefined);
    mocks.sendMail.mockResolvedValue(undefined);
  });

  it('does not export GET (prevents PII leak regression)', () => {
    expect('GET' in careersRoute).toBe(false);
  });

  it('rejects missing or invalid contact fields with 400', async () => {
    const res = await careersRoute.POST(
      makeCareersRequest({ firstName: 'Jane', phone: '0123456789', email: 'bad-email' }),
    );
    expect(res.status).toBe(400);
  });

  it('sinkholes honeypot submissions silently', async () => {
    const res = await careersRoute.POST(
      makeCareersRequest({
        firstName: 'Bot',
        phone: '0123456789',
        email: 'bot@example.com',
        _hp: 'spam',
      }),
    );
    expect(res.status).toBe(200);
    expect(mocks.insertCareerApplication).not.toHaveBeenCalled();
    expect(mocks.sendMail).not.toHaveBeenCalled();
  });

  it('saves valid application to Supabase and sends email', async () => {
    const res = await careersRoute.POST(
      makeCareersRequest({
        firstName: 'Jane',
        lastName: 'Lim',
        phone: '012-345 6789',
        email: 'jane@example.com',
        income: 'RM 150k+',
        teamSize: '3',
        optIn: true,
      }),
    );
    const json = await res.json();
    expect(res.status).toBe(200);
    expect(json).toMatchObject({ success: true, id: 'app-1' });
    expect(mocks.insertCareerApplication).toHaveBeenCalledWith(
      expect.objectContaining({
        first_name: 'Jane',
        last_name: 'Lim',
        email: 'jane@example.com',
        status: 'new',
      }),
    );
    expect(mocks.sendMail).toHaveBeenCalledTimes(1);
  });

  it('enforces per-IP rate limiting (5 per 10 min)', async () => {
    const ip = '198.51.100.88';
    const payload = { firstName: 'Jane', phone: '0123456789', email: 'jane@example.com' };
    for (let i = 0; i < 5; i++) {
      const res = await careersRoute.POST(makeCareersRequest(payload, ip));
      expect(res.status).toBe(200);
    }
    const sixth = await careersRoute.POST(makeCareersRequest(payload, ip));
    expect(sixth.status).toBe(429);
  });
});
