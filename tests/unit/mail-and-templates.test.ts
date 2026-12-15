import { describe, it, expect, afterEach } from 'vitest';
import { getCareersRecipients, getEnquiryRecipients, stripHeaderBreaks } from '@/lib/mail';
import { formatEnquiryEmail } from '@/lib/enquiryEmail';
import { formatCareersApplicationEmail } from '@/lib/careersEmail';

describe('mail helpers & email templates', () => {
  const origEnquiryTo = process.env.ENQUIRY_EMAIL_TO;
  const origCareersTo = process.env.CAREERS_EMAIL_TO;

  afterEach(() => {
    if (origEnquiryTo === undefined) delete process.env.ENQUIRY_EMAIL_TO;
    else process.env.ENQUIRY_EMAIL_TO = origEnquiryTo;
    if (origCareersTo === undefined) delete process.env.CAREERS_EMAIL_TO;
    else process.env.CAREERS_EMAIL_TO = origCareersTo;
  });

  it('strips CR/LF header injection characters', () => {
    expect(stripHeaderBreaks("Alice\r\nBcc: evil@attacker.com")).toBe('Alice Bcc: evil@attacker.com');
  });

  it('returns default Housus recipients or routes directly to assigned agent email', () => {
    delete process.env.ENQUIRY_EMAIL_TO;
    delete process.env.CAREERS_EMAIL_TO;

    const defaults = getEnquiryRecipients();
    expect(defaults).toEqual(['Melvin@housus.co', 'Christine@housus.co', 'Joncheng@housus.co']);

    expect(getEnquiryRecipients('Christine@housus.co')).toEqual(['Christine@housus.co']);
    expect(getCareersRecipients()).toEqual(defaults);
  });

  it('respects ENQUIRY_EMAIL_TO override', () => {
    process.env.ENQUIRY_EMAIL_TO = 'ops@housus.co, lead@housus.co';
    expect(getEnquiryRecipients()).toEqual(['ops@housus.co', 'lead@housus.co']);
  });

  it('escapes HTML in enquiry email and renders WhatsApp deep link + assigned agent', () => {
    const { subject, text, html } = formatEnquiryEmail({
      id: 'req-1',
      source: 'property',
      name: 'Alice <script>alert(1)</script>',
      phone: '017-771 0642',
      email: 'alice@example.com',
      projectName: 'Pavilion Square Luxury Residences',
      area: 'Bukit Bintang',
      intent: 'viewing',
      agentName: 'Christine Cheng',
      message: 'Interested in <b>penthouse</b>',
      createdAt: '2026-12-15T06:22:00.000Z',
    });

    expect(subject).toContain('Pavilion Square Luxury Residences');
    expect(text).toContain('Christine Cheng');
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('wa.me/60177710642');
    expect(html).toContain('Christine Cheng');
  });

  it('formats careers application email safely', () => {
    const { subject, text, html } = formatCareersApplicationEmail({
      id: 'app-1',
      firstName: 'Bob',
      lastName: 'Tan',
      phone: '012-345 6789',
      email: 'bob@example.com',
      income: 'RM 200k+',
      teamSize: '5',
      country: 'Malaysia',
      state: 'Kuala Lumpur',
      optIn: true,
      createdAt: '2026-12-15T06:22:00.000Z',
    });

    expect(subject).toContain('Bob Tan');
    expect(text).toContain('RM 200k+');
    expect(html).toContain('Bob Tan');
  });
});
