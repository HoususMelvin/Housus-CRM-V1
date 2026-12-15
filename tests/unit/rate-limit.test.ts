import { describe, it, expect, vi, afterEach } from 'vitest';
import type { NextRequest } from 'next/server';
import { checkRateLimit, clip, getClientIp, isHoneypotTriggered } from '@/lib/rate-limit';

function makeReq(headers: Record<string, string>): NextRequest {
  return { headers: new Headers(headers) } as unknown as NextRequest;
}

describe('rate-limit utilities', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  describe('getClientIp', () => {
    it('prefers Netlify x-nf-client-connection-ip over x-forwarded-for', () => {
      const req = makeReq({
        'x-nf-client-connection-ip': ' 203.0.113.10 ',
        'x-forwarded-for': '198.51.100.1, 10.0.0.1',
      });
      expect(getClientIp(req)).toBe('203.0.113.10');
    });

    it('falls back to first IP in x-forwarded-for', () => {
      const req = makeReq({ 'x-forwarded-for': '198.51.100.2, 10.0.0.1' });
      expect(getClientIp(req)).toBe('198.51.100.2');
    });

    it('falls back to x-real-ip and then unknown', () => {
      expect(getClientIp(makeReq({ 'x-real-ip': '192.0.2.5' }))).toBe('192.0.2.5');
      expect(getClientIp(makeReq({}))).toBe('unknown');
    });
  });

  describe('checkRateLimit', () => {
    it('allows up to maxRequests and blocks excess until window resets', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-12-15T10:00:00Z'));

      const key = `test-rate-limit-${Math.random()}`;
      expect(checkRateLimit(key, 2, 10_000)).toEqual({ allowed: true, retryAfterSec: 0 });
      expect(checkRateLimit(key, 2, 10_000)).toEqual({ allowed: true, retryAfterSec: 0 });

      const blocked = checkRateLimit(key, 2, 10_000);
      expect(blocked.allowed).toBe(false);
      expect(blocked.retryAfterSec).toBe(10);

      vi.advanceTimersByTime(10_001);
      expect(checkRateLimit(key, 2, 10_000)).toEqual({ allowed: true, retryAfterSec: 0 });
    });
  });

  describe('clip', () => {
    it('trims whitespace, handles nullish inputs, and enforces maxLen', () => {
      expect(clip('  hello world  ', 5)).toBe('hello');
      expect(clip(null, 10)).toBe('');
      expect(clip(undefined, 10)).toBe('');
      expect(clip(123456, 4)).toBe('1234');
    });
  });

  describe('isHoneypotTriggered', () => {
    it('returns true when any honeypot field has non-empty text', () => {
      expect(isHoneypotTriggered({ website: 'https://spam.example' })).toBe(true);
      expect(isHoneypotTriggered({ _hp: 'bot' })).toBe(true);
      expect(isHoneypotTriggered({ companyWebsite: 'spam' })).toBe(true);
    });

    it('returns false for empty, whitespace, or missing honeypot fields', () => {
      expect(isHoneypotTriggered({})).toBe(false);
      expect(isHoneypotTriggered({ website: '   ' })).toBe(false);
      expect(isHoneypotTriggered({ _hp: '' })).toBe(false);
    });
  });
});
