import Link from 'next/link';

const NAV = [
  { label: 'Listings', href: '/listings' },
  { label: 'New Dev', href: '/new-developments' },
  { label: 'Our People', href: '/agents' },
  { label: 'Insights', href: '/market-insights' },
  { label: 'About', href: '/about' },
  { label: 'Contact', href: '/contact' },
];

export function SiteHeader({ transparent = false }: { transparent?: boolean }) {
  return (
    <header
      className={
        transparent
          ? 'absolute top-0 left-0 right-0 z-10 flex items-center justify-between px-12 py-6'
          : 'flex items-center justify-between border-b border-stone px-12 py-5'
      }
    >
      <Link href="/" className={`font-serif text-lg tracking-[0.32em] ${transparent ? 'text-ivory' : 'text-navy'}`}>
        HOUSUS
      </Link>
      <nav className={`flex gap-7 text-sm ${transparent ? 'text-ivory' : 'text-navy'}`}>
        {NAV.map((item) => (
          <Link key={item.href} href={item.href}>{item.label}</Link>
        ))}
      </nav>
    </header>
  );
}
