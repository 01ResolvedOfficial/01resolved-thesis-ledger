'use client';

import { ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { Modal } from './Modal';
import { cn, TEXT } from './ui';

/** The exact text the wallet signed, in a dialog so opening it never resizes the card beside the chart. */
export function SignedMessage({ message }: { message: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type='button'
        onClick={() => setOpen(true)}
        className={cn(
          TEXT,
          'flex w-fit cursor-pointer items-center gap-1 text-general-hyperlink text-sm hover:opacity-70'
        )}
      >
        <ChevronRight className='size-3.5' />
        View signed message
      </button>
      {open && (
        <Modal title='Signed Message' subtitle='The exact text the wallet signed.' onClose={() => setOpen(false)}>
          <pre className='whitespace-pre-wrap rounded-md bg-general-background-alt p-3 font-open-sauce-one text-general-foreground text-xs leading-relaxed [overflow-wrap:anywhere]'>
            {message}
          </pre>
        </Modal>
      )}
    </>
  );
}
