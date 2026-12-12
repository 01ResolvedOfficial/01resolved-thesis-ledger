'use client';

// What a thesis is about: the project or one of its proposals, in the dropdown
// 01resolved.com opens from its search box (a project row, then proposal rows).
import { Check, ChevronDown, ScrollText } from 'lucide-react';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import type { Project, Proposal } from '@/adapters/project-data';
import { date } from './format';
import { cn, inputClass } from './ui';

const TEXT = 'selection:bg-[#004386] selection:text-white font-open-sauce-one';

const Logo = ({ project, small }: { project: Project; small?: boolean }) => (
  <div
    className={cn(
      'flex aspect-square shrink-0 items-center justify-center overflow-hidden rounded-full border border-general-border',
      small ? 'w-5' : 'w-7'
    )}
  >
    {project.imageUrl && (
      // biome-ignore lint/performance/noImgElement: remote project logos, as on 01resolved.com
      <img
        src={project.imageUrl}
        alt=''
        width={28}
        height={28}
        referrerPolicy='no-referrer'
        className='object-contain'
      />
    )}
  </div>
);

const ProposalIcon = ({ small }: { small?: boolean }) => (
  <div
    className={cn(
      'flex shrink-0 items-center justify-center rounded-full border border-general-border',
      small ? 'size-5' : 'size-7'
    )}
  >
    <ScrollText className={cn('text-general-muted-foreground', small ? 'size-3' : 'size-3.5')} />
  </div>
);

const Ticker = ({ symbol }: { symbol: string }) => (
  <div className='flex flex-nowrap items-center justify-start gap-1 rounded-md border border-general-border bg-general-secondary px-1.5 py-0.5 text-xs'>
    <p className={cn('text-general-foreground', TEXT, 'font-medium text-xs leading-normal')}>{symbol}</p>
  </div>
);

const Name = ({ title, children }: { title?: string; children: ReactNode }) => (
  <p
    title={title}
    className={cn('text-general-foreground', TEXT, 'w-fit min-w-0 truncate font-medium text-sm leading-normal')}
  >
    {children}
  </p>
);

export function AboutPicker({
  project,
  proposals,
  value,
  onChange,
}: {
  project: Project;
  proposals: readonly Proposal[];
  /** The chosen proposal's public key, or '' for the project itself. */
  value: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const chosen = proposals.find((p) => p.publicKey === value) ?? null;

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);

  const pick = (key: string) => {
    onChange(key);
    setOpen(false);
  };
  const row = (key: string, content: ReactNode) => (
    <li key={key || 'project'}>
      <button
        type='button'
        aria-pressed={value === key}
        onClick={() => pick(key)}
        className={cn(
          'w-full rounded-md px-2 py-1.5 text-left transition hover:bg-general-unofficial-accent-2',
          value === key && 'bg-general-unofficial-accent-2'
        )}
      >
        <div className='flex flex-nowrap items-center justify-start gap-2.5'>
          {content}
          {value === key && <Check className='ml-auto size-4 shrink-0 text-general-foreground' />}
        </div>
      </button>
    </li>
  );

  return (
    <div ref={ref} className='relative'>
      <button
        type='button'
        aria-label='Thesis is on'
        aria-haspopup='true'
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={cn(inputClass, 'cursor-pointer items-center gap-2 pr-9 text-left')}
      >
        {chosen ? <ProposalIcon small /> : <Logo project={project} small />}
        <Name>{chosen ? chosen.title : project.name}</Name>
        {!chosen && <Ticker symbol={project.symbol} />}
        <ChevronDown className='-translate-y-1/2 pointer-events-none absolute top-1/2 right-3 size-4 opacity-50' />
      </button>

      {open && (
        <div className='absolute top-full right-0 z-50 mt-2 flex max-h-96 min-w-full lg:min-w-105 flex-col gap-3 overflow-y-auto rounded-md border border-general-border bg-card-card p-2 shadow-xl'>
          <div className='flex flex-col gap-1'>
            <p className={cn(TEXT, 'px-2 py-1.5 text-general-muted-foreground text-xs leading-normal')}>Project</p>
            <ul>
              {row(
                '',
                <>
                  <Logo project={project} />
                  <Name>{project.name}</Name>
                  <Ticker symbol={project.symbol} />
                </>
              )}
            </ul>
          </div>
          {proposals.length > 0 && (
            <div className='flex flex-col gap-1'>
              <p className={cn(TEXT, 'px-2 py-1.5 text-general-muted-foreground text-xs leading-normal')}>Proposals</p>
              <ul>
                {proposals.map((p) =>
                  row(
                    p.publicKey,
                    <>
                      <ProposalIcon />
                      <Name title={p.title}>{p.title}</Name>
                      <p
                        className={cn(
                          TEXT,
                          'ml-auto shrink-0 whitespace-nowrap text-general-muted-foreground text-xs leading-normal'
                        )}
                      >
                        {date(p.createdAt)}
                      </p>
                    </>
                  )
                )}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
