import Link from 'next/link';
import { SiteHeader } from '@/components/public/SiteHeader';
import { PropertyCard } from '@/components/public/PropertyCard';
import { QuickInquiryBar } from '@/components/public/QuickInquiryBar';
import { ARTICLES } from '@/lib/market-insights-data';
import { createPublicClient } from '@/lib/supabase/public';
import { PROPERTY_FIELDS, type PublicProperty } from '@/lib/listings';

export const revalidate = 60;

export default async function HomePage() {
  const supabase = createPublicClient();
  const { data: recentListings, error: recentListingsError } = await supabase
    .from('properties')
    .select(PROPERTY_FIELDS)
    .eq('verification_status', 'verified')
    .eq('status', 'available')
    .order('created_at', { ascending: false })
    .limit(3);
  if (recentListingsError) console.error('Failed to load recent listings:', recentListingsError);
  const { data: newDevs, error: newDevsError } = await supabase
    .from('properties')
    .select(PROPERTY_FIELDS)
    .eq('verification_status', 'verified')
    .eq('status', 'available')
    .eq('listing_category', 'new_development')
    .limit(3);
  if (newDevsError) console.error('Failed to load new developments:', newDevsError);

  return (
    <div className="font-sans">
      <div className="relative">
        <div className="relative h-[420px] md:h-[640px]">
          <div className="absolute inset-0 bg-navy" />
          <div className="absolute inset-0 bg-gradient-to-b from-navy/0 to-navy/75" />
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
          <h2 className="font-serif text-2xl text-navy">Recently Listed</h2>
          <Link href="/listings" className="text-sm text-navy">View all →</Link>
        </div>
        <div className="my-3 h-px bg-sand" />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {(recentListings as PublicProperty[] ?? []).map((p) => <PropertyCard key={p.id} property={p} />)}
        </div>
      </section>

      <section className="px-12 py-6">
        <div className="flex items-baseline justify-between">
          <h2 className="font-serif text-2xl text-navy">Market Insights</h2>
          <Link href="/market-insights" className="text-sm text-navy">Read more →</Link>
        </div>
        <div className="my-3 h-px bg-sand" />
        <div className="flex flex-col">
          {ARTICLES.map((a) => (
            <div key={a.id} className="flex items-baseline justify-between gap-6 border-b border-stone py-4">
              <div className="font-serif text-base text-navy">{a.title}</div>
              <span className="whitespace-nowrap text-xs text-navy/50">{a.source} · {a.time}</span>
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
