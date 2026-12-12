// Historical replay: how often would a call like this have hit on past prices?
// A window starts on any day with a 00:00 UTC price and ends `horizonDays`
// later. It hits when the end/start ratio satisfies the call, measured
// point to point, exactly like scoring.

import type { DailyPrice } from '@/adapters/market-data';
import { type Condition, type Result, score } from '@/lib/calls';
import { addDays, daysBetween } from '@/lib/days';

export interface ReplayStats {
  readonly hits: number;
  readonly windows: number;
}

/**
 * @param ratio target / start price. 1.287 asks for a 28.7% rise.
 */
export function replayWindows(
  prices: readonly DailyPrice[],
  condition: Condition,
  ratio: number,
  horizonDays: number
): ReplayStats {
  if (!(horizonDays >= 1) || !Number.isInteger(horizonDays)) throw new Error('horizon must be a whole number of days');
  const byDay = new Map(prices.map((p) => [p.day, p.usd]));
  let hits = 0;
  let windows = 0;
  for (const start of prices) {
    const end = byDay.get(addDays(start.day, horizonDays));
    if (end === undefined) continue;
    windows++;
    if (score(condition, ratio, end / start.usd) === 'hit') hits++;
  }
  return { hits, windows };
}

export interface ReplayedCall {
  readonly priceAtPost: number;
  readonly priceAtCheck: number;
  readonly result: Result;
  readonly others: ReplayStats;
}

/** Replays one past call: posted at the 00:00 UTC price of `postedDay`, scored at `checkDay`. */
export function replayCall(
  prices: readonly DailyPrice[],
  condition: Condition,
  targetUsd: number,
  postedDay: string,
  checkDay: string
): ReplayedCall | null {
  const at = (day: string) => prices.find((p) => p.day === day)?.usd;
  const priceAtPost = at(postedDay);
  const priceAtCheck = at(checkDay);
  if (priceAtPost === undefined || priceAtCheck === undefined) return null;
  return {
    priceAtPost,
    priceAtCheck,
    result: score(condition, targetUsd, priceAtCheck),
    others: replayWindows(prices, condition, targetUsd / priceAtPost, daysBetween(postedDay, checkDay)),
  };
}
