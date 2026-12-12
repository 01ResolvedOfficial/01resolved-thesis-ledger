// Solana wallet identity: base58 public keys and ed25519 message signatures
// (what wallet-adapter's signMessage produces). No RPC needed.

import { verifyAsync } from '@noble/ed25519';
import bs58 from 'bs58';

export function isWalletAddress(value: string): boolean {
  try {
    return bs58.decode(value).length === 32;
  } catch {
    return false;
  }
}

/** True only for a valid 64-byte ed25519 signature by `wallet` over the exact UTF-8 `message`. Never throws. */
export async function verifyWalletSignature(wallet: string, message: string, signature: string): Promise<boolean> {
  try {
    const publicKey = bs58.decode(wallet);
    const sig = bs58.decode(signature);
    if (publicKey.length !== 32 || sig.length !== 64) return false;
    return await verifyAsync(sig, new TextEncoder().encode(message), publicKey);
  } catch {
    return false;
  }
}
