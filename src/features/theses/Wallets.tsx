'use client';

// Wallet Standard discovery (Phantom, Solflare, Backpack and others) with no RPC:
// the ledger only needs the public key and signMessage.
import { WalletReadyState } from '@solana/wallet-adapter-base';
import { useWallet, WalletProvider } from '@solana/wallet-adapter-react';
import type { ReactNode } from 'react';
import { buttonClass } from './ui';

const NO_ADAPTERS = [] as const;

export function Wallets({ children }: { children: ReactNode }) {
  return (
    <WalletProvider wallets={[...NO_ADAPTERS]} autoConnect>
      {children}
    </WalletProvider>
  );
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className='fixed inset-0 z-200 flex items-center justify-center bg-general-unofficial-backdrop p-4'>
      <button type='button' aria-label='Close' className='absolute inset-0 cursor-default' onClick={onClose} />
      <div
        role='dialog'
        aria-modal='true'
        aria-label={title}
        className='relative grid w-full max-w-[calc(100%-2rem)] gap-4 rounded-lg border border-general-border bg-general-background p-6 shadow-lg sm:max-w-lg'
      >
        <h3 className='font-open-sauce-one font-semibold text-general-foreground text-lg leading-none'>{title}</h3>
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
    <Modal title='Connect a wallet' onClose={onClose}>
      {ready.length === 0 ? (
        <p className='font-open-sauce-one text-general-muted-foreground text-sm'>
          No Solana wallet found in this browser. Install Phantom, Solflare or Backpack, then reload.
        </p>
      ) : (
        <ul className='space-y-2'>
          {ready.map((w) => (
            <li key={w.adapter.name}>
              <button
                type='button'
                className={buttonClass('outline', 'default', 'w-full justify-start')}
                onClick={() => {
                  select(w.adapter.name);
                  onClose();
                }}
              >
                {/* biome-ignore lint/performance/noImgElement: wallet icons are data URIs */}
                <img src={w.adapter.icon} alt='' width={20} height={20} className='size-5' />
                {w.adapter.name}
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className='font-open-sauce-one text-general-muted-foreground text-xs leading-normal'>
        Connecting only shares your public address. Publishing asks your wallet to sign a message; it sends no
        transaction and costs nothing.
      </p>
    </Modal>
  );
}
