import { SiteHeader } from '@/components/public/SiteHeader';
import { ARTICLES } from '@/lib/market-insights-data';

export default function MarketInsightsPage() {
  return (
    <div className="font-sans">
      <SiteHeader />
      <div className="px-12 pt-14">
        <h1 className="font-serif text-4xl text-navy">Market Insights</h1>
        <p className="mt-3 max-w-lg text-sm text-navy/75">
          Curated news, rate updates, and trends shaping the Klang Valley property market.
        </p>
        <div className="my-7 h-px bg-sand" />
        <div className="flex flex-col">
          {ARTICLES.map((a) => (
            <div key={a.id} className="flex items-baseline justify-between gap-6 border-b border-stone py-4">
              <div className="flex items-center gap-2.5">
                {a.featured && (
                  <span className="rounded bg-sand px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-navy">Featured</span>
                )}
                <div className="font-serif text-base text-navy">{a.title}</div>
              </div>
              {a.url ? (
                <a href={a.url} target="_blank" rel="noopener" className="whitespace-nowrap text-xs text-navy/50">{a.source} · {a.time}</a>
              ) : (
                <span className="whitespace-nowrap text-xs text-navy/50">{a.source} · {a.time}</span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
