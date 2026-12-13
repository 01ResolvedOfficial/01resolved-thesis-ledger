'use client';

import { useEffect, useState } from 'react';
import { hasSessionCookie } from '@/lib/session-cookie';
import { Telegram, X } from './icons';

const STORAGE_KEY = 'announce_banner_dismissed';
/** The signed-out 01Resolved Signals banner. Storage and the session cookie are shared with the main app. */
export function AnnounceBanner({ homeHref }: { homeHref: string }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      setVisible(!hasSessionCookie(document.cookie) && sessionStorage.getItem(STORAGE_KEY) !== 'true');
    } catch {
      setVisible(!hasSessionCookie(document.cookie));
    }
  }, []);

  const close = () => {
    try {
      sessionStorage.setItem(STORAGE_KEY, 'true');
    } catch {
      // Dismiss for this visit even when browser storage is disabled.
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      data-announce-banner='true'
      className='relative flex items-center justify-center gap-2 bg-[#CEF971] py-2.5 pr-12 pl-4 text-black text-sm sm:px-12 min-[60rem]:h-10'
    >
      <span className='flex min-w-0 items-center gap-2'>
        <Telegram className='h-5 w-5 shrink-0 fill-black text-black' />
        <span className='truncate leading-snug sm:hidden'>
          <a href={homeHref} className='font-medium underline underline-offset-2 hover:opacity-80'>
            Sign up
          </a>{' '}
          for ICO &amp; decision market alerts
        </span>
        <span className='hidden leading-snug sm:inline'>
          01Resolved Signals:{' '}
          <a href={homeHref} className='font-medium underline underline-offset-2 hover:opacity-80'>
            Create an Account
          </a>{' '}
          to Receive ICO &amp; Decision Market Telegram Alerts.
        </span>
      </span>

      <button
        type='button'
        onClick={close}
        aria-label='Close banner'
        className='-translate-y-1/2 absolute top-1/2 right-4 text-black transition-all hover:opacity-60'
      >
        <X className='h-5 w-5' />
      </button>
    </div>
  );
}
