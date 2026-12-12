import { describe, expect, it } from 'vitest';
import type { DailyPrice } from '@/adapters/market-data';
import { addDays } from '@/lib/days';
import { replayCall, replayWindows } from '@/lib/replay';

const series = (usd: number[], from = '2026-01-01'): DailyPrice[] =>
  usd.map((p, i) => ({ day: addDays(from, i), usd: p }));

describe('replayWindows', () => {
  // Windows of 2 days: 1->2 (+100%), 2->1 (-50%), 1->3 (+200%), 3->3 (0%)
  const prices = series([1, 2, 2, 1, 3, 3]);
  // day0 1 -> day2 2, day1 2 -> day3 1, day2 2 -> day4 3, day3 1 -> day5 3

  it('counts every start day that has a price horizon days later', () => {
    expect(replayWindows(prices, 'at_or_above', 1.5, 2).windows).toBe(4);
  });

  it('counts rises point to point, end over start', () => {
    // moves: +100%, -50%, +50%, +200%
    expect(replayWindows(prices, 'at_or_above', 1.5, 2)).toEqual({ hits: 3, windows: 4 });
    expect(replayWindows(prices, 'at_or_above', 2.5, 2)).toEqual({ hits: 1, windows: 4 });
  });

  it('counts falls for at-or-below calls', () => {
    expect(replayWindows(prices, 'at_or_below', 0.5, 2)).toEqual({ hits: 1, windows: 4 });
    expect(replayWindows(prices, 'at_or_below', 1.0, 2)).toEqual({ hits: 1, windows: 4 });
  });

  it('skips windows that end on a missing day instead of guessing a price', () => {
    const gappy = series([1, 2, 2, 1, 3, 3]).filter((p) => p.day !== '2026-01-03');
    expect(replayWindows(gappy, 'at_or_above', 1.5, 2).windows).toBe(2);
  });

  it('rejects a non-integer or empty horizon', () => {
    expect(() => replayWindows(prices, 'at_or_above', 1.5, 0)).toThrow();
    expect(() => replayWindows(prices, 'at_or_above', 1.5, 1.5)).toThrow();
  });
});

describe('replayCall', () => {
  const prices = series([0.2, 0.22, 0.25, 0.18, 0.3]);

  it('scores a past call on the 00:00 UTC prices and reports other start dates', () => {
    const r = replayCall(prices, 'at_or_above', 0.23, '2026-01-01', '2026-01-03');
    expect(r).toEqual({ priceAtPost: 0.2, priceAtCheck: 0.25, result: 'hit', others: { hits: 2, windows: 3 } });
  });

  it('returns null when either day has no price', () => {
    expect(replayCall(prices, 'at_or_above', 0.24, '2025-12-01', '2026-01-03')).toBeNull();
  });
});
