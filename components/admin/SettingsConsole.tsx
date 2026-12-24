'use client';

import { useRef, useState } from 'react';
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
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [savingAll, setSavingAll] = useState(false);

  function notify(msg: string) {
    setFeedback(msg);
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3500);
  }

  async function handleSave(key: string) {
    setSavingKey(key);
    setFeedback(null);
    const res = await updateSetting(key, values[key] ?? '');
    setSavingKey(null);
    if (!res.ok) {
      notify(res.error);
      return;
    }
    notify(`Saved "${key}".`);
    router.refresh();
  }

  async function handleSaveAll() {
    setSavingAll(true);
    setFeedback(null);
    for (const s of settings) {
      const res = await updateSetting(s.key, values[s.key] ?? '');
      if (!res.ok) {
        setSavingAll(false);
        notify(res.error);
        return;
      }
    }
    setSavingAll(false);
    notify('All routing and SLA settings saved.');
    router.refresh();
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="micro-label text-oxblood">Routing &amp; SLA Configuration</span>
          <h1 className="mt-1 font-serif text-3xl text-onyx">System Settings</h1>
        </div>
        <button
          type="button"
          disabled={savingAll}
          onClick={handleSaveAll}
          className="cursor-pointer rounded-lg bg-oxblood px-5 py-2.5 micro-label text-[10px] text-[#E8DED2] transition hover:bg-mahogany disabled:opacity-50"
        >
          {savingAll ? 'Saving All…' : 'Save All Settings'}
        </button>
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
                disabled={savingKey === s.key || savingAll}
                onClick={() => handleSave(s.key)}
                className="cursor-pointer rounded-lg bg-oxblood px-4 py-2.5 micro-label text-[9px] text-[#E8DED2] hover:bg-mahogany disabled:opacity-50"
              >
                {savingKey === s.key ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Floating Editorial Toast */}
      <div
        className={`pointer-events-none fixed bottom-6 right-6 z-50 max-w-sm rounded-xl border border-taupe/30 bg-mahogany px-5 py-4 text-[#E8DED2] shadow-2xl transition-all duration-300 ${
          toast ? 'translate-y-0 opacity-100' : 'translate-y-24 opacity-0'
        }`}
      >
        <p className="text-xs leading-relaxed">{toast}</p>
      </div>
    </div>
  );
}
