'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { updateSetting } from '@/lib/actions/admin';

type SettingItem = {
  key: string;
  label: string;
  description: string;
  value: string;
};

export function SettingsConsole({ settings }: { settings: SettingItem[] }) {
  const router = useRouter();
  const [values, setValues] = useState<Record<string, string>>(
    Object.fromEntries(settings.map((s) => [s.key, s.value])),
  );
  const [feedback, setFeedback] = useState<string | null>(null);
  const [savingKey, setSavingKey] = useState<string | null>(null);

  async function handleSave(key: string) {
    setSavingKey(key);
    setFeedback(null);
    const res = await updateSetting(key, values[key] ?? '');
    setSavingKey(null);
    if (!res.ok) {
      setFeedback(res.error);
      return;
    }
    setFeedback(`Saved "${key}".`);
    router.refresh();
  }

  return (
    <div className="space-y-8">
      <div>
        <span className="micro-label text-oxblood">Routing &amp; SLA Configuration</span>
        <h1 className="mt-1 font-serif text-3xl text-onyx">System Settings</h1>
      </div>

      {feedback && (
        <div className="rounded-lg bg-alabaster px-4 py-3 text-xs text-onyx hairline-border">{feedback}</div>
      )}

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {settings.map((s) => (
          <div key={s.key} className="rounded-xl bg-alabaster/95 p-6 shadow-editorial hairline-border">
            <h2 className="font-serif text-xl text-onyx">{s.label}</h2>
            <p className="mt-1 text-xs text-onyx/65">{s.description}</p>
            <div className="mt-4 flex items-center gap-3">
              <input
                type="text"
                value={values[s.key] ?? ''}
                onChange={(e) => setValues((prev) => ({ ...prev, [s.key]: e.target.value }))}
                className="flex-1 rounded-lg bg-bone/70 px-3.5 py-2.5 text-sm text-onyx hairline-border focus:border-oxblood focus:outline-none"
              />
              <button
                type="button"
                disabled={savingKey === s.key}
                onClick={() => handleSave(s.key)}
                className="cursor-pointer rounded-lg bg-oxblood px-4 py-2.5 micro-label text-[9px] text-[#E8DED2] hover:bg-mahogany disabled:opacity-50"
              >
                {savingKey === s.key ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
