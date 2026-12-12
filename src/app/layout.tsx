import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: '01Resolved Thesis Ledger',
  description: 'Immutable wallet-signed price calls, scored at 00:00 UTC.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang='en'>
      <body className='min-h-screen antialiased'>{children}</body>
    </html>
  );
}
