// Primitives with the exact class names 01resolved.com renders for its Text, Button, Card, Badge,
// Input, Table and pill tabs, so these pages look like its proposal pages and move into
// 01resolved-web without a diff.
import { ArrowLeft, Info } from 'lucide-react';
import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';

export const cn = (...classes: ReadonlyArray<string | false | null | undefined>): string =>
  classes.filter(Boolean).join(' ');

export const TEXT = 'selection:bg-[#004386] selection:text-white font-open-sauce-one';

/** Page heading, styled as the proposal title. The project name in the header is the page's h1. */
/** Section heading, as "Economic Exposure" on a proposal page. */
export const SectionTitle = ({ children }: { children: ReactNode }) => (
  <h2>
    <p className={cn('text-general-foreground', TEXT, 'font-semibold text-base md:text-xl')}>{children}</p>
  </h2>
);

/**
 * The info icon 01resolved.com puts after a heading, as "UMBRA Holders": a short title and one line
 * of explanation, shown on hover, or on tap where there is no hover. It opens below the icon, so it
 * stays on screen in the narrow side cards.
 */
export const InfoTip = ({ title, children }: { title: string; children: ReactNode }) => (
  <span className='group relative inline-flex'>
    <button
      type='button'
      aria-label={`About ${title}`}
      className='inline-flex cursor-pointer border-0 bg-transparent p-0 text-general-muted-foreground'
    >
      <Info className='size-4 shrink-0' />
    </button>
    <span
      role='tooltip'
      className='invisible absolute top-full left-1/2 z-50 mt-2.5 flex w-64 max-w-[calc(100vw-2rem)] -translate-x-1/2 flex-col gap-0.5 rounded-md border border-general-border bg-popover-popover p-2 shadow-lg text-left opacity-0 transition-opacity duration-150 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100'
    >
      <span className='-top-1 absolute left-1/2 size-2.5 -translate-x-1/2 rotate-45 rounded-[2px] bg-popover-popover' />
      <span className={cn(TEXT, 'font-medium text-popover-popover-foreground text-sm')}>{title}</span>
      <span className={cn(TEXT, 'text-popover-popover-foreground text-xs')}>{children}</span>
    </span>
  </span>
);

/** Small muted card heading, as "Market Overview". */
export const CardLabel = ({ children }: { children: ReactNode }) => (
  <div className='flex flex-nowrap items-center justify-start gap-2 max-md:items-start max-md:justify-between'>
    <h4>
      <p className={cn(TEXT, 'text-general-muted-foreground text-sm leading-normal')}>{children}</p>
    </h4>
  </div>
);

/** Muted helper text under a value or a section. */
export const Muted = ({ children, className }: { children: ReactNode; className?: string }) => (
  <p className={cn(TEXT, 'text-general-muted-foreground text-xs leading-normal', className)}>{children}</p>
);

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={cn('relative rounded-[0.563rem] border border-general-border bg-general-background p-4', className)}
    >
      {children}
    </div>
  );
}

/** Summary tile, as the Volume / Trades cards on the proposals tab. */
export function MetricCard({ label, value, note }: { label: string; value: ReactNode; note?: ReactNode }) {
  return (
    <Card className='flex flex-col items-start justify-between max-md:p-3'>
      <div className='flex w-full flex-nowrap items-center justify-start gap-2 max-md:items-start max-md:justify-between'>
        <p className={cn(TEXT, 'text-general-muted-foreground text-sm leading-normal max-md:text-xs')}>{label}</p>
      </div>
      <div className='flex w-full flex-col items-stretch justify-start gap-1'>
        <p className={cn('text-general-foreground', TEXT, 'font-semibold text-base tabular-nums max-md:text-sm')}>
          {value}
        </p>
        {note && <Muted>{note}</Muted>}
      </div>
    </Card>
  );
}

const BUTTON =
  "inline-flex cursor-pointer font-open-sauce-one items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-all disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-focus-ring";

const buttonVariant = {
  default: 'bg-general-primary text-general-primary-foreground shadow-xs hover:bg-general-unofficial-primary-hover',
  secondary:
    'bg-general-secondary text-general-secondary-foreground hover:bg-general-unofficial-secondary-hover shadow-xs',
  outline:
    'text-general-foreground border border-general-unofficial-border-3 bg-general-unofficial-outline hover:bg-general-unofficial-outline-hover shadow-xs focus-visible:border-general-unofficial-border-4',
  ghost: 'bg-general-unofficial-ghost text-general-unofficial-ghost-foreground hover:bg-general-unofficial-ghost-hover',
} as const;

const buttonSize = {
  default: 'h-9 px-4 py-2',
  sm: 'h-8 px-3 py-1.5',
  icon: 'size-9 p-2',
} as const;

export const buttonClass = (
  variant: keyof typeof buttonVariant = 'default',
  size: keyof typeof buttonSize = 'default',
  className?: string
) => cn(BUTTON, buttonVariant[variant], buttonSize[size], className);

/** The ghost "← Back" button that opens every proposal page. */
export const BackLink = ({ href }: { href: string }) => (
  <Link href={href} className={buttonClass('ghost', 'default', '-ml-4')}>
    <span className='flex items-center'>
      <ArrowLeft className='h-3.5 w-3.5' />
    </span>
    Back
  </Link>
);

export const inputClass =
  'flex h-9 w-full min-w-0 rounded-md border border-general-unofficial-border-3 bg-general-unofficial-outline px-3 py-2 text-sm shadow-xs outline-none transition-[color,box-shadow] placeholder:text-general-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm focus-visible:border-general-unofficial-border-4 focus-visible:ring-2 focus-visible:ring-focus-ring';

export const textareaClass =
  'field-sizing-content flex min-h-16 w-full rounded-md border border-general-border bg-transparent px-3 py-2 text-base shadow-xs outline-none transition-[color,box-shadow] placeholder:text-general-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm';

/** A field's label, in the muted text 01resolved.com uses for labels such as "Price (USD)". */
export const labelClass = cn(TEXT, 'text-general-muted-foreground text-sm leading-normal');

/** Pill tabs, as "Expected Effect | Prices" and "Analysis | Proposal Details". */
export function PillTabs({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('overflow-x-auto', className)}>
      <div className='flex'>
        <div className='flex h-9 flex-1 overflow-x-scroll rounded-[0.75rem] bg-general-accent p-0.75 shadow-[0rem_0rem_1.25rem_.125rem_rgba(185_185_185_0.25)] [scrollbar-width:none] md:flex-none [&::-webkit-scrollbar]:hidden'>
          {children}
        </div>
      </div>
    </div>
  );
}

const pillItem =
  'relative z-0 flex flex-1 cursor-pointer items-center justify-center rounded-lg px-1.5 py-1 shadow-[0px_0px_20px_2px_rgba(185_185_185_0.25)] transition-all disabled:cursor-not-allowed md:px-2';

const PillLabel = ({ active, children }: { active: boolean; children: ReactNode }) => (
  <>
    <div
      className={cn(
        'flex flex-nowrap items-center justify-start gap-2',
        active ? 'text-general-foreground' : 'text-general-muted-foreground'
      )}
    >
      <p
        className={cn(
          TEXT,
          'whitespace-nowrap text-nowrap font-medium text-sm leading-normal',
          active ? 'text-general-foreground' : 'text-general-muted-foreground'
        )}
      >
        {children}
      </p>
    </div>
    {active && <div className='absolute z-[-1] h-full w-full rounded-lg bg-general-background' />}
  </>
);

export const PillLink = ({ href, active, children }: { href: string; active: boolean; children: ReactNode }) => (
  <Link href={href} aria-current={active ? 'page' : undefined} className={pillItem}>
    <PillLabel active={active}>{children}</PillLabel>
  </Link>
);

export const PillButton = ({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) => (
  <button type='button' aria-pressed={active} onClick={onClick} className={pillItem}>
    <PillLabel active={active}>{children}</PillLabel>
  </button>
);

/** Count chip above the proposals table: "Total: 11", "Approved: 8". */
export function Chip({ label, value, tone, icon }: { label: string; value: ReactNode; tone?: Tone; icon?: ReactNode }) {
  const color = tone ? toneText[tone] : 'text-general-muted-foreground';
  return (
    <div
      className={cn(
        'flex flex-nowrap items-center justify-start gap-1.5 rounded-md border border-general-border bg-general-unofficial-outline px-2 py-0.75',
        tone === 'pending' && 'border-amber-200'
      )}
    >
      <div className='flex flex-nowrap items-center justify-start gap-2'>
        {icon && <span className={cn('flex [&_svg]:size-3.5', color)}>{icon}</span>}
        <p className={cn(TEXT, 'font-medium text-xs leading-normal', color)}>{label}:</p>
      </div>
      <p className={cn(TEXT, 'font-medium text-general-foreground text-xs leading-normal tabular-nums')}>{value}</p>
    </div>
  );
}

export type Tone = 'positive' | 'negative' | 'pending' | 'neutral';

export const toneOf = (n: number | null | undefined): Tone =>
  n === null || n === undefined || n === 0 ? 'neutral' : n > 0 ? 'positive' : 'negative';

export const toneText: Record<Tone, string> = {
  positive: 'text-data-green',
  negative: 'text-data-red',
  pending: 'text-status-pending',
  neutral: 'text-general-foreground',
};

const badgeTone: Record<Tone, string> = {
  positive: 'text-data-green',
  negative: 'text-data-red',
  pending: 'text-amber-500',
  neutral: 'text-general-unofficial-border-4',
};

/** Status badge, as Resolved / Approved / Initiated on proposals. */
export function Badge({ tone, icon, children }: { tone: Tone; icon?: ReactNode; children: ReactNode }) {
  return (
    <div
      className={cn(
        'flex w-fit min-w-25 flex-nowrap items-center justify-center gap-1 rounded-md border border-general-border bg-general-unofficial-outline px-2 py-0.75',
        tone === 'pending' && 'border-amber-200'
      )}
    >
      {icon && <span className={cn('flex [&_svg]:size-3.5', badgeTone[tone])}>{icon}</span>}
      <p className={cn(TEXT, 'font-medium text-xs leading-normal', badgeTone[tone])}>{children}</p>
    </div>
  );
}

export function Table({ children }: { children: ReactNode }) {
  return (
    <div className='rounded-md border border-general-border'>
      <div className='relative max-h-120 w-full overflow-auto rounded-md'>
        <table className='relative w-full caption-bottom text-sm [&_thead_tr]:border-b [&_thead_tr]:border-b-general-border'>
          {children}
        </table>
      </div>
    </div>
  );
}

export const Th = ({ className, ...props }: ComponentProps<'th'>) => (
  <th
    className={cn(
      'h-10 whitespace-nowrap bg-general-background px-2 text-left align-middle font-medium font-open-sauce-one text-general-foreground text-sm',
      className
    )}
    {...props}
  />
);

export const Tr = ({ className, ...props }: ComponentProps<'tr'>) => (
  <tr className={cn('group border-b border-b-general-border transition-colors hover:bg-muted', className)} {...props} />
);

export const Td = ({ className, ...props }: ComponentProps<'td'>) => (
  <td className={cn('whitespace-nowrap p-2 align-middle', className)} {...props} />
);

/** Numeric cells: right-aligned tabular figures. */
export const num = 'text-right tabular-nums';

/** A label on the left and its value flush right, as on the Write page. */
export function StatRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className='flex items-baseline justify-between gap-4'>
      <p className={cn(TEXT, 'shrink-0 text-general-muted-foreground text-sm leading-normal')}>{label}</p>
      <div
        className={cn(
          TEXT,
          'min-w-0 text-right font-medium text-general-foreground text-sm leading-normal tabular-nums'
        )}
      >
        {children}
      </div>
    </div>
  );
}

export const Rule = () => <span className='block h-px w-full bg-general-unofficial-border-2' />;

/** Inline link inside running text. */
export function TextLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return (
    <Link href={href} className={cn('text-general-hyperlink underline-offset-2 hover:underline', className)}>
      {children}
    </Link>
  );
}

/** Empty state, as 01resolved-web's Blank: icon tile, title, muted line, optional action. */
export function Blank({
  icon,
  text,
  subText,
  action,
}: {
  icon: ReactNode;
  text: string;
  subText: string;
  action?: ReactNode;
}) {
  return (
    <div className='relative flex h-full w-full flex-col items-center justify-center gap-4 overflow-hidden py-8'>
      <div className='flex h-9 w-9 items-center justify-center rounded-xs bg-general-unofficial-accent-2 text-general-foreground [&_svg]:h-3.5 [&_svg]:w-3.5'>
        {icon}
      </div>
      <div className='flex flex-col items-center justify-center gap-1'>
        <p className={cn('text-general-foreground', TEXT, 'text-center font-medium text-base text-general-primary')}>
          {text}
        </p>
        <p className={cn(TEXT, 'max-w-sm text-center text-general-muted-foreground text-sm leading-normal')}>
          {subText}
        </p>
      </div>
      {action}
    </div>
  );
}

/**
 * A choice between a few options, drawn as 01resolved.com's pill toggle (as its 1D / 1W / 1M range).
 * Radios underneath, so it works in a plain form (defaultValue) or controlled (value and onChange).
 */
export function PillChoice({
  name,
  options,
  value,
  defaultValue,
  onChange,
}: {
  name: string;
  options: readonly { value: string; label: string }[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
}) {
  return (
    <div
      role='radiogroup'
      className='flex h-9 rounded-[0.75rem] bg-general-accent p-0.75 shadow-[0rem_0rem_1.25rem_.125rem_rgba(185_185_185_0.25)]'
    >
      {options.map((o) => (
        <label key={o.value} className='relative flex flex-1 cursor-pointer'>
          <input
            type='radio'
            name={name}
            value={o.value}
            checked={value === undefined ? undefined : value === o.value}
            defaultChecked={value === undefined ? defaultValue === o.value : undefined}
            onChange={onChange && (() => onChange(o.value))}
            className='peer sr-only'
          />
          <span
            className={cn(
              TEXT,
              'flex flex-1 items-center justify-center whitespace-nowrap rounded-lg px-2.5 py-1.5 font-medium text-general-muted-foreground text-sm leading-normal transition-all peer-checked:bg-general-background peer-checked:text-general-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-focus-ring'
            )}
          >
            {o.label}
          </span>
        </label>
      ))}
    </div>
  );
}

/** Label above a control, as the form fields on 01resolved.com. */
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: the control is passed in as children
    <label className='flex flex-col gap-1.5'>
      <span className={labelClass}>{label}</span>
      {children}
    </label>
  );
}
