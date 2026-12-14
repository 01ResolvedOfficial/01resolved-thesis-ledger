// Renders a thesis body from its parsed tree: React elements only, never raw HTML.
import type { ReactNode } from 'react';
import { type Inline, parseThesis } from '@/lib/thesis-text';
import { cn, TEXT, type Tone, toneText } from './ui';

/** A figure in the text: the value inline; on hover, when it is from and what it is. */
export interface ShownVariable {
  readonly label: string;
  readonly value: string;
  /** "Dec 13, 2026, 00:51 UTC" for a posted thesis, "Now" in a draft. */
  readonly when: string;
}

/** A signed figure ("+32.3%", "−24.2%") is green or red, as changes are across 01R; others stay plain. */
const signTone = (value: string): Tone =>
  /^\+/.test(value) ? 'positive' : /^[-−]/.test(value) ? 'negative' : 'neutral';

export function VariableTag({ v }: { v: ShownVariable }) {
  // Spans only: the tag sits inside a paragraph. Shown on hover and on keyboard focus.
  return (
    <span className='group/var relative mx-0.5 inline-block align-baseline'>
      <span
        // biome-ignore lint/a11y/noNoninteractiveTabindex: focus opens the same card hover does
        tabIndex={0}
        className='inline-flex cursor-help whitespace-nowrap rounded-md border border-general-border bg-general-secondary px-1.5 py-px font-medium text-general-foreground text-xs tabular-nums leading-normal outline-none focus-visible:ring-1 focus-visible:ring-general-foreground'
      >
        {v.value}
      </span>
      <span className='absolute bottom-full left-0 z-20 hidden pb-2 group-focus-within/var:block group-hover/var:block'>
        <span className='flex min-w-56 flex-col gap-2 whitespace-nowrap rounded-md border border-general-border bg-general-background p-3 text-xs leading-normal shadow-md'>
          <span className='font-medium text-general-muted-foreground'>{v.when}</span>
          <span className='flex items-center justify-between gap-6'>
            <span className='text-general-muted-foreground'>{v.label}</span>
            <span className={cn('font-semibold tabular-nums', toneText[signTone(v.value)])}>{v.value}</span>
          </span>
        </span>
      </span>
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
  imageSrc,
  className,
}: {
  body: string;
  vars: Readonly<Record<string, ShownVariable>>;
  /** Where an image with this SHA-256 is served from, or null if it is not available. */
  imageSrc: (hash: string) => string | null;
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
        ) : b.kind === 'img' ? (
          // biome-ignore lint/suspicious/noArrayIndexKey: as above
          <ThesisImage key={i} src={imageSrc(b.hash)} alt={b.alt} />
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

function ThesisImage({ src, alt }: { src: string | null; alt: string }) {
  if (!src) {
    return <p className='text-general-muted-foreground text-xs'>Image not available.</p>;
  }
  return (
    // biome-ignore lint/performance/noImgElement: user images of unknown size, served from our own route
    <img
      src={src}
      alt={alt}
      loading='lazy'
      className='max-h-[32rem] w-auto max-w-full self-start rounded-md border border-general-border'
    />
  );
}
