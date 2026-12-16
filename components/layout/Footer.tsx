import Link from "next/link";
import Image from "next/image";
import { AGENCY } from "@/lib/utils";
import { CurrencySelect } from "@/components/ui/CurrencySelect";
import houseV2Cream from "@/assets/house-v2-cream.svg";

// Footer from Aariz's mock-up "9c Faded logo in the website footer" (4 Dec): Rich Mahogany background, cream text,
// HOUSUS / REAL ESTATE with the address on the left, three link columns, and the logo's house drawing faded on the right.
const columns = [
  {
    title: "Properties",
    links: [
      { href: "/properties", label: "Buy" },
      { href: "/new-launches", label: "New launches" },
    ],
  },
  {
    title: "Housus",
    links: [
      { href: "/about", label: "About" },
      { href: "/agents", label: "Our Team" },
      { href: "/careers", label: "Careers" },
    ],
  },
  {
    title: "Contact",
    links: [
      { href: "/#contact", label: "Book a viewing" },
      { href: "/contact", label: "Contact us" },
    ],
  },
];

// The house drawing, cut from the large logo (assets/logo-blown-up.jpg, 2048x2048; drawing at x652 y248, 786x1036 px) so it stays sharp
// (Aariz, 4 Dec). 22% of the footer width, 7% in from the right, roof at the top and the bottom running off the footer.
// On phones it is 45% of the width, beside the link lists, standing on the line above the copyright (Aariz, 4 Dec).
// The logo's background is the footer colour, so fading the whole picture leaves no visible box.
function FadedHouse() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute right-[7%] top-1 hidden w-[22%] overflow-hidden opacity-[0.12] md:block"
    >
      <Image src={houseV2Cream} alt="" className="h-auto w-full" />
    </div>
  );
}

export function Footer() {
  // From 1024px the footer is 4 times as wide as it is tall (capped at 520px tall); made smaller than the mock-up's 3:1 (Aariz, 4 Dec).
  return (
    <footer className="relative flex flex-col justify-between overflow-hidden bg-[#2E0F10] text-[#E8DED2] lg:min-h-[min(25vw,520px)]">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-black/40" />
      <FadedHouse />
      <div className="container-site relative grid w-full gap-10 pb-12 pt-16 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr] lg:pt-[4.5vw]">
        <Image
          src={houseV2Cream}
          alt=""
          aria-hidden
          className="pointer-events-none absolute bottom-0 right-4 w-[45%] opacity-[0.12] sm:right-6 md:hidden"
        />
        <div>
          <Link href="/" aria-label="Housus Real Estate, home" className="inline-block">
            <span className="block font-serif text-4xl tracking-[0.25em] lg:text-[clamp(40px,3.6vw,64px)]">HOUSUS</span>
            <span className="mt-3 block text-center text-xs font-semibold uppercase tracking-[0.2em]">Real Estate</span>
          </Link>
          <p className="mt-8 max-w-xs text-sm leading-relaxed">{AGENCY.address}</p>
          <a href={AGENCY.phoneHref} className="mt-1 inline-block text-sm underline-offset-4 hover:underline">
            {AGENCY.phoneDisplay}
          </a>
        </div>
        {columns.map((c) => (
          <div key={c.title} className="flex flex-col gap-3 text-[15px]">
            <span className="mb-1 text-xs font-semibold uppercase tracking-[0.2em]">{c.title}</span>
            {c.links.map((l) => (
              <Link key={l.href + l.label} href={l.href} className="underline-offset-4 hover:underline">
                {l.label}
              </Link>
            ))}
          </div>
        ))}
      </div>
      <div className="container-site relative w-full">
        <div className="flex flex-col gap-3 border-t border-[#E8DED2]/20 py-6 text-xs sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-1">
            <span>© {new Date().getFullYear()} {AGENCY.legalName} ({AGENCY.name})</span>
            <span className="text-[#E8DED2]/70">Agency registration {AGENCY.registration}</span>
          </div>
          <div className="flex items-center gap-4">
            <CurrencySelect tone="dark" />
            <Link href="/privacy" className="underline-offset-4 hover:underline">
              Privacy Policy
            </Link>
            <Link href="/auth/login" className="underline-offset-4 hover:underline">
              Agent login
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
