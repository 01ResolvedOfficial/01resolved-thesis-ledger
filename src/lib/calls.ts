// A call: price of a token will be at or above / at or below a USD level at
// 00:00 UTC on a check date. Pure: message building and scoring only.

import { addDays, dayStartMs } from '@/lib/days';

export type Condition = 'at_or_above' | 'at_or_below';
export type Result = 'hit' | 'missed';

/** A call is checked at most this many days after the day it is posted. */
export const MAX_HORIZON_DAYS = 365;

/** The latest check date a call posted on `today` (YYYY-MM-DD, UTC) may use. */
export const latestCheckDate = (today: string): string => addDays(today, MAX_HORIZON_DAYS);

/** CoinGecko publishes a day's 00:00 UTC price about 35 minutes after midnight. */
export const SCORE_DELAY_MS = 35 * 60_000;

/** Fields a wallet signs. Every value is a string so the message is byte-exact. */
export interface SignedCall {
  readonly projectSlug: string;
  readonly symbol: string;
  readonly mint: string;
  readonly proposal: { readonly publicKey: string; readonly title: string } | null;
  readonly condition: Condition;
  /** Canonical decimal, see normalizeUsd. */
  readonly targetUsd: string;
  /** YYYY-MM-DD, scored at 00:00 UTC. */
  readonly checkDate: string;
  readonly title: string;
  readonly body: string;
  readonly handle: string;
  readonly wallet: string;
  /** ISO 8601 with milliseconds, UTC. */
  readonly postedAt: string;
}

/** "0.30" -> "0.3". Throws unless a positive plain decimal with at most 12 decimals. */
export function normalizeUsd(input: string): string {
  const m = /^(\d+)(?:\.(\d{1,12}))?$/.exec(input.trim());
  if (!m) throw new Error('target must be a plain decimal number');
  const int = (m[1] ?? '0').replace(/^0+(?=\d)/, '');
  const frac = (m[2] ?? '').replace(/0+$/, '');
  const out = frac ? `${int}.${frac}` : int;
  if (Number(out) <= 0) throw new Error('target must be above zero');
  return out;
}

const conditionText = (c: Condition) => (c === 'at_or_above' ? 'at or above' : 'at or below');

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** The exact text the wallet signs and the server verifies. Changing it invalidates every stored signature. */
export async function canonicalMessage(c: SignedCall): Promise<string> {
  return [
    '01Resolved Thesis Ledger',
    'I am publishing this price call. It cannot be edited or deleted.',
    '',
    `Token: ${c.symbol} (${c.mint})`,
    `About: ${c.proposal ? `proposal ${c.proposal.publicKey}` : c.projectSlug}`,
    `Call: price ${conditionText(c.condition)} $${c.targetUsd} on ${c.checkDate}`,
    'Scored on: CoinGecko price at 00:00 UTC',
    `Title: ${c.title}`,
    `Thesis SHA-256: ${await sha256Hex(c.body)}`,
    `Author: @${c.handle}`,
    `Wallet: ${c.wallet}`,
    `Posted: ${c.postedAt}`,
  ].join('\n');
}

export const isDue = (checkDate: string, nowMs: number): boolean => nowMs >= dayStartMs(checkDate) + SCORE_DELAY_MS;

export function score(condition: Condition, targetUsd: number, priceAtCheck: number): Result {
  const hit = condition === 'at_or_above' ? priceAtCheck >= targetUsd : priceAtCheck <= targetUsd;
  return hit ? 'hit' : 'missed';
}

/** Move from `fromUsd` to the target, as a fraction: 0.287 is +28.7%. */
export const requiredMove = (fromUsd: number, targetUsd: number): number => targetUsd / fromUsd - 1;
