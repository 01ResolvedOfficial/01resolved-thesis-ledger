'use client';

import { type ReactNode, useEffect, useRef, useState } from 'react';

// As on 01resolved.com: from md up the project header is sticky, offset so only its
// last row (48px) stays under the 64px top bar. Once stuck, data-stuck swaps that row's
// tabs for the compact name and prices.
const BAR = 64;
const ROW = 48;

export function StickyHeader({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);
  const [stuck, setStuck] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const wide = window.matchMedia('(min-width: 768px)');
    const measure = () => setHeight(el.offsetHeight);
    const onScroll = () => setStuck(wide.matches && window.scrollY >= el.offsetHeight - ROW);
    const resize = new ResizeObserver(() => {
      measure();
      onScroll();
    });
    resize.observe(el);
    window.addEventListener('scroll', onScroll, { passive: true });
    wide.addEventListener('change', onScroll);
    return () => {
      resize.disconnect();
      window.removeEventListener('scroll', onScroll);
      wide.removeEventListener('change', onScroll);
    };
  }, []);

  return (
    <div
      ref={ref}
      data-stuck={stuck}
      className='group z-99 border-b border-b-general-border bg-background md:sticky'
      style={height ? { top: BAR + ROW - height } : undefined}
    >
      {children}
    </div>
  );
}
