'use client';
import { useState } from 'react';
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
  const [open, setOpen] = useState(false);
  const textColor = transparent ? 'text-ivory' : 'text-navy';

  return (
    <header
      className={
        transparent
          ? 'absolute top-0 left-0 right-0 z-10 px-6 py-6 md:px-12'
          : 'border-b border-stone px-6 py-5 md:px-12'
      }
    >
      <div className="flex items-center justify-between">
        <Link href="/" className={`font-serif text-lg tracking-[0.32em] ${textColor}`}>
          HOUSUS
        </Link>
        <nav className={`hidden gap-7 text-sm md:flex ${textColor}`}>
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="relative inline-block pb-1 transition-transform duration-300 ease-out hover:-translate-y-0.5 after:absolute after:bottom-0 after:left-0 after:h-px after:w-0 after:bg-sand after:transition-all after:duration-300 hover:after:w-full"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <button
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
          aria-expanded={open}
          className={`text-xl md:hidden ${textColor}`}
        >
          {open ? '✕' : '☰'}
        </button>
      </div>
      {open && (
        <nav className={`mt-4 flex flex-col gap-4 text-sm md:hidden ${textColor}`}>
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} onClick={() => setOpen(false)}>{item.label}</Link>
          ))}
        </nav>
      )}
    </header>
  );
}
