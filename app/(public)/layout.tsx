import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { FooterSlot } from '@/components/layout/FooterSlot';
import { CurrencyProvider } from '@/components/ui/CurrencyProvider';

const sans = localFont({
  src: [
    { path: '../../assets/fonts/metropolis/Metropolis-Light.woff2', weight: '300', style: 'normal' },
    { path: '../../assets/fonts/metropolis/Metropolis-Regular.woff2', weight: '400', style: 'normal' },
    { path: '../../assets/fonts/metropolis/Metropolis-RegularItalic.woff2', weight: '400', style: 'italic' },
    { path: '../../assets/fonts/metropolis/Metropolis-Medium.woff2', weight: '500', style: 'normal' },
    { path: '../../assets/fonts/metropolis/Metropolis-SemiBold.woff2', weight: '600', style: 'normal' },
    { path: '../../assets/fonts/metropolis/Metropolis-Bold.woff2', weight: '700', style: 'normal' },
    { path: '../../assets/fonts/metropolis/Metropolis-BoldItalic.woff2', weight: '700', style: 'italic' },
  ],
  variable: '--font-sans',
});

const serif = localFont({
  src: [
    { path: '../../assets/fonts/canela/canelaweb-thin.ttf', weight: '100', style: 'normal' },
    { path: '../../assets/fonts/canela/canelaweb-regular.woff', weight: '400', style: 'normal' },
    { path: '../../assets/fonts/canela/canelaweb-regularitalic.woff', weight: '400', style: 'italic' },
    { path: '../../assets/fonts/canela/canelaweb-medium.woff', weight: '500', style: 'normal' },
    { path: '../../assets/fonts/canela/canelaweb-mediumitalic.woff', weight: '500', style: 'italic' },
    { path: '../../assets/fonts/canela/canelaweb-bold.woff', weight: '700', style: 'normal' },
    { path: '../../assets/fonts/canela/canelaweb-black.woff', weight: '900', style: 'normal' },
  ],
  variable: '--font-serif',
});

const display = localFont({
  src: [
    { path: '../../assets/fonts/termina/Termina Test/TerminaTest-Light.otf', weight: '300', style: 'normal' },
    { path: '../../assets/fonts/termina/Termina Test/TerminaTest-Regular.otf', weight: '400', style: 'normal' },
    { path: '../../assets/fonts/termina/Termina Test/TerminaTest-Medium.otf', weight: '500', style: 'normal' },
    { path: '../../assets/fonts/termina/Termina Test/TerminaTest-Demi.otf', weight: '600', style: 'normal' },
    { path: '../../assets/fonts/termina/Termina Test/TerminaTest-Bold.otf', weight: '700', style: 'normal' },
  ],
  variable: '--font-display',
});

export const metadata: Metadata = {
  title: 'Housus Real Estate | Luxury property in Kuala Lumpur',
  description: 'Luxury new developments and resale homes in Kuala Lumpur. Filter by price, bedrooms and area, then speak to an agent.',
};

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${sans.variable} ${serif.variable} ${display.variable} flex min-h-screen flex-col bg-paper font-sans text-ink antialiased`}>
      <CurrencyProvider>
        <Navbar />
        <main className="flex-1 bg-paper">{children}</main>
        <FooterSlot>
          <Footer />
        </FooterSlot>
      </CurrencyProvider>
    </div>
  );
}
