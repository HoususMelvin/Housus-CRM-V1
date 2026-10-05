import { SiteHeader } from '@/components/public/SiteHeader';
import { LeadForm } from '@/components/public/LeadForm';
import { JourneyTimeline } from '@/components/public/JourneyTimeline';

const ESSENCE = [
  { n: '01', label: 'Vision', headline: 'To be the name you trust with your most important property decisions.', caption: 'The kind of trust you keep coming back for.' },
  { n: '02', label: 'Mission', headline: 'To make buying, selling, or renting a home feel simple and stress-free.', caption: 'Clear guidance, every step of the way.' },
  { n: '03', label: 'Values', headline: 'Honesty, care, and a personal touch, together with you.', caption: "The way we'd want to be treated ourselves." },
];

const HERO_PHOTO = 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1600&q=80';
const STORY_PHOTO = 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=800&q=80';

export default function AboutPage() {
  return (
    <div className="font-sans">
      <SiteHeader />
      <div className="relative flex h-[300px] flex-col justify-center overflow-hidden px-12">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={HERO_PHOTO} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-navy/70" />
        <h1 className="relative font-serif text-4xl text-ivory">About Housus</h1>
        <p className="relative mt-3 text-sm uppercase tracking-widest text-sand">A New Standard For KL Real Estate</p>
      </div>

      <div className="flex flex-col gap-8 px-12 py-14 md:flex-row md:items-center">
        <div className="flex-1">
          <p className="font-serif text-2xl italic text-[#C1652E]">
            &quot;Buying or selling a home deserves the same care and discretion as any major life decision.&quot;
          </p>
          <p className="mt-5 max-w-2xl text-sm leading-relaxed text-navy/75">
            What began as three partners working closely with a handful of clients has grown into a boutique agency
            trusted across Kuala Lumpur — but the approach hasn&apos;t changed. Our agents pair local market expertise
            with a quiet, personal approach, curating properties and guidance for clients who value substance over noise.
          </p>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={STORY_PHOTO} alt="" className="h-[220px] w-full rounded-md object-cover md:h-[280px] md:w-[320px] md:flex-shrink-0" />
      </div>

      <div className="px-12">
        <div className="mb-11 h-px bg-sand" />
        <h2 className="mb-9 max-w-xl font-serif text-3xl text-navy">We know how much this decision means to you</h2>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          {ESSENCE.map((e) => (
            <div key={e.n} className="rounded-lg bg-cream p-9">
              <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-full bg-[#E8804A] font-serif text-ivory">{e.n}</div>
              <div className="text-xs font-medium uppercase tracking-widest text-[#C1652E]">{e.label}</div>
              <p className="mt-2.5 font-serif text-lg leading-snug text-navy">{e.headline}</p>
              <p className="mt-3 text-xs leading-relaxed text-navy/55">{e.caption}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="px-12">
        <div className="my-11 h-px bg-sand" />
        <h2 className="mb-2 text-center font-serif text-2xl text-navy">The Housus Journey</h2>
        <JourneyTimeline />
      </div>

      <div className="flex justify-center px-12 py-14">
        <div className="w-full max-w-2xl rounded-lg bg-cream p-10 text-center">
          <h2 className="font-serif text-2xl text-navy">Start your journey</h2>
          <p className="my-3 text-sm text-navy/65">Tell us a little about what you need and an agent will reach out.</p>
          <div className="text-left">
            <LeadForm submitLabel="Start your journey →" showMessage={false} showPreferences />
          </div>
        </div>
      </div>
    </div>
  );
}
