'use client';

// 01resolved-web's DatePicker: an outline trigger showing "Jan 11, 2027" that opens its Calendar.
// Days are UTC "YYYY-MM-DD" strings, the form the ledger signs and scores.
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { DayPicker, getDefaultClassNames } from 'react-day-picker';
import { date } from './format';
import { Calendar as CalendarIcon } from './icons';
import { buttonClass, cn } from './ui';

const toDate = (day: string): Date => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y ?? 0, (m ?? 1) - 1, d ?? 1);
};
const toDay = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const NAV =
  'inline-flex size-(--cell-size) cursor-pointer select-none items-center justify-center rounded-md p-0 text-general-foreground hover:bg-general-unofficial-ghost-hover aria-disabled:opacity-50 [&_svg]:size-4';

function Chevron({ orientation }: { orientation?: 'up' | 'down' | 'left' | 'right' }) {
  return orientation === 'left' ? <ChevronLeft /> : <ChevronRight />;
}

export function DatePicker({
  value,
  min,
  max,
  onChange,
  label,
}: {
  value: string;
  min: string;
  max: string;
  onChange: (day: string) => void;
  label: string;
}) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() => toDate(value || min));
  const box = useRef<HTMLDivElement>(null);
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(value);

  useEffect(() => {
    if (valid) setMonth(toDate(value));
  }, [value, valid]);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  const rdp = getDefaultClassNames();
  return (
    <div ref={box} className='relative w-full'>
      <button
        type='button'
        aria-label={label}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={buttonClass(
          'outline',
          'default',
          cn('w-full justify-between px-3 text-left font-normal', !valid && 'text-general-muted-foreground')
        )}
      >
        <span className='pointer-events-none'>{valid ? date(value) : 'Pick a date'}</span>
        <CalendarIcon className='size-4 shrink-0 text-general-muted-foreground' />
      </button>
      {open && (
        <div className='absolute top-full right-0 z-105 mt-1 w-fit rounded-md border border-general-border bg-background shadow-md'>
          <DayPicker
            mode='single'
            showOutsideDays
            selected={valid ? toDate(value) : undefined}
            month={month}
            onMonthChange={setMonth}
            startMonth={toDate(min)}
            endMonth={toDate(max)}
            disabled={[{ before: toDate(min) }, { after: toDate(max) }]}
            onSelect={(d) => {
              if (!d) return;
              onChange(toDay(d));
              setOpen(false);
            }}
            className='group/calendar bg-background p-3 font-open-sauce-one [--cell-size:2rem]'
            classNames={{
              root: cn('w-fit', rdp.root),
              months: cn('relative flex flex-col gap-4', rdp.months),
              month: cn('flex w-full flex-col gap-4', rdp.month),
              nav: cn('absolute inset-x-0 top-0 flex w-full items-center justify-between gap-1', rdp.nav),
              button_previous: cn(NAV, rdp.button_previous),
              button_next: cn(NAV, rdp.button_next),
              month_caption: cn(
                'flex h-(--cell-size) w-full items-center justify-center px-(--cell-size)',
                rdp.month_caption
              ),
              caption_label: cn('select-none font-medium text-general-foreground text-sm', rdp.caption_label),
              month_grid: 'w-full border-collapse',
              weekdays: cn('flex', rdp.weekdays),
              weekday: cn(
                'flex-1 select-none rounded-md font-normal text-[0.8rem] text-general-muted-foreground',
                rdp.weekday
              ),
              week: cn('mt-2 flex w-full', rdp.week),
              day: cn('relative aspect-square h-full w-full select-none p-0 text-center', rdp.day),
              day_button:
                'flex aspect-square size-auto w-full min-w-(--cell-size) cursor-pointer items-center justify-center rounded-md font-normal text-general-foreground text-sm leading-none hover:bg-general-unofficial-ghost-hover disabled:cursor-not-allowed',
              selected:
                '[&>button]:bg-general-primary [&>button]:text-general-primary-foreground [&>button]:hover:bg-general-primary',
              today: cn('rounded-md bg-general-accent', rdp.today),
              outside: cn('text-general-muted-foreground', rdp.outside),
              disabled: cn('opacity-50', rdp.disabled),
              hidden: cn('invisible', rdp.hidden),
            }}
            components={{
              Chevron,
            }}
          />
        </div>
      )}
    </div>
  );
}
