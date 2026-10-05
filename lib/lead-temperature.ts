export type LeadTemperature = 'hot' | 'warm' | 'cold' | null;

export function getLeadTemperature(lastContactedAt: string, isDead: boolean, now: Date = new Date()): LeadTemperature {
  if (isDead) return null;
  const days = (now.getTime() - new Date(lastContactedAt).getTime()) / 86_400_000;
  if (days <= 7) return 'hot';
  if (days <= 30) return 'warm';
  return 'cold';
}
