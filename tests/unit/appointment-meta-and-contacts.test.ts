import { describe, it, expect } from 'vitest';
import { formatAppointmentTitle, parseAppointmentTitle } from '../../lib/appointment-meta';
import {
  normalizeMalaysiaPhoneDigits,
  toMailtoHref,
  toTelHref,
  toWhatsAppHref,
} from '../../lib/contact-links';

describe('appointment-meta helpers', () => {
  it('round-trips cleanTitle, dealId, and completed markers without leaking tags', () => {
    const encoded = formatAppointmentTitle('Pavilion Square Viewing', {
      dealId: '1eb1f8a2-542a-4b69-bbb1-9ad1b4751279',
      completed: true,
    });
    expect(encoded).toBe(
      'Pavilion Square Viewing [deal:1eb1f8a2-542a-4b69-bbb1-9ad1b4751279] [done]',
    );

    const parsed = parseAppointmentTitle(encoded);
    expect(parsed).toEqual({
      cleanTitle: 'Pavilion Square Viewing',
      dealId: '1eb1f8a2-542a-4b69-bbb1-9ad1b4751279',
      completed: true,
    });

    // Re-encoding already-tagged string never duplicates tags
    const reencoded = formatAppointmentTitle(encoded, {
      dealId: '1eb1f8a2-542a-4b69-bbb1-9ad1b4751279',
      completed: false,
    });
    expect(reencoded).toBe('Pavilion Square Viewing [deal:1eb1f8a2-542a-4b69-bbb1-9ad1b4751279]');
  });
});

describe('contact-links helpers', () => {
  it('normalizes Malaysian local 01x phone numbers to 601x for WhatsApp links', () => {
    expect(normalizeMalaysiaPhoneDigits('012-345 6789')).toBe('60123456789');
    expect(normalizeMalaysiaPhoneDigits('+60 17-771 0642')).toBe('60177710642');
    expect(toWhatsAppHref('012-345 6789', 'Hi Marcus')).toBe(
      'https://wa.me/60123456789?text=Hi%20Marcus',
    );
    expect(toTelHref('+60 17-771 0642')).toBe('tel:+60177710642');
    expect(toMailtoHref('client@example.com', 'Housus')).toBe(
      'mailto:client@example.com?subject=Housus',
    );
    expect(toWhatsAppHref('—')).toBeNull();
    expect(toMailtoHref('—')).toBeNull();
  });
});
