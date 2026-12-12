import { describe, expect, it } from 'vitest';
import { exitCost } from '@/lib/exit';

describe('exitCost', () => {
  // The Paper example: a $91.76K position into a $1.06M MetaDAO pool, $26,821 traded in 24h.
  const c = exitCost(91_760, 1_060_000, 26_821);

  it('sells into half the pool reserves on a constant-product curve', () => {
    expect(c?.proceedsUsd).toBeCloseTo(78_218, 0);
    expect(c?.impactPct).toBeCloseTo(-0.1476, 4);
  });

  it('measures the position in days of 24h volume', () => {
    expect(c?.daysOfVolume).toBeCloseTo(3.42, 2);
  });

  it('has no days of volume when nothing traded', () => {
    expect(exitCost(1_000, 100_000, 0)?.daysOfVolume).toBeNull();
  });

  it('has nothing to estimate without a position or a pool', () => {
    expect(exitCost(0, 1_000_000, 10)).toBeNull();
    expect(exitCost(1_000, 0, 10)).toBeNull();
  });
});
