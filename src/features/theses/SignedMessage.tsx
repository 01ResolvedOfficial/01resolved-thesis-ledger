'use client';

import { ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { Modal } from './Modal';
import { cn, TEXT } from './ui';

/** The exact text the wallet signed, in a dialog so opening it never resizes the card beside the chart. */
export function SignedMessage({ message, signed = true }: { message: string; signed?: boolean }) {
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
        {signed ? 'View signed message' : 'View posted message'}
      </button>
      {open && (
        <Modal
          title={signed ? 'Signed Message' : 'Posted Message'}
          subtitle={signed ? 'The exact text the wallet signed.' : 'The exact terms recorded when this was posted.'}
          onClose={() => setOpen(false)}
        >
          <pre className='whitespace-pre-wrap rounded-md bg-general-background-alt p-3 font-open-sauce-one text-general-foreground text-xs leading-relaxed [overflow-wrap:anywhere]'>
            {message}
          </pre>
        </Modal>
      )}
    </>
  );
}
