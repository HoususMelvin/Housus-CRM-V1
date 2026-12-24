'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Upload, Plus, X, Check } from 'lucide-react';
import { completeAdvisorOnboarding, uploadAgentPhoto } from '@/lib/actions/profile';
import type { AgentProfileSummary } from '@/data/dashboard';

const SUGGESTED_AREAS = [
  'Damansara Heights',
  'Mont Kiara',
  'Bangsar',
  'KLCC',
  'TRX',
  'Desa ParkCity',
  'Bukit Tunku',
];

const SUGGESTED_SPECIALTIES = [
  'Luxury Residential',
  'New Launches',
  'Investment Advisory',
  'Commercial',
  'Expat Relocation',
];

function ChipField({
  label,
  values,
  suggestions,
  placeholder,
  onChange,
}: {
  label: string;
  values: string[];
  suggestions: string[];
  placeholder: string;
  onChange: (next: string[]) => void;
}) {
  const [draft, setDraft] = useState('');

  function addItem(raw: string) {
    const trimmed = raw.trim();
    if (!trimmed) return;
    if (values.some((v) => v.toLowerCase() === trimmed.toLowerCase())) return;
    onChange([...values, trimmed]);
    setDraft('');
  }

  function removeItem(item: string) {
    onChange(values.filter((v) => v !== item));
  }

  return (
    <div className="space-y-2.5">
      <label className="block micro-label text-[10px] text-onyx/75">{label}</label>
      <div className="flex flex-wrap gap-1.5">
        {values.map((item) => (
          <span
            key={item}
            className="inline-flex items-center gap-1.5 rounded-full bg-oxblood px-3 py-1 text-[11px] text-[#E8DED2]"
          >
            {item}
            <button
              type="button"
              onClick={() => removeItem(item)}
              aria-label={`Remove ${item}`}
              className="cursor-pointer opacity-80 hover:opacity-100"
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addItem(draft);
            }
          }}
          placeholder={placeholder}
          className="h-10 flex-1 rounded-lg bg-surface px-3 text-xs text-onyx hairline-border focus:border-oxblood focus:outline-none"
        />
        <button
          type="button"
          onClick={() => addItem(draft)}
          className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-bone px-3 text-xs text-onyx hairline-border transition hover:bg-alabaster"
        >
          <Plus className="h-3.5 w-3.5" />
          Add
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {suggestions
          .filter((s) => !values.some((v) => v.toLowerCase() === s.toLowerCase()))
          .map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => addItem(s)}
              className="cursor-pointer rounded-full bg-bone/80 px-2.5 py-1 text-[10px] text-onyx/75 hairline-border transition hover:border-oxblood hover:text-oxblood"
            >
              + {s}
            </button>
          ))}
      </div>
    </div>
  );
}

export function AdvisorOnboardingForm({
  profile,
  mode = 'onboarding',
  onSaved,
}: {
  profile: AgentProfileSummary;
  mode?: 'onboarding' | 'profile';
  onSaved?: () => void;
}) {
  const router = useRouter();
  const initialName =
    profile.name.trim().toLowerCase() === profile.email.trim().toLowerCase() ? '' : profile.name;

  const [name, setName] = useState(initialName);
  const [phone, setPhone] = useState(profile.phone === '—' ? '' : profile.phone);
  const [renNumber, setRenNumber] = useState(profile.renNumber ?? '');
  const [photoUrl, setPhotoUrl] = useState<string | null>(profile.photoUrl);
  const [coverageAreas, setCoverageAreas] = useState<string[]>(profile.focusAreas);
  const [specialties, setSpecialties] = useState<string[]>(profile.specialties);
  const [quote, setQuote] = useState(profile.quote ?? '');
  const [blurb, setBlurb] = useState(profile.blurb ?? '');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  async function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    const fd = new FormData();
    fd.append('file', file);
    const res = await uploadAgentPhoto(fd);
    setUploading(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setPhotoUrl(res.url);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSavedMsg(null);
    setSaving(true);
    const res = await completeAdvisorOnboarding({
      name,
      phone,
      renNumber,
      photoUrl,
      coverageAreas,
      specialties,
      blurb,
      quote,
    });
    setSaving(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    if (mode === 'onboarding') {
      router.push('/dashboard');
      router.refresh();
      return;
    }
    setSavedMsg('Advisor profile updated.');
    onSaved?.();
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 rounded-2xl bg-alabaster/95 p-6 shadow-editorial hairline-border sm:p-8">
      <div className="flex flex-col gap-4 border-b border-line pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="micro-label text-oxblood">
            {mode === 'onboarding' ? 'Step 2 of 2 · Advisor Profile' : 'Edit Advisor Profile'}
          </span>
          <h2 className="mt-1 font-serif text-2xl text-onyx">
            {mode === 'onboarding' ? 'Complete Your Advisor Profile' : 'Public & Routing Details'}
          </h2>
          <p className="mt-1 text-xs text-onyx/65">
            {mode === 'onboarding'
              ? 'Add your contact details, REN number, photo, and enclaves before entering the CRM.'
              : 'Keep your contact details, REN registration, photo, and enclaves up to date.'}
          </p>
        </div>

        {/* Photo Upload */}
        <div className="flex items-center gap-4">
          {photoUrl ? (
            <img
              src={photoUrl}
              alt={name || 'Advisor photo'}
              className="h-16 w-16 rounded-full border border-taupe/40 object-cover"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-full border border-taupe/40 bg-mahogany font-serif text-lg text-[#E8DED2]">
              {profile.initials}
            </div>
          )}
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-bone px-3.5 py-2 micro-label text-[10px] text-onyx hairline-border transition hover:border-oxblood hover:text-oxblood">
            <Upload className="h-3.5 w-3.5" />
            {uploading ? 'Uploading…' : photoUrl ? 'Change Photo' : 'Upload Photo'}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={uploading}
              onChange={handlePhotoChange}
              className="hidden"
            />
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="advisor-name" className="block micro-label text-[10px] text-onyx/75">
            Full Name *
          </label>
          <input
            id="advisor-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Sarah Lim"
            className="h-11 w-full rounded-lg bg-surface px-3.5 text-sm text-onyx hairline-border focus:border-oxblood focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="advisor-phone" className="block micro-label text-[10px] text-onyx/75">
            Phone / WhatsApp *
          </label>
          <input
            id="advisor-phone"
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="e.g. +60123456789"
            className="h-11 w-full rounded-lg bg-surface px-3.5 text-sm text-onyx hairline-border focus:border-oxblood focus:outline-none"
          />
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <label htmlFor="advisor-ren" className="block micro-label text-[10px] text-onyx/75">
            REN Number
          </label>
          <input
            id="advisor-ren"
            type="text"
            value={renNumber}
            onChange={(e) => setRenNumber(e.target.value)}
            placeholder="e.g. REN 12345"
            className="h-11 w-full rounded-lg bg-surface px-3.5 text-sm text-onyx hairline-border focus:border-oxblood focus:outline-none"
          />
        </div>
      </div>

      <ChipField
        label="Coverage Areas"
        values={coverageAreas}
        suggestions={SUGGESTED_AREAS}
        placeholder="Add an enclave (e.g. Damansara Heights)"
        onChange={setCoverageAreas}
      />

      <ChipField
        label="Specialties"
        values={specialties}
        suggestions={SUGGESTED_SPECIALTIES}
        placeholder="Add a specialty (e.g. Luxury Residential)"
        onChange={setSpecialties}
      />

      <div className="space-y-1.5">
        <label htmlFor="advisor-quote" className="block micro-label text-[10px] text-onyx/75">
          Personal Quote
        </label>
        <input
          id="advisor-quote"
          type="text"
          value={quote}
          onChange={(e) => setQuote(e.target.value)}
          placeholder="A short philosophy or client promise..."
          className="h-11 w-full rounded-lg bg-surface px-3.5 text-sm text-onyx hairline-border focus:border-oxblood focus:outline-none"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="advisor-blurb" className="block micro-label text-[10px] text-onyx/75">
          Bio / Blurb
        </label>
        <textarea
          id="advisor-blurb"
          rows={3}
          value={blurb}
          onChange={(e) => setBlurb(e.target.value)}
          placeholder="Briefly describe your background, market focus, and experience..."
          className="w-full rounded-lg bg-surface px-3.5 py-2.5 text-sm text-onyx hairline-border focus:border-oxblood focus:outline-none"
        />
      </div>

      {error && <p className="text-xs text-oxblood">{error}</p>}
      {savedMsg && (
        <p className="inline-flex items-center gap-1.5 text-xs text-emerald-700">
          <Check className="h-3.5 w-3.5" />
          {savedMsg}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
        <button
          type="submit"
          disabled={saving || uploading}
          className="h-11 cursor-pointer rounded-lg bg-oxblood px-6 micro-label text-[10px] text-[#E8DED2] transition hover:bg-mahogany disabled:opacity-60"
        >
          {saving
            ? 'Saving…'
            : mode === 'onboarding'
              ? 'Save & Enter Dashboard'
              : 'Save Profile Changes'}
        </button>
      </div>
    </form>
  );
}
