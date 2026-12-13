import bs58 from 'bs58';
import { describe, expect, it } from 'vitest';
import { isWalletAddress, verifyWalletSignature } from '@/adapters/solana';
import { canonicalMessage } from '@/lib/calls';
import { call, wallet } from './fixtures';

describe('ed25519 wallet signatures', () => {
  it('accepts a signature by the wallet over the exact message', async () => {
    const w = await wallet();
    const message = await canonicalMessage({ ...call, wallet: w.address });
    expect(await verifyWalletSignature(w.address, message, await w.sign(message))).toBe(true);
  });

  it('rejects a changed message, another wallet, and malformed input without throwing', async () => {
    const w = await wallet();
    const other = await wallet();
    const message = await canonicalMessage({ ...call, wallet: w.address });
    const sig = await w.sign(message);
    expect(await verifyWalletSignature(w.address, message.replace('$0.3', '$0.4'), sig)).toBe(false);
    expect(await verifyWalletSignature(other.address, message, sig)).toBe(false);
    expect(await verifyWalletSignature(w.address, message, 'not-base58-0OIl')).toBe(false);
    expect(await verifyWalletSignature('short', message, sig)).toBe(false);
    expect(await verifyWalletSignature(w.address, message, bs58.encode(new Uint8Array(64)))).toBe(false);
  });

  it('recognises Solana addresses', async () => {
    expect(isWalletAddress((await wallet()).address)).toBe(true);
    expect(isWalletAddress('PRVT6TB7uss3FrUd2D9xs2zqDBsa3GbMJMwCQsgmeta')).toBe(true);
    expect(isWalletAddress('abc')).toBe(false);
  });
});
