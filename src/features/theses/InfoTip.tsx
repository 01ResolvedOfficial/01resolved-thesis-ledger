'use client';

// The info icon 01resolved.com puts after a heading or metric label. Hover shows a short title,
// one line and View More; View More opens a side sheet with the full explanation, in sections.
// The card opens to the right, as on 01resolved.com, or below where the icon sits near the right edge.
import { Info } from 'lucide-react';
import { type CSSProperties, type ReactNode, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from './icons';
import { cn, TEXT } from './ui';

export interface InfoSection {
  readonly title: string;
  readonly body: ReactNode;
}

export function InfoTip({
  title,
  summary,
  sections,
  side = 'right',
}: {
  title: string;
  summary: string;
  sections: readonly InfoSection[];
  side?: 'right' | 'bottom';
}) {
  const [sheet, setSheet] = useState(false);
  // The sheet starts at the bottom of the site header, which sits lower while the announcement banner shows.
  const [top, setTop] = useState(64);
  useEffect(() => {
    if (!sheet) return;
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setSheet(false);
    const place = () => setTop(Math.max(0, document.querySelector('header')?.getBoundingClientRect().bottom ?? 64));
    place();
    window.addEventListener('keydown', esc);
    window.addEventListener('scroll', place, { passive: true });
    window.addEventListener('resize', place);
    return () => {
      window.removeEventListener('keydown', esc);
      window.removeEventListener('scroll', place);
      window.removeEventListener('resize', place);
    };
  }, [sheet]);

  return (
    <span className='group relative inline-flex'>
      <button
        type='button'
        aria-label={`About ${title}`}
        onClick={() => setSheet(true)}
        className='inline-flex cursor-pointer border-0 bg-transparent p-0 text-general-muted-foreground'
      >
        <Info className='size-4 shrink-0' />
      </button>
      {/* Padding, not margin, above the card, so the pointer can cross onto View More. */}
      {!sheet && (
        <span
          className={cn(
            // Not shown at all while closed: an invisible card would still widen the page on a phone.
            'absolute z-50 hidden w-73 max-w-[calc(100vw-2rem)] group-focus-within:block group-hover:block',
            side === 'right' ? '-top-3 left-full pl-2.5' : 'top-full left-1/2 -translate-x-1/2 pt-2.5'
          )}
        >
          {/* 01R's info tooltip is the dark popover in light and dark mode alike. */}
          <span
            role='tooltip'
            className='relative flex flex-col gap-2 rounded-md bg-popover-popover p-4 text-left shadow-md'
          >
            <span
              className={cn(
                'absolute size-2.5 rotate-45 rounded-[2px] bg-popover-popover',
                side === 'right' ? '-left-1 top-5 -translate-y-1/2' : '-top-1 left-1/2 -translate-x-1/2'
              )}
            />
            <span className='flex flex-col gap-0.5'>
              <span className={cn(TEXT, 'font-medium text-popover-popover-foreground text-sm')}>{title}</span>
              <span className={cn(TEXT, 'text-popover-popover-foreground text-xs leading-normal')}>{summary}</span>
            </span>
            <button
              type='button'
              onClick={() => setSheet(true)}
              className={cn(
                TEXT,
                'h-7 w-full cursor-pointer rounded-md border-0 bg-white font-medium text-[#171717] text-xs transition-all duration-300 ease-in-out hover:bg-white/50'
              )}
            >
              View More
            </button>
          </span>
        </span>
      )}
      {sheet &&
        // On the page body, so no card's stacking order can cover it.
        createPortal(
          <>
            {/* Clicking anywhere else closes the sheet, as on 01R; the page is not dimmed. */}
            <button
              type='button'
              aria-label='Close'
              className='fixed inset-0 z-99 cursor-default bg-transparent'
              onClick={() => setSheet(false)}
            />
            {/* 01R's tooltip sheet: near-black, docked right under the header, on a phone a card at the bottom. */}
            <span
              role='dialog'
              aria-label={title}
              style={{ '--sheet-top': `${top}px` } as CSSProperties}
              className='fixed top-(--sheet-top) right-0 z-99 flex h-[calc(100dvh-var(--sheet-top))] w-[clamp(18rem,32vw,22.5rem)] flex-col bg-[#050505] text-left text-popover-popover-foreground shadow-xl max-md:top-auto max-md:right-4 max-md:bottom-4 max-md:h-auto max-md:max-h-[min(35rem,calc(100dvh-2rem))] max-md:w-[calc(100vw-2rem)] max-md:rounded-md'
            >
              <span className='flex shrink-0 items-start justify-between gap-4 px-4 pt-4'>
                <span className={cn(TEXT, 'font-semibold text-base text-popover-popover-foreground')}>{title}</span>
                <button
                  type='button'
                  aria-label='Close'
                  onClick={() => setSheet(false)}
                  className='inline-flex size-5 shrink-0 cursor-pointer items-center justify-center border-0 bg-transparent p-0 text-general-muted-foreground-alt transition-colors hover:text-popover-popover-foreground'
                >
                  <X className='size-4' />
                </button>
              </span>
              <span className='flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pt-4 pb-4'>
                <span className={cn(TEXT, 'text-popover-popover-foreground text-xs leading-normal')}>{summary}</span>
                {sections.map((s) => (
                  <span key={s.title} className='flex flex-col gap-4'>
                    <span className='h-px w-full shrink-0 bg-neutral-800' />
                    <span className='flex flex-col gap-1'>
                      <span className={cn(TEXT, 'font-medium text-popover-popover-foreground text-xs')}>{s.title}</span>
                      <span className={cn(TEXT, 'text-popover-popover-foreground text-xs leading-normal')}>
                        {s.body}
                      </span>
                    </span>
                  </span>
                ))}
              </span>
            </span>
          </>,
          document.body
        )}
    </span>
  );
}
