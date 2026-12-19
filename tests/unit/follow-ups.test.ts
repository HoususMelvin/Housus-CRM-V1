import { describe, expect, it } from 'vitest';
import {
  classifyFollowUpUrgency,
  computeFollowUpQueue,
  findQuietLeadsForNotification,
} from '@/lib/follow-ups';

describe('follow-ups engine', () => {
  const now = new Date('2026-12-19T12:00:00Z');

  it('classifies urgency thresholds accurately', () => {
    expect(classifyFollowUpUrgency(1)).toBe('on_track');
    expect(classifyFollowUpUrgency(4)).toBe('due_soon');
    expect(classifyFollowUpUrgency(7)).toBe('overdue');
  });

  it('sorts most overdue active deals first and excludes dead/closed deals', () => {
    const queue = computeFollowUpQueue(
      [
        {
          id: 'tx-1',
          clientName: 'Alice',
          propertyTitle: 'Royal Suites',
          currentStage: 'New Request',
          lastContactedAt: '2026-12-18T12:00:00Z',
          isDead: false,
        },
        {
          id: 'tx-2',
          clientName: 'Bob',
          propertyTitle: 'The Ashbourne',
          currentStage: 'In Progress',
          lastContactedAt: '2026-12-09T12:00:00Z',
          isDead: false,
        },
        {
          id: 'tx-3',
          clientName: 'ClosedClient',
          propertyTitle: 'Pavilion Square',
          currentStage: 'Closed',
          lastContactedAt: '2026-12-01T12:00:00Z',
          isDead: false,
        },
        {
          id: 'tx-4',
          clientName: 'DeadClient',
          propertyTitle: 'Aetas Taman Desa',
          currentStage: 'Applied',
          lastContactedAt: '2026-12-01T12:00:00Z',
          isDead: true,
        },
      ],
      now,
    );

    expect(queue).toHaveLength(2);
    expect(queue[0].id).toBe('tx-2');
    expect(queue[0].urgency).toBe('overdue');
    expect(queue[0].daysSinceContact).toBe(10);
    expect(queue[1].id).toBe('tx-1');
    expect(queue[1].urgency).toBe('on_track');
  });

  it('finds quiet leads >= 5 days for notifications', () => {
    const quiet = findQuietLeadsForNotification(
      [
        {
          id: 'tx-1',
          clientName: 'Alice',
          propertyTitle: 'Royal Suites',
          currentStage: 'New Request',
          lastContactedAt: '2026-12-17T12:00:00Z',
          isDead: false,
        },
        {
          id: 'tx-2',
          clientName: 'Bob',
          propertyTitle: 'The Ashbourne',
          currentStage: 'In Progress',
          lastContactedAt: '2026-12-12T12:00:00Z',
          isDead: false,
        },
      ],
      now,
      5,
    );

    expect(quiet).toHaveLength(1);
    expect(quiet[0].id).toBe('tx-2');
    expect(quiet[0].daysSinceContact).toBe(7);
  });
});
