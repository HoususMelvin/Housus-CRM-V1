import { createServerClient } from '@/lib/supabase/server';
import { SettingsConsole } from '@/components/admin/SettingsConsole';

export const dynamic = 'force-dynamic';

const SETTING_META = [
  {
    key: 'sla_hours',
    label: 'Lead SLA Window (Hours)',
    description: 'Hours an assigned advisor has before an unaccepted lead rotates to the next advisor.',
    fallback: '2',
  },
  {
    key: 'rating_blend_pct',
    label: 'Rating Weight Blend (0–1)',
    description: 'Weighting factor between advisor rating and workload balance during lead assignment.',
    fallback: '0.5',
  },
  {
    key: 'new_agent_grace_count',
    label: 'New Advisor Grace Count',
    description: 'Initial assignments before full rating-based routing weight applies.',
    fallback: '5',
  },
  {
    key: 'agent_commission_split_pct',
    label: 'Default Agent Commission Split (0–1)',
    description: 'Default advisor share used in transaction commission split calculations (e.g. 0.7 = 70%).',
    fallback: '0.7',
  },
];

export default async function AdminSettingsPage() {
  const supabase = await createServerClient();
  const { data } = await supabase.from('settings').select('key, value');
  const map = new Map((data ?? []).map((r) => [r.key as string, String(r.value)]));

  const settings = SETTING_META.map((m) => ({
    key: m.key,
    label: m.label,
    description: m.description,
    value: map.get(m.key) ?? m.fallback,
  }));

  return <SettingsConsole settings={settings} />;
}
