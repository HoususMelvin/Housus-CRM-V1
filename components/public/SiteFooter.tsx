import Link from 'next/link';

const LINKS = [
  { label: 'Listings', href: '/listings' },
  { label: 'New Developments', href: '/new-developments' },
  { label: 'Our People', href: '/agents' },
  { label: 'Insights', href: '/market-insights' },
  { label: 'About', href: '/about' },
  { label: 'Contact', href: '/contact' },
];

export function SiteFooter() {
  return (
    <footer className="flex flex-col gap-4 bg-navy px-6 py-8 text-ivory md:px-12">
      <div className="flex flex-col gap-4 sm:flex-row sm:justify-between sm:gap-10">
        <Link href="/" className="font-serif text-base tracking-[0.25em]">HOUSUS</Link>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs opacity-75">
          {LINKS.map((l) => <Link key={l.href} href={l.href} className="hover:opacity-100">{l.label}</Link>)}
        </div>
      </div>
      <div className="h-px bg-ivory/15" />
      <div className="flex flex-col gap-1 text-xs opacity-55 sm:flex-row sm:justify-between">
        <span>43-2, Jln Telawi 3, Bangsar, 59100 Kuala Lumpur</span>
        <span className="flex gap-3">
          <span>support@housus.co · © Housus</span>
          <Link href="/auth/login" className="hover:opacity-100">Agent Login</Link>
        </span>
      </div>
    </footer>
  );
}
