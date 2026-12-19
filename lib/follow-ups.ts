import type { FollowUpTask, FollowUpUrgency } from '@/data/dashboard';

export interface FollowUpSourceTransaction {
  id: string;
  clientName: string;
  propertyTitle: string;
  currentStage: string;
  lastContactedAt: string;
  isDead: boolean;
}

export const QUIET_LEAD_WARNING_DAYS = 3;
export const QUIET_LEAD_OVERDUE_DAYS = 7;

export function getDaysSinceContact(lastContactedAt: string, now: Date = new Date()): number {
  const ts = new Date(lastContactedAt).getTime();
  if (Number.isNaN(ts)) return 0;
  return Math.max(0, Math.floor((now.getTime() - ts) / 86_400_000));
}

export function classifyFollowUpUrgency(daysSinceContact: number): FollowUpUrgency {
  if (daysSinceContact >= QUIET_LEAD_OVERDUE_DAYS) return 'overdue';
  if (daysSinceContact >= QUIET_LEAD_WARNING_DAYS) return 'due_soon';
  return 'on_track';
}

function recommendedActionForStage(stage: string, urgency: FollowUpUrgency): string {
  if (urgency === 'overdue') {
    return `Quiet for 7+ days — send a check-in or schedule a call`;
  }
  switch (stage) {
    case 'New Request':
      return 'Qualify budget & preferred viewing slot';
    case 'Applied':
    case 'Client Selected':
      return 'Share unit floor plans & financing estimate';
    case 'In Progress':
      return 'Confirm viewing feedback or next unit shortlist';
    case 'Docs Pending':
      return 'Follow up on booking form & loan documents';
    default:
      return 'Log touchpoint to keep deal momentum warm';
  }
}

/**
 * Build a prioritized list of follow-up tasks from active transactions,
 * sorting quiet/overdue leads to the top.
 */
export function computeFollowUpQueue(
  transactions: FollowUpSourceTransaction[],
  now: Date = new Date(),
  limit: number = 8,
): FollowUpTask[] {
  const active = transactions.filter((t) => !t.isDead && t.currentStage !== 'Closed');

  const enriched = active.map((t) => {
    const daysSinceContact = getDaysSinceContact(t.lastContactedAt, now);
    const urgency = classifyFollowUpUrgency(daysSinceContact);
    const tag =
      urgency === 'overdue'
        ? `Overdue ${daysSinceContact}d`
        : urgency === 'due_soon'
          ? `Quiet ${daysSinceContact}d`
          : t.currentStage;

    return {
      id: t.id,
      title: `Follow up with ${t.clientName} (${t.propertyTitle})`,
      tag,
      urgency,
      daysSinceContact,
      stage: t.currentStage,
      recommendedAction: recommendedActionForStage(t.currentStage, urgency),
      completed: false,
    };
  });

  enriched.sort((a, b) => b.daysSinceContact - a.daysSinceContact);
  return enriched.slice(0, limit);
}

/**
 * Return transactions that should trigger a quiet-lead website notification
 * (defaults to >= 5 days without contact).
 */
export function findQuietLeadsForNotification(
  transactions: FollowUpSourceTransaction[],
  now: Date = new Date(),
  thresholdDays: number = 5,
): Array<FollowUpSourceTransaction & { daysSinceContact: number }> {
  return transactions
    .filter((t) => !t.isDead && t.currentStage !== 'Closed')
    .map((t) => ({
      ...t,
      daysSinceContact: getDaysSinceContact(t.lastContactedAt, now),
    }))
    .filter((t) => t.daysSinceContact >= thresholdDays)
    .sort((a, b) => b.daysSinceContact - a.daysSinceContact);
}
