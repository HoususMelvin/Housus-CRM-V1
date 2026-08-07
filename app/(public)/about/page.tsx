import { SiteHeader } from '@/components/public/SiteHeader';
import { LeadForm } from '@/components/public/LeadForm';

const ESSENCE = [
  { n: '01', label: 'Vision', headline: 'To be the name you trust with your most important property decisions.' },
  { n: '02', label: 'Mission', headline: 'To make buying, selling, or renting a home feel simple and stress-free.' },
  { n: '03', label: 'Values', headline: 'Honesty, care, and a personal touch, together with you.' },
];

export default function AboutPage() {
  return (
    <div className="font-sans">
      <SiteHeader />
      <div className="relative flex h-[300px] flex-col justify-center bg-navy px-12">
        <h1 className="font-serif text-4xl text-ivory">About Housus</h1>
        <p className="mt-3 text-sm uppercase tracking-widest text-sand">A New Standard For KL Real Estate</p>
      </div>

      <div className="px-12 py-14">
        <p className="font-serif text-2xl italic text-navy">
          &quot;Buying or selling a home deserves the same care and discretion as any major life decision.&quot;
        </p>
        <p className="mt-5 max-w-2xl text-sm leading-relaxed text-navy/75">
          What began as three partners working closely with a handful of clients has grown into a boutique agency
          trusted across Kuala Lumpur — but the approach hasn&apos;t changed. Our agents pair local market expertise
          with a quiet, personal approach, curating properties and guidance for clients who value substance over noise.
        </p>
      </div>

      <div className="px-12">
        <div className="mb-11 h-px bg-sand" />
        <h2 className="mb-9 max-w-xl font-serif text-3xl text-navy">We know how much this decision means to you</h2>
        <div className="grid grid-cols-3 gap-5">
          {ESSENCE.map((e) => (
            <div key={e.n} className="rounded-lg bg-cream p-9">
              <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-full bg-navy font-serif text-ivory">{e.n}</div>
              <div className="text-xs font-medium uppercase tracking-widest text-navy/60">{e.label}</div>
              <p className="mt-2.5 font-serif text-lg leading-snug text-navy">{e.headline}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-center px-12 py-14">
        <div className="w-full max-w-2xl rounded-lg bg-cream p-10 text-center">
          <h2 className="font-serif text-2xl text-navy">Start your journey</h2>
          <p className="my-3 text-sm text-navy/65">Tell us a little about what you need and an agent will reach out.</p>
          <div className="text-left">
            <LeadForm submitLabel="Start your journey →" showMessage={false} />
          </div>
        </div>
      </div>
    </div>
  );
}
