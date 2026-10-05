import { SiteHeader } from '@/components/public/SiteHeader';
import { InsightsFeed } from '@/components/public/InsightsFeed';
import { fetchInsights } from '@/lib/market-insights';

export const revalidate = 1800;

export default async function MarketInsightsPage() {
  const items = (await fetchInsights()).slice(0, 10);

  return (
    <div className="font-sans">
      <SiteHeader />
      <div className="px-12 pt-14">
        <div className="flex items-center gap-3">
          <h1 className="font-serif text-4xl text-navy">Market Insights</h1>
          <span className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wide text-brick">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brick" />Live feed
          </span>
        </div>
        <p className="mt-3 max-w-lg text-sm text-navy/75">
          Curated news, rate updates, and trends shaping the Klang Valley property market.
        </p>
        <div className="my-7 h-px bg-sand" />
        <InsightsFeed items={items} />
      </div>
    </div>
  );
}
