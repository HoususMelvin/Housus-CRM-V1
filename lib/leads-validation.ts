export type LeadInput = { name: string; email: string; phone: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateLead(input: LeadInput): { ok: true } | { ok: false; error: string } {
  if (!input.name.trim()) return { ok: false, error: 'Name is required.' };
  const email = input.email.trim();
  const phone = input.phone.trim();
  if (!email && !phone) return { ok: false, error: 'An email or phone number is required.' };
  if (email && !EMAIL_RE.test(email)) return { ok: false, error: 'A valid email is required.' };
  return { ok: true };
}
