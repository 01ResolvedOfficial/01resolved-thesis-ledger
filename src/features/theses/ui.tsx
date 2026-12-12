// Primitives with the class names of 01resolved-web's Card, Table, Button, Input and StateBadge.
import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';

export const cn = (...classes: ReadonlyArray<string | false | null | undefined>): string =>
  classes.filter(Boolean).join(' ');

export function Card({ title, className, children }: { title?: string; className?: string; children: ReactNode }) {
  return (
    <div
      className={cn('relative rounded-[0.563rem] border border-general-border bg-general-background p-4', className)}
    >
      {title && <h4 className='text-general-muted-foreground text-sm'>{title}</h4>}
      {children}
    </div>
  );
}

/** Summary tile, as OverviewMetricCard: muted label on top, value with an optional note below. */
export function MetricCard({ label, value, note }: { label: string; value: ReactNode; note?: ReactNode }) {
  return (
    <Card className='flex flex-col gap-1'>
      <p className='text-general-muted-foreground text-sm'>{label}</p>
      <div className='font-semibold text-base text-general-foreground tabular-nums'>{value}</div>
      {note && <div className='text-general-muted-foreground text-xs leading-normal'>{note}</div>}
    </Card>
  );
}

export function SectionHeading({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className='flex flex-wrap items-center justify-between gap-3'>
      <h4 className='font-open-sauce-one font-semibold text-base text-general-foreground md:text-xl'>{children}</h4>
      {action}
    </div>
  );
}

export const buttonClass = (variant: 'default' | 'outline' = 'default') =>
  cn(
    'inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md px-4 py-2 font-medium font-open-sauce-one text-sm shadow-xs outline-none transition-all disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0',
    variant === 'default'
      ? 'bg-general-primary text-general-primary-foreground hover:bg-general-unofficial-primary-hover'
      : 'border border-general-unofficial-border-3 text-general-foreground hover:bg-general-unofficial-outline-hover'
  );

export const inputClass =
  'flex h-9 w-full min-w-0 rounded-md border border-general-unofficial-border-3 bg-general-background px-3 py-2 text-sm shadow-xs outline-none transition-[color,box-shadow] placeholder:text-general-muted-foreground focus-visible:border-general-unofficial-border-4 focus-visible:ring-2 focus-visible:ring-general-unofficial-accent-2';

export function Table({ children }: { children: ReactNode }) {
  return (
    <div className='relative w-full overflow-auto rounded-md'>
      <table className='relative w-full caption-bottom text-sm'>{children}</table>
    </div>
  );
}

export const Th = ({ className, ...props }: ComponentProps<'th'>) => (
  <th
    className={cn(
      'h-10 whitespace-nowrap border-b border-b-general-border px-2 text-left align-middle font-medium font-open-sauce-one text-general-foreground text-sm',
      className
    )}
    {...props}
  />
);

export const Tr = ({ className, ...props }: ComponentProps<'tr'>) => (
  <tr
    className={cn('border-b border-b-general-border transition-colors last:border-0 hover:bg-muted', className)}
    {...props}
  />
);

export const Td = ({ className, ...props }: ComponentProps<'td'>) => (
  <td className={cn('whitespace-nowrap p-2 align-middle', className)} {...props} />
);

/** Numeric cells: right-aligned tabular figures. */
export const num = 'text-right tabular-nums';

export type Tone = 'positive' | 'negative' | 'neutral';

export const toneOf = (n: number | null | undefined): Tone =>
  n === null || n === undefined || n === 0 ? 'neutral' : n > 0 ? 'positive' : 'negative';

/** House PnL colours. */
export const toneText: Record<Tone, string> = {
  positive: 'text-[#31BA7C]',
  negative: 'text-[#FF6477]',
  neutral: 'text-general-foreground',
};

const badgeTone: Record<Tone, string> = {
  positive: 'border-[#88DFB8] text-[#31BA7C]',
  negative: 'border-[#FFB2BC] text-[#FF6477]',
  neutral: 'border-general-unofficial-border-2 text-general-muted-foreground',
};

export function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span
      className={cn('inline-flex items-center rounded-md border px-2 py-0.75 font-medium text-xs', badgeTone[tone])}
    >
      {children}
    </span>
  );
}

export function TextLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return (
    <Link href={href} className={cn('text-general-foreground underline-offset-2 hover:underline', className)}>
      {children}
    </Link>
  );
}

/** Label and value on one line, for the side cards. */
export function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className='flex items-start justify-between gap-4 py-1.5 text-sm'>
      <dt className='text-general-muted-foreground'>{label}</dt>
      <dd className='text-right text-general-foreground tabular-nums'>{children}</dd>
    </div>
  );
}
