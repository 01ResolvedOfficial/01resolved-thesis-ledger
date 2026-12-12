'use client';

// Wallet Standard discovery (Phantom, Solflare, Backpack and others) with no RPC:
// the ledger only needs the public key and signMessage.
import { WalletReadyState } from '@solana/wallet-adapter-base';
import { useWallet, WalletProvider } from '@solana/wallet-adapter-react';
import { X } from 'lucide-react';
import { type ReactNode, useEffect } from 'react';
import { buttonClass } from './ui';

const NO_ADAPTERS = [] as const;

export function Wallets({ children }: { children: ReactNode }) {
  return (
    <WalletProvider wallets={[...NO_ADAPTERS]} autoConnect>
      {children}
    </WalletProvider>
  );
}

/** 01resolved.com's dialog: its Sign In panel, one column wide. */
export function Modal({
  title,
  subtitle,
  onClose,
  children,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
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
        aria-label={title}
        className='fixed top-1/2 left-1/2 flex w-[calc(100vw-2rem)] max-w-105 -translate-x-1/2 -translate-y-1/2 flex-col gap-6 overflow-y-auto rounded-lg bg-background p-6 shadow-lg max-md:top-auto max-md:bottom-4 max-md:max-h-[70vh] max-md:translate-y-0'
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
}

export function WalletPicker({ onClose }: { onClose: () => void }) {
  const { wallets, select } = useWallet();
  const ready = wallets.filter(
    (w) => w.readyState === WalletReadyState.Installed || w.readyState === WalletReadyState.Loadable
  );
  return (
    <Modal
      title='Connect Wallet'
      subtitle='Your wallet signs the thesis. Nothing is sent and it costs nothing.'
      onClose={onClose}
    >
      {ready.length === 0 ? (
        <p className='font-open-sauce-one text-general-muted-foreground text-sm leading-normal'>
          No Solana wallet found in this browser. Install Phantom, Solflare or Backpack, then reload.
        </p>
      ) : (
        <ul className='flex flex-col gap-2'>
          {ready.map((w) => (
            <li key={w.adapter.name}>
              <button
                type='button'
                className={buttonClass('secondary', 'default', 'w-full')}
                onClick={() => {
                  select(w.adapter.name);
                  onClose();
                }}
              >
                {/* biome-ignore lint/performance/noImgElement: wallet icons are data URIs */}
                <img src={w.adapter.icon} alt='' width={16} height={16} className='size-4' />
                Continue with {w.adapter.name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
