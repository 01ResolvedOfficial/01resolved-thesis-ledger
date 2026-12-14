import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { AnnounceBanner } from '@/features/theses/AnnounceBanner';
import { SocialSessionBridge } from '@/features/theses/SignIn';
import { SiteFooter, SiteHeader } from '@/features/theses/SiteHeader';
import { siteHref } from '@/lib/site';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_ORIGIN ?? 'http://localhost:3000'),
  title: 'Theses | 01Resolved',
  description: 'Wallet-signed price calls on ownership coins, scored on the CoinGecko price at 00:00 UTC.',
};

// Applies the saved theme before first paint, as 01resolved.com does, so dark mode never flashes light.
const THEME_SCRIPT = `try{var t=localStorage.getItem('theme')==='dark'?'dark':'light',r=document.documentElement;r.classList.add(t);r.style.colorScheme=t}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang='en' suppressHydrationWarning>
      <head>
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: a fixed inline script, no user input */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className='flex min-h-screen flex-col bg-background font-open-sauce-one antialiased'>
        <SocialSessionBridge />
        <AnnounceBanner homeHref={siteHref('/')} />
        <SiteHeader />
        <div className='flex flex-1 flex-col'>{children}</div>
        <SiteFooter />
      </body>
    </html>
  );
}
