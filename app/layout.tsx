import { Lora, Jost } from 'next/font/google';
import './globals.css';

// ponytail: Lora has no 300 weight on Google Fonts; brief's ['300','400','500','600'] fails next/font validation, so 300 is dropped here.
const lora = Lora({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-lora' });
const jost = Jost({ subsets: ['latin'], weight: ['300', '400', '500', '600', '700'], variable: '--font-jost' });

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${lora.variable} ${jost.variable}`}>
      <body className="bg-ivory font-sans text-navy">{children}</body>
    </html>
  );
}
