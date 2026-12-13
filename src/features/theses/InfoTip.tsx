'use client';

// The info icon 01resolved.com puts after a heading or metric label. Hover shows a short title,
// one line and View More; View More opens a side sheet with the full explanation, in sections.
// The card opens to the right, as on 01resolved.com, or below where the icon sits near the right edge.
import { Info } from 'lucide-react';
import { type ReactNode, useEffect, useState } from 'react';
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
  useEffect(() => {
    if (!sheet) return;
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setSheet(false);
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [sheet]);

  const head = (
    <>
      <span className={cn(TEXT, 'font-medium text-base text-popover-popover-foreground')}>{title}</span>
      <span className={cn(TEXT, 'text-popover-popover-foreground text-sm')}>{summary}</span>
    </>
  );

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
            'invisible absolute z-50 w-73 max-w-[calc(100vw-2rem)] opacity-0 transition-opacity duration-150 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100',
            side === 'right' ? '-top-3 left-full pl-2.5' : 'top-full left-1/2 -translate-x-1/2 pt-2.5'
          )}
        >
          <span
            role='tooltip'
            className='relative flex flex-col gap-1 rounded-lg border border-general-border bg-popover-popover p-4 text-left shadow-lg'
          >
            <span
              className={cn(
                'absolute size-2.5 rotate-45 rounded-[2px] border-general-border bg-popover-popover',
                side === 'right'
                  ? '-left-1.5 top-5 -translate-y-1/2 border-b border-l'
                  : '-top-1.5 left-1/2 -translate-x-1/2 border-t border-l'
              )}
            />
            {head}
            <button
              type='button'
              onClick={() => setSheet(true)}
              className={cn(
                TEXT,
                'mt-2 h-7 w-full cursor-pointer rounded-md border-0 bg-white font-medium text-[#171717] text-sm transition-colors hover:bg-white/80'
              )}
            >
              View More
            </button>
          </span>
        </span>
      )}
      {sheet && (
        <span className='fixed inset-0 z-9999'>
          <button
            type='button'
            aria-label='Close'
            className='absolute inset-0 cursor-default bg-black/50'
            onClick={() => setSheet(false)}
          />
          <span
            role='dialog'
            aria-modal='true'
            aria-label={title}
            className='absolute inset-y-0 right-0 flex w-full max-w-md flex-col overflow-y-auto border-general-border border-l bg-popover-popover p-6 text-left shadow-lg'
          >
            <span className='flex items-start justify-between gap-4'>
              <span className='flex flex-col gap-1'>{head}</span>
              <button
                type='button'
                aria-label='Close'
                onClick={() => setSheet(false)}
                className='cursor-pointer border-0 bg-transparent p-0 text-general-muted-foreground hover:text-general-foreground'
              >
                <X className='size-5' />
              </button>
            </span>
            {sections.map((s) => (
              <span key={s.title} className='mt-5 flex flex-col gap-2 border-general-border border-t pt-5'>
                <span className={cn(TEXT, 'font-medium text-popover-popover-foreground text-sm')}>{s.title}</span>
                <span className={cn(TEXT, 'text-popover-popover-foreground text-sm leading-relaxed')}>{s.body}</span>
              </span>
            ))}
          </span>
        </span>
      )}
    </span>
  );
}
