// Renders a thesis body from its parsed tree: React elements only, never raw HTML.
import type { ReactNode } from 'react';
import { type Inline, parseThesis } from '@/lib/thesis-text';
import { cn, TEXT } from './ui';

/** What a variable tag shows: its label, the value, and a hover note such as when it was frozen. */
export interface ShownVariable {
  readonly label: string;
  readonly value: string;
  readonly note: string;
}

export function VariableTag({ v }: { v: ShownVariable }) {
  return (
    <span
      title={v.note}
      className='mx-0.5 inline-flex cursor-help items-baseline gap-1 whitespace-nowrap rounded-md border border-general-border bg-general-secondary px-1.5 py-px align-baseline text-xs leading-normal'
    >
      <span className='text-general-muted-foreground'>{v.label}</span>
      <span className='font-medium text-general-foreground tabular-nums'>{v.value}</span>
    </span>
  );
}

function inline(nodes: readonly Inline[], vars: Readonly<Record<string, ShownVariable>>, key = ''): ReactNode[] {
  return nodes.map((n, i) => {
    const k = `${key}${i}`;
    switch (n.kind) {
      case 'text':
        return n.text;
      case 'bold':
        return (
          <strong key={k} className='font-semibold'>
            {inline(n.children, vars, `${k}.`)}
          </strong>
        );
      case 'italic':
        return <em key={k}>{inline(n.children, vars, `${k}.`)}</em>;
      case 'link':
        return (
          <a
            key={k}
            href={n.href}
            target='_blank'
            rel='noopener noreferrer nofollow'
            className='underline underline-offset-2 hover:opacity-70'
          >
            {n.text}
          </a>
        );
      default: {
        const v = vars[n.id];
        return v ? <VariableTag key={k} v={v} /> : `{{${n.id}}}`;
      }
    }
  });
}

export function ThesisText({
  body,
  vars,
  className,
}: {
  body: string;
  vars: Readonly<Record<string, ShownVariable>>;
  className?: string;
}) {
  return (
    <div className={cn(TEXT, 'flex flex-col gap-3 text-general-foreground text-sm leading-relaxed', className)}>
      {parseThesis(body).map((b, i) =>
        b.kind === 'p' ? (
          // biome-ignore lint/suspicious/noArrayIndexKey: blocks have no identity beyond their order
          <p key={i} className='whitespace-pre-wrap'>
            {inline(b.inline, vars)}
          </p>
        ) : (
          // biome-ignore lint/suspicious/noArrayIndexKey: as above
          <ul key={i} className='flex list-disc flex-col gap-1 pl-5'>
            {b.items.map((item, j) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: as above
              <li key={j}>{inline(item, vars)}</li>
            ))}
          </ul>
        )
      )}
    </div>
  );
}
