import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { SiteFooter, SiteHeader } from '@/features/theses/SiteHeader';
import { fontOpenSauceOne } from './fonts';
import './globals.css';

export const metadata: Metadata = {
  title: 'Theses | 01Resolved',
  description: 'Wallet-signed price calls on ownership coins, scored on the CoinGecko price at 00:00 UTC.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang='en'>
      <body
        className={`${fontOpenSauceOne.variable} flex min-h-screen flex-col bg-background font-open-sauce-one antialiased`}
      >
        <SiteHeader />
        <div className='flex flex-1 flex-col'>{children}</div>
        <SiteFooter />
      </body>
    </html>
  );
}
