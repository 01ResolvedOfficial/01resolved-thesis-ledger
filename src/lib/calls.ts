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

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2027-02-28" -> "Feb 28, 2027". Built by hand, not with Intl, so browser and server agree byte for byte. */
export function signedDay(day: string): string {
  const [y, m, d] = day.split('-');
  return `${MONTHS[Number(m) - 1]} ${Number(d)}, ${y}`;
}

/** "2026-12-13T00:51:02.367Z" -> "Dec 13, 2026, 00:51:02 UTC". */
export const signedTime = (iso: string): string => `${signedDay(iso.slice(0, 10))}, ${iso.slice(11, 19)} UTC`;

/**
 * The exact text the wallet shows and signs, and the server verifies. Each posted thesis keeps the
 * text it signed, so rewording this changes new posts only.
 */
export async function canonicalMessage(c: SignedCall): Promise<string> {
  return [
    'Sign to post a thesis on 01Resolved',
    '',
    "You're posting a price call. Once posted, it can't be edited or deleted.",
    '',
    `Call: ${c.symbol} ${conditionText(c.condition)} $${c.targetUsd} on ${signedDay(c.checkDate)}`,
    'Scored with: the CoinGecko price at 00:00 UTC that day',
    `Title: ${c.title}`,
    `Author: @${c.handle}`,
    c.proposal ? `On proposal: ${c.proposal.title} (${c.proposal.publicKey})` : `On: the ${c.symbol} token`,
    `Token address: ${c.mint}`,
    `Wallet: ${c.wallet}`,
    `Thesis fingerprint (SHA-256): ${await sha256Hex(c.body)}`,
    `Posted: ${signedTime(c.postedAt)}`,
  ].join('\n');
}

export const isDue = (checkDate: string, nowMs: number): boolean => nowMs >= dayStartMs(checkDate) + SCORE_DELAY_MS;

export function score(condition: Condition, targetUsd: number, priceAtCheck: number): Result {
  const hit = condition === 'at_or_above' ? priceAtCheck >= targetUsd : priceAtCheck <= targetUsd;
  return hit ? 'hit' : 'missed';
}

/** Move from `fromUsd` to the target, as a fraction: 0.287 is +28.7%. */
export const requiredMove = (fromUsd: number, targetUsd: number): number => targetUsd / fromUsd - 1;

/** How far the price has moved from posting toward the target, 0 to 1. Moves the wrong way count as 0. */
export const progressToTarget = (postedUsd: number, nowUsd: number, targetUsd: number): number =>
  targetUsd === postedUsd ? 1 : Math.min(1, Math.max(0, (nowUsd - postedUsd) / (targetUsd - postedUsd)));
