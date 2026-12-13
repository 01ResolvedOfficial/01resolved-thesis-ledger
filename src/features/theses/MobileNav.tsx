'use client';

import { Microscope, Rocket, TrendingUpDown } from 'lucide-react';
import { type ReactNode, useEffect, useState } from 'react';
import { Mark, Wordmark } from './Brand';
import { LogIn, Menu, Search, Telegram, Twitter, X } from './icons';

export interface MobileNavLink {
  readonly label: string;
  readonly href: string;
}

const icon = (label: string): ReactNode => {
  const className = 'size-3.5 text-white';
  if (label === 'Ownership Coins') return <Rocket className={className} />;
  if (label === 'Decision Markets') return <TrendingUpDown className={className} />;
  return <Microscope className={className} />;
};

/** The main app's mobile navigation sheet, with document navigation because these routes leave this app. */
export function MobileNav({
  links,
  homeHref,
  searchHref,
  signInHref,
  footerHrefs,
}: {
  links: readonly MobileNavLink[];
  homeHref: string;
  searchHref: string;
  signInHref: string;
  footerHrefs: {
    readonly about: string;
    readonly pricing: string;
    readonly docs: string;
    readonly privacy: string;
    readonly terms: string;
  };
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <div className='min-[68rem]:hidden'>
      <button
        type='button'
        aria-label='Open navigation menu'
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className='inline-flex h-9 cursor-pointer items-center justify-center rounded-md px-2 transition-colors hover:bg-white/10'
      >
        <Menu className='size-7 text-white' />
      </button>
      {open && (
        <div className='fixed inset-0 z-105'>
          <button
            type='button'
            aria-label='Close navigation menu'
            className='absolute inset-0 bg-[#666666]'
            onClick={() => setOpen(false)}
          />
          <button
            type='button'
            aria-label='Close navigation menu'
            onClick={() => setOpen(false)}
            className='absolute top-4 right-4 z-1 cursor-pointer p-2.5 text-white transition-opacity hover:opacity-70'
          >
            <X className='size-4' />
          </button>
          <div className='fixed inset-y-0 left-0 flex h-full w-3/4 flex-col overflow-y-auto bg-[#0A0A0A] shadow-lg sm:max-w-sm'>
            <div className='flex items-center p-4'>
              <a href={homeHref} className='inline-flex items-center gap-2 text-white' aria-label='01Resolved'>
                <Mark className='h-4 w-2 overflow-visible' />
                <Wordmark className='h-4 w-31' />
              </a>
            </div>
            <div className='flex flex-col gap-5 px-4'>
              <a
                href={searchHref}
                className='relative flex h-9 items-center rounded-md border border-[#171717] bg-input pr-3 pl-10 text-general-muted-foreground text-sm shadow-xs'
              >
                <Search
                  className='-translate-y-1/2 absolute top-1/2 left-3 size-4 text-neutral-600'
                  aria-hidden='true'
                />
                Search
              </a>
              <nav className='flex flex-col gap-2'>
                {links.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={() => setOpen(false)}
                    className='flex items-center gap-2 py-3 font-medium text-[#e5e5e5] text-sm leading-normal transition-opacity hover:opacity-50'
                  >
                    {icon(link.label)}
                    {link.label}
                  </a>
                ))}
              </nav>
            </div>
            <div className='mt-auto border-t border-t-[#171717] p-4'>
              <a
                href={signInHref}
                className='inline-flex h-9 w-full items-center justify-center gap-2 whitespace-nowrap rounded-md bg-[#F5F5F5] px-4 py-2 font-medium text-[#0A0A0A] text-sm shadow-xs transition-all hover:bg-[rgba(245,245,245,0.5)]'
              >
                <LogIn className='size-4 text-[#0A0A0A]' />
                Sign In
              </a>
              <div className='mt-4 border-t border-t-[#171717] pt-4 text-general-muted-foreground'>
                <div className='flex items-center gap-4'>
                  <a href={homeHref} className='inline-flex items-center gap-2' aria-label='01Resolved'>
                    <Mark className='h-9 w-4.5 overflow-visible' />
                    <Wordmark className='h-4 w-31' />
                  </a>
                  <a
                    href='https://x.com/01Resolved'
                    target='_blank'
                    rel='noopener noreferrer'
                    aria-label='X'
                    className='rounded-xs border border-general-border p-2 transition-opacity hover:opacity-70'
                  >
                    <Twitter className='size-3' />
                  </a>
                  <a
                    href='https://t.me/Official01Resolved'
                    target='_blank'
                    rel='noopener noreferrer'
                    aria-label='Telegram'
                    className='rounded-xs border border-general-border p-2 transition-opacity hover:opacity-70'
                  >
                    <Telegram className='size-3' />
                  </a>
                </div>
                <div className='mt-4 grid grid-cols-2 gap-2 font-medium text-xs'>
                  <a
                    href={footerHrefs.about}
                    target='_blank'
                    rel='noopener noreferrer'
                    className='order-1 transition-opacity hover:opacity-70'
                  >
                    About
                  </a>
                  <a href={footerHrefs.privacy} className='order-2 transition-opacity hover:opacity-70'>
                    Privacy Policy
                  </a>
                  <a
                    href='https://openbooks.tech/'
                    target='_blank'
                    rel='noopener noreferrer'
                    className='order-3 text-nowrap transition-opacity hover:opacity-70'
                  >
                    OpenBooks
                  </a>
                  <a href={footerHrefs.terms} className='order-4 transition-opacity hover:opacity-70'>
                    Terms of Service
                  </a>
                  <a
                    href={footerHrefs.docs}
                    target='_blank'
                    rel='noopener noreferrer'
                    className='order-5 text-nowrap transition-opacity hover:opacity-70'
                  >
                    Docs
                  </a>
                  <a href={footerHrefs.pricing} className='order-6 text-nowrap transition-opacity hover:opacity-70'>
                    API &amp; MCP
                  </a>
                </div>
                <p className='mt-4 text-xs leading-normal'>© 2026 All rights reserved</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
