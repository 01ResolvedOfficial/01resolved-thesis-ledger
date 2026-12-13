'use client';

// 01resolved.com's Snapshot button and share dialog: pick a theme, copy the image or the link, or post to X.
// Thesis links unfurl as the same image; project images come from the main app's snapshot BFF.
import { useEffect, useState } from 'react';
import { Camera, Check, Copy } from './icons';
import { Modal } from './Modal';
import { buttonClass, cn, inputClass, PillChoice } from './ui';

type Theme = 'dark' | 'light';
const THEME_OPTIONS = [
  { value: 'dark', label: 'Dark' },
  { value: 'light', label: 'Light' },
] as const;

const XLogo = () => (
  <svg viewBox='0 0 24 24' aria-hidden='true' className='size-4 fill-current'>
    <path d='M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z' />
  </svg>
);

export function Snapshot({
  imagePath,
  shareText,
  sharePath,
  linkLabel = 'Link to this thesis',
  title = 'Share Thesis Snapshot',
  imageAlt = 'Thesis snapshot',
  downloadName = 'thesis-snapshot.png',
  buttonSize = 'sm',
  className,
}: {
  imagePath: string;
  shareText: string;
  sharePath?: string;
  linkLabel?: string;
  title?: string;
  imageAlt?: string;
  downloadName?: string;
  buttonSize?: 'default' | 'sm';
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState<Theme>('dark');
  const [loaded, setLoaded] = useState(false);
  const [link, setLink] = useState('');
  const [copied, setCopied] = useState<'link' | 'image' | null>(null);

  // The page's own address, without tab or paging state, and the site's current theme as the default.
  useEffect(() => {
    if (!open) return;
    setLink(
      sharePath
        ? new URL(sharePath, window.location.origin).href
        : `${window.location.origin}${window.location.pathname}`
    );
    setTheme(document.documentElement.classList.contains('light') ? 'light' : 'dark');
  }, [open, sharePath]);

  const src = `${imagePath}${imagePath.includes('?') ? '&' : '?'}theme=${theme}`;
  const flash = (what: 'link' | 'image') => {
    setCopied(what);
    setTimeout(() => setCopied(null), 2000);
  };

  const copyLink = async () => {
    await navigator.clipboard.writeText(link);
    flash('link');
  };

  // The blob is handed over as a promise so Safari keeps the click's permission while it loads.
  // Where copying images is not allowed, the image downloads instead.
  const copyImage = async () => {
    const blob = fetch(src).then((r) => r.blob());
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      flash('image');
    } catch {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(await blob);
      a.download = downloadName;
      a.click();
      URL.revokeObjectURL(a.href);
    }
  };

  const shareOnX = () => {
    const q = new URLSearchParams({ url: link });
    if (shareText) q.set('text', shareText);
    window.open(`https://x.com/intent/post?${q}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <>
      <button type='button' onClick={() => setOpen(true)} className={buttonClass('outline', buttonSize, className)}>
        <Camera />
        Snapshot
      </button>
      {open && (
        <Modal title={title} onClose={() => setOpen(false)} wide>
          <PillChoice
            name='snapshot-theme'
            options={THEME_OPTIONS}
            value={theme}
            onChange={(v) => {
              setTheme(v === 'light' ? 'light' : 'dark');
              setLoaded(false);
            }}
          />
          <div className='relative aspect-[1200/630] w-full overflow-hidden rounded-md border border-general-border bg-general-secondary'>
            {!loaded && <div className='absolute inset-0 animate-pulse bg-general-secondary' />}
            {/* biome-ignore lint/performance/noImgElement: a generated image from our own route, sized by its box */}
            <img
              key={src}
              src={src}
              alt={imageAlt}
              onLoad={() => setLoaded(true)}
              className={cn('size-full object-cover transition-opacity', loaded ? 'opacity-100' : 'opacity-0')}
            />
          </div>
          <div className='relative'>
            <input readOnly value={link} aria-label={linkLabel} className={cn(inputClass, 'pr-10')} />
            <button
              type='button'
              aria-label='Copy link'
              onClick={copyLink}
              className='absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-general-muted-foreground hover:text-general-foreground'
            >
              {copied === 'link' ? <Check className='size-4' /> : <Copy className='size-4' />}
            </button>
          </div>
          <div className='flex flex-col gap-2'>
            <button type='button' onClick={copyImage} disabled={!loaded} className={buttonClass('default')}>
              {copied === 'image' ? <Check /> : <Copy />}
              {copied === 'image' ? 'Copied' : 'Copy Image to Clipboard'}
            </button>
            <button type='button' onClick={shareOnX} disabled={!link} className={buttonClass('secondary')}>
              <XLogo />
              Share on X
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
