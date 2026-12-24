export interface ParsedAppointmentTitle {
  cleanTitle: string;
  completed: boolean;
  dealId: string | null;
}

const DEAL_TAG_RE = /\s*\[deal:([a-f0-9-]{8,36})\]/gi;
const DONE_TAG_RE = /\s*\[done\]/gi;

export function parseAppointmentTitle(raw: string): ParsedAppointmentTitle {
  const str = String(raw ?? '');
  let dealId: string | null = null;
  const dealMatch = /\[deal:([a-f0-9-]{8,36})\]/i.exec(str);
  if (dealMatch?.[1]) {
    dealId = dealMatch[1];
  }
  const completed = /\[done\]/i.test(str);
  const cleanTitle = str.replace(DEAL_TAG_RE, '').replace(DONE_TAG_RE, '').trim();
  return {
    cleanTitle: cleanTitle || 'Appointment',
    completed,
    dealId,
  };
}

export function formatAppointmentTitle(
  cleanTitle: string,
  opts?: { completed?: boolean; dealId?: string | null },
): string {
  const base = parseAppointmentTitle(cleanTitle).cleanTitle;
  const parts = [base];
  if (opts?.dealId) parts.push(`[deal:${opts.dealId}]`);
  if (opts?.completed) parts.push('[done]');
  return parts.join(' ');
}
