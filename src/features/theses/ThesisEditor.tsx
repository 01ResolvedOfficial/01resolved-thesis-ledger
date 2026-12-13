'use client';

// The thesis drafting dialog, centred like 01Resolved's dialogs: a large editor with light formatting, a Preview tab,
// and 01Resolved figures to insert by search or by typing "/". Inserted figures are
// tokens such as {{nav_as}}; the server freezes their values when the thesis is signed.
import { Bold, ImagePlus, Italic, Link2 } from 'lucide-react';
import { type ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { MAX_IMAGES } from '@/lib/images';
import { imageHashes, imageRef, token } from '@/lib/thesis-text';
import { prepareImage } from './attach';
import { List, Search, X } from './icons';
import { type ShownVariable, ThesisText } from './ThesisText';
import { buttonClass, cn, inputClass, PillChoice, TEXT } from './ui';

export interface VariableOption extends ShownVariable {
  readonly id: string;
  readonly group: string;
  /** Set when the figure is one choice of several, such as one month's revenue. */
  readonly family?: { readonly key: string; readonly label: string; readonly option: string };
}

/** A row of the figures list: one figure, or a family shown as one row with a picker. */
type Row = { readonly key: string; readonly members: readonly VariableOption[] };

/** Rows in list order: a family takes the place of its first member. */
const toRows = (vars: readonly VariableOption[]): Row[] => {
  const rows: { key: string; members: VariableOption[] }[] = [];
  for (const v of vars) {
    const key = v.family?.key ?? v.id;
    const row = rows.find((r) => r.key === key);
    if (row) row.members.push(v);
    else rows.push({ key, members: [v] });
  }
  return rows;
};

export const BODY_MAX = 4000;

/** Every word of the query appears in the figure's label, group or family. */
const match = (v: VariableOption, q: string) => {
  const hay = `${v.label} ${v.group} ${v.family?.label ?? ''}`.toLowerCase();
  return q
    .toLowerCase()
    .split(/[\s,]+/)
    .every((w) => hay.includes(w));
};

/** "/" typed at the start of a word, and what follows it up to the caret. */
const slashQuery = (text: string, caret: number): { start: number; query: string } | null => {
  const m = /(^|\s)\/([a-z0-9 /&.-]{0,24})$/i.exec(text.slice(0, caret));
  return m ? { start: caret - (m[2]?.length ?? 0) - 1, query: m[2] ?? '' } : null;
};

export function ThesisEditor({
  value,
  onChange,
  variables,
  images,
  onImage,
  onClose,
}: {
  value: string;
  onChange: (body: string) => void;
  variables: readonly VariableOption[];
  /** Attached images by SHA-256, as data URLs, until the thesis is published. */
  images: Readonly<Record<string, string>>;
  onImage: (hash: string, url: string) => void;
  onClose: () => void;
}) {
  const area = useRef<HTMLTextAreaElement>(null);
  const filePicker = useRef<HTMLInputElement>(null);
  const [attachError, setAttachError] = useState<string | null>(null);
  const [tab, setTab] = useState<'write' | 'preview'>('write');
  const [search, setSearch] = useState('');
  // The option picked in each family's picker; the newest when none is picked.
  const [choice, setChoice] = useState<Readonly<Record<string, string>>>({});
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

  /** Shrinks the image and puts it on a line of its own at the caret. */
  const attach = async (file: Blob) => {
    setAttachError(null);
    if (imageHashes(value).length >= MAX_IMAGES) {
      setAttachError(`A thesis can show up to ${MAX_IMAGES} images.`);
      return;
    }
    try {
      const { hash, url } = await prepareImage(file);
      onImage(hash, url);
      const el = area.current;
      const at = el?.selectionStart ?? value.length;
      const before = at === 0 || value[at - 1] === '\n' ? '' : '\n';
      splice(at, el?.selectionEnd ?? at, `${before}${imageRef(hash)}\n`);
    } catch (err) {
      setAttachError(err instanceof Error ? err.message : 'This image could not be read.');
    }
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
        className='-translate-x-1/2 -translate-y-1/2 fixed top-1/2 left-1/2 flex h-[min(52rem,calc(100dvh-2rem))] w-[calc(100vw-2rem)] max-w-5xl flex-col overflow-hidden rounded-lg border border-general-border bg-background shadow-lg'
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

        <div className='grid min-h-0 flex-1 grid-cols-1 overflow-y-auto md:grid-cols-[1fr_18rem] md:overflow-hidden'>
          {/* Shrinks to fit only side by side; stacked on a phone, each keeps its full height and the dialog scrolls. */}
          <div className='flex flex-col gap-3 p-6 md:min-h-0'>
            <div className='flex flex-wrap items-center justify-between gap-3'>
              <div className='flex items-center gap-1'>
                {tool('Bold', () => wrap('**'), <Bold />)}
                {tool('Italic', () => wrap('*'), <Italic />)}
                {tool('Bullet list', bullet, <List />)}
                {tool('Link', link, <Link2 />)}
                {tool('Image', () => filePicker.current?.click(), <ImagePlus />)}
                <input
                  ref={filePicker}
                  type='file'
                  accept='image/png,image/jpeg,image/webp,image/gif'
                  className='hidden'
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (file) void attach(file);
                  }}
                />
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
                  placeholder={
                    'Your reasoning. Type / to add 01Resolved Data, such as NAV/AS or revenue. Paste a screenshot to add it.'
                  }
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
                  onPaste={(e) => {
                    const file = [...e.clipboardData.files].find((f) => f.type.startsWith('image/'));
                    if (!file) return;
                    e.preventDefault();
                    void attach(file);
                  }}
                  className='w-full flex-1 resize-none rounded-md border border-general-border bg-transparent px-3 py-2 font-open-sauce-one text-general-foreground text-sm leading-relaxed shadow-xs outline-none placeholder:text-general-muted-foreground focus-visible:border-general-unofficial-border-4'
                />
              ) : (
                <div className='flex-1 overflow-y-auto rounded-md border border-general-border px-3 py-2'>
                  {value.trim() ? (
                    <ThesisText body={value} vars={vars} imageSrc={(h) => images[h] ?? null} />
                  ) : (
                    <p className={cn(TEXT, 'text-general-muted-foreground text-sm')}>Nothing to preview yet.</p>
                  )}
                </div>
              )}

              {slash && slashed.length > 0 && (
                <div
                  role='listbox'
                  aria-label='01Resolved Data'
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
              {attachError ? (
                <p className={cn(TEXT, 'text-semantic-error-foreground text-xs leading-normal')}>{attachError}</p>
              ) : (
                <p className={cn(TEXT, 'text-general-muted-foreground text-xs leading-normal')}>
                  Paste or attach images. Data locks at the moment you sign.
                </p>
              )}
              <p className={cn(TEXT, 'shrink-0 whitespace-nowrap text-general-muted-foreground text-xs tabular-nums')}>
                {value.length} / {BODY_MAX}
              </p>
            </div>
          </div>

          <div className='flex flex-col gap-3 border-general-border p-6 max-md:border-t md:min-h-0 md:border-l'>
            <p className={cn(TEXT, 'text-general-muted-foreground text-sm leading-normal')}>01Resolved Data</p>
            <div className='relative'>
              <Search className='-translate-y-1/2 pointer-events-none absolute top-1/2 left-3 size-4 text-general-muted-foreground' />
              <input
                aria-label='Search 01Resolved Data'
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
                  {toRows(listed.filter((v) => v.group === g)).map(({ key, members }) => {
                    const v = members.find((m) => m.id === choice[key]) ?? members[0];
                    if (!v) return null;
                    return (
                      <div key={key} className='flex flex-col gap-1 rounded-sm px-2 py-1.5 hover:bg-general-accent'>
                        <button
                          type='button'
                          title={`Insert ${v.label}`}
                          onClick={() => insertVar(v.id)}
                          className='flex cursor-pointer items-baseline justify-between gap-3 text-left font-open-sauce-one text-sm'
                        >
                          <span className='min-w-0 text-general-foreground'>{v.family?.label ?? v.label}</span>
                          <span className='max-w-[50%] shrink-0 truncate text-general-muted-foreground text-xs tabular-nums'>
                            {v.value}
                          </span>
                        </button>
                        {v.family && (
                          <select
                            aria-label={`Pick ${v.family.label}`}
                            value={v.id}
                            onChange={(e) => setChoice((c) => ({ ...c, [key]: e.target.value }))}
                            className='h-7 w-full cursor-pointer truncate rounded-md border border-general-border bg-background px-2 font-open-sauce-one text-general-foreground text-xs outline-none focus-visible:border-general-unofficial-border-4'
                          >
                            {members.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.family?.option}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
              {listed.length === 0 && (
                <p className={cn(TEXT, 'px-2 pt-3 text-general-muted-foreground text-sm')}>Nothing matches.</p>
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
