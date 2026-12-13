'use client';

// Wallet Standard discovery (Phantom, Solflare, Backpack and others) with no RPC:
// the ledger only needs the public key and signMessage.
import { WalletReadyState } from '@solana/wallet-adapter-base';
import { useWallet, WalletProvider } from '@solana/wallet-adapter-react';
import type { ReactNode } from 'react';
import { Modal } from './Modal';
import { buttonClass } from './ui';

const NO_ADAPTERS = [] as const;

export function Wallets({ children }: { children: ReactNode }) {
  return (
    <WalletProvider wallets={[...NO_ADAPTERS]} autoConnect>
      {children}
    </WalletProvider>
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
