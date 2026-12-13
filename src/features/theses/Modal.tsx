'use client';

import { type ReactNode, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from './icons';
import { cn } from './ui';

/** 01resolved.com's dialog: its Sign In panel, one column wide. */
export function Modal({
  title,
  subtitle,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  /** Twice as wide, for an image preview. */
  wide?: boolean;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialogRef.current
      ?.querySelector<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
      ?.focus();
    return () => previous?.focus();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  const modal = (
    <div className='fixed inset-0 z-9999'>
      <button
        type='button'
        aria-label='Close'
        className='absolute inset-0 cursor-default bg-black/50'
        onClick={onClose}
      />
      <div
        ref={dialogRef}
        role='dialog'
        aria-modal='true'
        aria-label={title}
        className={cn(
          'fixed top-1/2 left-1/2 flex max-h-[calc(100vh-2rem)] w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col gap-6 overflow-y-auto rounded-lg bg-background p-6 shadow-lg max-md:top-auto max-md:bottom-4 max-md:max-h-[70vh] max-md:translate-y-0',
          wide ? 'max-w-160' : 'max-w-105'
        )}
      >
        <button
          type='button'
          aria-label='Close'
          onClick={onClose}
          className='absolute top-4 right-4 cursor-pointer text-general-foreground transition-opacity hover:opacity-70 [&_svg]:size-4'
        >
          <X />
        </button>
        <div className='flex flex-col gap-1 pr-6'>
          <p className='font-open-sauce-one font-semibold text-base text-general-foreground md:text-xl'>{title}</p>
          {subtitle && (
            <p className='font-open-sauce-one text-general-muted-foreground text-sm leading-normal'>{subtitle}</p>
          )}
        </div>
        {children}
      </div>
    </div>
  );

  // Escape sticky project-header stacking contexts; the fixed site header otherwise stays above the dialog.
  return typeof document === 'undefined' ? null : createPortal(modal, document.body);
}
