export type LeadInput = { name: string; email: string; phone: string };

export function validateLead(input: LeadInput): { ok: true } | { ok: false; error: string } {
  if (!input.name.trim()) return { ok: false, error: 'Name is required.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) return { ok: false, error: 'A valid email is required.' };
  return { ok: true };
}
