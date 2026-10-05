import localFont from 'next/font/local';
import './globals.css';

const canela = localFont({ src: './fonts/Canela-Light.woff2', weight: '300', variable: '--font-canela' });
const avenir = localFont({ src: './fonts/AvenirNext-Regular.woff', weight: '400', variable: '--font-avenir' });

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${canela.variable} ${avenir.variable}`}>
      <body className="bg-ivory font-sans text-navy">{children}</body>
    </html>
  );
}
