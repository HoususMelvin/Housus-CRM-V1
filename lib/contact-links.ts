export function normalizeMalaysiaPhoneDigits(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const digits = phone.replace(/[^\d]/g, '');
  if (digits.length < 7) return null;
  if (digits.startsWith('0')) {
    return `60${digits.slice(1)}`;
  }
  return digits;
}

export function toWhatsAppHref(phone: string | null | undefined, message?: string): string | null {
  const digits = normalizeMalaysiaPhoneDigits(phone);
  if (!digits) return null;
  const base = `https://wa.me/${digits}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export function toTelHref(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const cleaned = phone.replace(/[^\d+]/g, '');
  return cleaned.length >= 7 ? `tel:${cleaned}` : null;
}

export function toMailtoHref(email: string | null | undefined, subject?: string): string | null {
  const trimmed = (email ?? '').trim();
  if (!trimmed || !trimmed.includes('@')) return null;
  return subject ? `mailto:${trimmed}?subject=${encodeURIComponent(subject)}` : `mailto:${trimmed}`;
}
