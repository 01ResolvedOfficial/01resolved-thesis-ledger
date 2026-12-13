'use client';

// The thesis drafting panel: a large editor with light formatting, a Preview tab,
// and 01Resolved figures to insert by search or by typing "/". Inserted figures are
// tokens such as {{nav_as}}; the server freezes their values when the thesis is signed.
import { Bold, Italic, Link2, List, Search, X } from 'lucide-react';
import { type ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { token } from '@/lib/thesis-text';
import { type ShownVariable, ThesisText } from './ThesisText';
import { buttonClass, cn, inputClass, PillChoice, TEXT } from './ui';

export interface VariableOption extends ShownVariable {
  readonly id: string;
  readonly group: string;
}

export const BODY_MAX = 4000;

const match = (v: VariableOption, q: string) =>
  !q || `${v.label} ${v.group} ${v.id}`.toLowerCase().includes(q.trim().toLowerCase());

/** "/" typed at the start of a word, and what follows it up to the caret. */
const slashQuery = (text: string, caret: number): { start: number; query: string } | null => {
  const m = /(^|\s)\/([a-z0-9 /&.-]{0,24})$/i.exec(text.slice(0, caret));
  return m ? { start: caret - (m[2]?.length ?? 0) - 1, query: m[2] ?? '' } : null;
};

export function ThesisEditor({
  value,
  onChange,
  variables,
  onClose,
}: {
  value: string;
  onChange: (body: string) => void;
  variables: readonly VariableOption[];
  onClose: () => void;
}) {
  const area = useRef<HTMLTextAreaElement>(null);
  const [tab, setTab] = useState<'write' | 'preview'>('write');
  const [search, setSearch] = useState('');
  const [slash, setSlash] = useState<{ start: number; query: string } | null>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && !slash && onClose();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose, slash]);

  useEffect(() => area.current?.focus(), []);

  const vars = useMemo(() => Object.fromEntries(variables.map((v) => [v.id, v])), [variables]);
  const listed = variables.filter((v) => match(v, search));
  const slashed = slash ? variables.filter((v) => match(v, slash.query)).slice(0, 8) : [];

  // Where the selection goes once React has rendered an edit made from code.
  const pending = useRef<readonly [number, number] | null>(null);
  useLayoutEffect(() => {
    const el = area.current;
    if (!el || !pending.current || el.value !== value) return;
    el.focus();
    el.setSelectionRange(pending.current[0], pending.current[1]);
    pending.current = null;
  }, [value]);

  /** Replace text[from, to) with `text`, then select [selStart, selEnd) counted from `from`. */
  const splice = (
    from: number,
    to: number,
    text: string,
    sel: readonly [number, number] = [text.length, text.length]
  ) => {
    const next = `${value.slice(0, from)}${text}${value.slice(to)}`;
    if (next.length > BODY_MAX) return;
    pending.current = [from + sel[0], from + sel[1]];
    onChange(next);
  };

  const insertVar = (id: string) => {
    const el = area.current;
    const at = el?.selectionStart ?? value.length;
    if (slash) splice(slash.start, at, `${token(id)} `);
    else splice(at, el?.selectionEnd ?? at, `${token(id)} `);
    setSlash(null);
    setTab('write');
  };

  const wrap = (mark: string) => {
    const el = area.current;
    const s = el?.selectionStart ?? value.length;
    const e = el?.selectionEnd ?? s;
    const inner = value.slice(s, e);
    splice(s, e, `${mark}${inner}${mark}`, [mark.length, mark.length + inner.length]);
  };

  const bullet = () => {
    const el = area.current;
    const s = el?.selectionStart ?? value.length;
    const lineStart = value.lastIndexOf('\n', s - 1) + 1;
    splice(lineStart, lineStart, '- ');
  };

  const link = () => {
    const el = area.current;
    const s = el?.selectionStart ?? value.length;
    const e = el?.selectionEnd ?? s;
    const text = value.slice(s, e) || 'link';
    const url = `[${text}](https://`.length;
    splice(s, e, `[${text}](https://)`, [url, url]);
  };

  const onText = (next: string, caret: number) => {
    if (next.length > BODY_MAX) return;
    onChange(next);
    setSlash(slashQuery(next, caret));
    setActive(0);
  };

  const tool = (label: string, onClick: () => void, icon: ReactNode) => (
    <button
      type='button'
      aria-label={label}
      title={label}
      disabled={tab !== 'write'}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={buttonClass('ghost', 'icon')}
    >
      {icon}
    </button>
  );

  return (
    <div className='fixed inset-0 z-9999'>
      <button
        type='button'
        aria-label='Close'
        className='absolute inset-0 cursor-default bg-black/50'
        onClick={onClose}
      />
      <div
        role='dialog'
        aria-modal='true'
        aria-label='Write your thesis'
        className='absolute inset-y-0 right-0 flex w-full max-w-3xl flex-col bg-background shadow-lg md:border-general-border md:border-l'
      >
        <div className='flex items-center justify-between gap-4 border-general-border border-b px-6 py-4'>
          <p className={cn(TEXT, 'font-semibold text-base text-general-foreground md:text-xl')}>Write your thesis</p>
          <button
            type='button'
            aria-label='Close'
            onClick={onClose}
            className='cursor-pointer text-general-foreground transition-opacity hover:opacity-70 [&_svg]:size-4'
          >
            <X />
          </button>
        </div>

        <div className='grid min-h-0 flex-1 grid-cols-1 overflow-y-auto md:grid-cols-[1fr_16rem] md:overflow-hidden'>
          <div className='flex min-h-0 flex-col gap-3 p-6'>
            <div className='flex items-center justify-between gap-3'>
              <div className='flex items-center gap-1'>
                {tool('Bold', () => wrap('**'), <Bold />)}
                {tool('Italic', () => wrap('*'), <Italic />)}
                {tool('Bullet list', bullet, <List />)}
                {tool('Link', link, <Link2 />)}
              </div>
              <div className='w-44'>
                <PillChoice
                  name='editor-tab'
                  value={tab}
                  onChange={(v) => setTab(v === 'preview' ? 'preview' : 'write')}
                  options={[
                    { value: 'write', label: 'Write' },
                    { value: 'preview', label: 'Preview' },
                  ]}
                />
              </div>
            </div>

            <div className='relative flex min-h-72 flex-1 flex-col'>
              {tab === 'write' ? (
                <textarea
                  ref={area}
                  aria-label='Why'
                  value={value}
                  placeholder={'Your reasoning. Type / to add a 01Resolved figure, such as NAV/AS or revenue.'}
                  onChange={(e) => onText(e.target.value, e.target.selectionStart)}
                  onKeyDown={(e) => {
                    if (!slash || slashed.length === 0) return;
                    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                      e.preventDefault();
                      setActive((a) => (a + (e.key === 'ArrowDown' ? 1 : slashed.length - 1)) % slashed.length);
                    } else if (e.key === 'Enter' || e.key === 'Tab') {
                      e.preventDefault();
                      const pick = slashed[active];
                      if (pick) insertVar(pick.id);
                    } else if (e.key === 'Escape') {
                      e.preventDefault();
                      setSlash(null);
                    }
                  }}
                  onBlur={() => setTimeout(() => setSlash(null), 150)}
                  className='w-full flex-1 resize-none rounded-md border border-general-border bg-transparent px-3 py-2 font-open-sauce-one text-general-foreground text-sm leading-relaxed shadow-xs outline-none placeholder:text-general-muted-foreground focus-visible:border-general-unofficial-border-4'
                />
              ) : (
                <div className='flex-1 overflow-y-auto rounded-md border border-general-border px-3 py-2'>
                  {value.trim() ? (
                    <ThesisText body={value} vars={vars} />
                  ) : (
                    <p className={cn(TEXT, 'text-general-muted-foreground text-sm')}>Nothing to preview yet.</p>
                  )}
                </div>
              )}

              {slash && slashed.length > 0 && (
                <div
                  role='listbox'
                  aria-label='Figures'
                  className='absolute inset-x-3 bottom-3 z-10 max-h-64 overflow-y-auto rounded-md border border-general-border bg-background p-1 shadow-md'
                >
                  {slashed.map((v, i) => (
                    <button
                      key={v.id}
                      type='button'
                      role='option'
                      aria-selected={i === active}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        insertVar(v.id);
                      }}
                      className={cn(
                        'flex w-full cursor-pointer items-center justify-between gap-3 rounded-sm px-2 py-1.5 text-left font-open-sauce-one text-sm',
                        i === active ? 'bg-general-accent' : 'hover:bg-general-accent'
                      )}
                    >
                      <span className='text-general-foreground'>{v.label}</span>
                      <span className='text-general-muted-foreground text-xs tabular-nums'>{v.value}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className='flex items-center justify-between gap-4'>
              <p className={cn(TEXT, 'text-general-muted-foreground text-xs leading-normal')}>
                Figures lock at the moment you sign.
              </p>
              <p className={cn(TEXT, 'text-general-muted-foreground text-xs tabular-nums')}>
                {value.length} / {BODY_MAX}
              </p>
            </div>
          </div>

          <div className='flex min-h-0 flex-col gap-3 border-general-border p-6 max-md:border-t md:border-l'>
            <p className={cn(TEXT, 'text-general-muted-foreground text-sm leading-normal')}>Figures</p>
            <div className='relative'>
              <Search className='-translate-y-1/2 pointer-events-none absolute top-1/2 left-3 size-4 text-general-muted-foreground' />
              <input
                aria-label='Search figures'
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder='Search'
                className={cn(inputClass, 'pl-9')}
              />
            </div>
            <div className='-mx-2 flex min-h-0 flex-1 flex-col overflow-y-auto'>
              {[...new Set(listed.map((v) => v.group))].map((g) => (
                <div key={g} className='flex flex-col'>
                  <p className={cn(TEXT, 'px-2 pt-3 pb-1 text-general-muted-foreground text-xs')}>{g}</p>
                  {listed
                    .filter((v) => v.group === g)
                    .map((v) => (
                      <button
                        key={v.id}
                        type='button'
                        title={`Insert ${v.label}`}
                        onClick={() => insertVar(v.id)}
                        className='flex cursor-pointer items-baseline justify-between gap-3 rounded-sm px-2 py-1.5 text-left font-open-sauce-one text-sm hover:bg-general-accent'
                      >
                        <span className='text-general-foreground'>{v.label}</span>
                        <span className='shrink-0 text-general-muted-foreground text-xs tabular-nums'>{v.value}</span>
                      </button>
                    ))}
                </div>
              ))}
              {listed.length === 0 && (
                <p className={cn(TEXT, 'px-2 pt-3 text-general-muted-foreground text-sm')}>No figure matches.</p>
              )}
            </div>
          </div>
        </div>

        <div className='flex justify-end gap-2 border-general-border border-t px-6 py-4'>
          <button type='button' className={buttonClass()} onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
