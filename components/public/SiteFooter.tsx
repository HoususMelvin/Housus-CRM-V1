const LINKS = ['Listings', 'New Developments', 'Our People', 'Insights', 'About', 'Contact'];

export function SiteFooter() {
  return (
    <footer className="flex flex-col gap-4 bg-navy px-6 py-8 text-ivory md:px-12">
      <div className="flex flex-col gap-4 sm:flex-row sm:justify-between sm:gap-10">
        <div className="font-serif text-base tracking-[0.25em]">HOUSUS</div>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs opacity-75">
          {LINKS.map((l) => <span key={l}>{l}</span>)}
        </div>
      </div>
      <div className="h-px bg-ivory/15" />
      <div className="flex flex-col gap-1 text-xs opacity-55 sm:flex-row sm:justify-between">
        <span>43-2, Jln Telawi 3, Bangsar, 59100 Kuala Lumpur</span>
        <span>support@housus.co · © Housus</span>
      </div>
    </footer>
  );
}
