const LINKS = ['Listings', 'New Developments', 'Our People', 'Insights', 'About', 'Contact'];

export function SiteFooter() {
  return (
    <footer className="flex flex-col gap-4 bg-navy px-12 py-8 text-ivory">
      <div className="flex justify-between gap-10">
        <div className="font-serif text-base tracking-[0.25em]">HOUSUS</div>
        <div className="flex gap-6 text-xs opacity-75">
          {LINKS.map((l) => <span key={l}>{l}</span>)}
        </div>
      </div>
      <div className="h-px bg-ivory/15" />
      <div className="flex justify-between text-xs opacity-55">
        <span>43-2, Jln Telawi 3, Bangsar, 59100 Kuala Lumpur</span>
        <span>support@housus.co · © Housus</span>
      </div>
    </footer>
  );
}
