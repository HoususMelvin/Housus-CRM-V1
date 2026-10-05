import Link from 'next/link';
import { SiteHeader } from '@/components/public/SiteHeader';
import { PropertyCard } from '@/components/public/PropertyCard';
import { QuickInquiryBar } from '@/components/public/QuickInquiryBar';
import { fetchInsights } from '@/lib/market-insights';
import { createPublicClient } from '@/lib/supabase/public';
import { PROPERTY_FIELDS, type PublicProperty } from '@/lib/listings';

export const revalidate = 60;

const HERO_PHOTO = 'https://fodfcxkmsuanovbpggql.supabase.co/storage/v1/object/public/property-photos/site/home-hero.png';

type Testimonial = { id: string; client_name: string; client_area: string | null; stars: number; comment: string | null };

export default async function HomePage() {
  const supabase = createPublicClient();
  const { data: newDevs, error: newDevsError } = await supabase
    .from('properties')
    .select(PROPERTY_FIELDS)
    .eq('verification_status', 'verified')
    .eq('status', 'available')
    .eq('listing_category', 'new_development')
    .limit(3);
  if (newDevsError) console.error('Failed to load new developments:', newDevsError);

  const { data: testimonials, error: testimonialsError } = await supabase
    .from('agent_reviews')
    .select('id, client_name, client_area, stars, comment')
    .eq('is_published', true)
    .order('created_at', { ascending: false })
    .limit(3);
  if (testimonialsError) console.error('Failed to load testimonials:', testimonialsError);

  const insights = (await fetchInsights()).slice(0, 4);

  return (
    <div className="font-sans">
      <div className="relative">
        <div className="relative h-[420px] md:h-[640px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={HERO_PHOTO} alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-navy/0 to-navy/35" />
          <SiteHeader transparent />
          <div className="absolute bottom-10 left-6 right-6 max-w-xl font-serif text-4xl leading-tight text-ivory md:bottom-36 md:left-12 md:right-auto md:text-5xl">
            Curated Homes.<br />Timeless Investments.
          </div>
        </div>
        <QuickInquiryBar />
      </div>

      <section className="px-12 pb-8 pt-20">
        <div className="flex items-baseline justify-between">
          <h2 className="font-serif text-2xl text-navy">New Developments</h2>
          <Link href="/new-developments" className="text-sm text-navy">View all →</Link>
        </div>
        <div className="my-3 h-px bg-sand" />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {(newDevs as PublicProperty[] ?? []).map((p) => <PropertyCard key={p.id} property={p} />)}
        </div>
      </section>

      <section className="px-12 py-6">
        <div className="flex items-baseline justify-between">
          <h2 className="font-serif text-2xl text-navy">Customer Feedbacks</h2>
          <Link href="/agents" className="text-sm text-navy">Read more →</Link>
        </div>
        <div className="my-3 h-px bg-sand" />
        {(testimonials ?? []).length === 0 ? (
          <p className="py-8 text-center text-sm text-navy/40">New to Housus — check back soon for client feedback.</p>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            {(testimonials as Testimonial[]).map((t) => (
              <div key={t.id} className="flex flex-col gap-2.5 rounded-md border border-stone p-5">
                <div className="text-sand">{'★'.repeat(Math.round(t.stars))}</div>
                {t.comment && <p className="font-serif text-sm text-navy">&quot;{t.comment}&quot;</p>}
                <div className="flex items-center gap-1.5 text-xs text-navy/60">
                  <span>— {t.client_name}{t.client_area ? `, ${t.client_area}` : ''}</span>
                  <span title="Verified client" className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-navy">
                    <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="#F8F6F2" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="px-12 py-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h2 className="font-serif text-2xl text-navy">Market Insights</h2>
            <span className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wide text-brick">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brick" />Live feed
            </span>
          </div>
          <Link href="/market-insights" className="text-sm text-navy">Read more →</Link>
        </div>
        <div className="my-3 h-px bg-sand" />
        <div className="flex flex-col">
          {insights.map((a) => (
            <div key={a.id} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-stone py-4">
              {a.url ? (
                <a href={a.url} target="_blank" rel="noopener" className="font-serif text-base text-navy hover:underline">{a.title}</a>
              ) : (
                <div className="font-serif text-base text-navy">{a.title}</div>
              )}
              <span className="whitespace-nowrap text-xs text-navy/50">{a.source}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="px-12 py-10 text-center">
        <div className="mx-auto mb-7 h-px w-32 bg-sand" />
        <p className="font-serif text-xl text-navy">&quot;Curated. Trusted. Timeless. Personal. Elevated.&quot;</p>
        <Link href="/about" className="mx-auto mt-4 block w-fit rounded-md border border-navy px-5 py-2.5 text-sm font-medium text-navy">
          Learn more about us
        </Link>
      </section>
    </div>
  );
}
