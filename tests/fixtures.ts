import { getPublicKeyAsync, signAsync, utils } from '@noble/ed25519';
import bs58 from 'bs58';
import type { SignedCall } from '@/lib/calls';

export const call: SignedCall = {
  projectSlug: 'umbra',
  symbol: 'UMBRA',
  mint: 'PRVT6TB7uss3FrUd2D9xs2zqDBsa3GbMJMwCQsgmeta',
  proposal: null,
  condition: 'at_or_above',
  targetUsd: '0.3',
  checkDate: '2027-02-28',
  title: 'Price recovers the ICO level',
  body: 'UMBRA trades below its $0.30 ICO price.',
  handle: 'kai',
  wallet: '4Nd1mBQtrMJVYVfKf2PJy9NZUZdTAsp7D4xWLs4gDB4T',
  postedAt: '2026-12-09T14:32:00.000Z',
};

export async function wallet() {
  const secret = utils.randomPrivateKey();
  const address = bs58.encode(await getPublicKeyAsync(secret));
  const sign = async (message: string) => bs58.encode(await signAsync(new TextEncoder().encode(message), secret));
  return { address, sign };
}
