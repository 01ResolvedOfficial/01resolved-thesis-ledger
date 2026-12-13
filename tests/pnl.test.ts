import { describe, expect, it } from 'vitest';
import type { SwapTotals } from '@/adapters/market-data';
import { pnlAt, position, tradePnl } from '@/lib/pnl';

const swaps = (s: Partial<SwapTotals>): SwapTotals => ({
  boughtAmount: 0,
  boughtUsd: 0,
  soldAmount: 0,
  soldUsd: 0,
  buyCount: 0,
  sellCount: 0,
  ...s,
});

describe('position, full cost coverage', () => {
  // The Paper example: 393.82K UMBRA bought at $0.2657, price $0.2330.
  const p = position({
    holding: 393_820,
    priceUsd: 0.233,
    swaps: swaps({ boughtAmount: 393_820, boughtUsd: 393_820 * 0.2657, buyCount: 40 }),
    ico: null,
  });

  it('averages cost over known-cost tokens', () => {
    expect(p.avgBuyUsd).toBeCloseTo(0.2657, 6);
    expect(p.costKnown).toBe(1);
    expect(p.trades).toBe(40);
    expect(p.valueUsd).toBeCloseTo(91_760, 0);
  });

  it('computes unrealised PnL and PnL if the call hits', () => {
    expect(p.unrealisedUsd).toBeCloseTo(-12_878, 0);
    expect(pnlAt(p, 0.3)?.usd).toBeCloseTo(13_508, 0);
    expect(pnlAt(p, 0.3)?.pct).toBeCloseTo(0.1291, 4);
    expect(p.realisedUsd).toBe(0);
  });
});

describe('position, partial cost coverage', () => {
  it('prices only known-cost tokens when the rest arrived by transfer', () => {
    // 1,000 held, 400 bought at $1, 600 transferred in with no known cost.
    const p = position({
      holding: 1000,
      priceUsd: 1.5,
      swaps: swaps({ boughtAmount: 400, boughtUsd: 400 }),
      ico: null,
    });
    expect(p.costKnown).toBeCloseTo(0.4);
    expect(p.knownAmount).toBe(400);
    expect(p.unrealisedUsd).toBeCloseTo(200); // 400 * (1.5 - 1), not 1000 * ...
    expect(p.valueUsd).toBe(1500);
  });

  it('adds ICO allocations at what the wallet paid net of refunds', () => {
    // ICO: 1,000 tokens for $300 (after refund). Swaps: 500 for $250. Avg = 550 / 1500.
    const p = position({
      holding: 1500,
      priceUsd: 0.5,
      swaps: swaps({ boughtAmount: 500, boughtUsd: 250, buyCount: 2 }),
      ico: { tokens: 1000, costUsd: 300 },
    });
    expect(p.avgBuyUsd).toBeCloseTo(550 / 1500);
    expect(p.costKnown).toBe(1);
    expect(p.unrealisedUsd).toBeCloseTo(1500 * 0.5 - 550);
  });

  it('realises PnL on sells at average cost', () => {
    const p = position({
      holding: 60,
      priceUsd: 3,
      swaps: swaps({ boughtAmount: 100, boughtUsd: 100, soldAmount: 40, soldUsd: 80, buyCount: 1, sellCount: 1 }),
      ico: null,
    });
    expect(p.realisedUsd).toBeCloseTo(40);
    expect(p.knownAmount).toBe(60);
    expect(p.unrealisedUsd).toBeCloseTo(120);
    expect(p.trades).toBe(2);
  });

  it('refuses to state realised PnL when more was sold than had a known cost', () => {
    const p = position({
      holding: 10,
      priceUsd: 1,
      swaps: swaps({ boughtAmount: 50, boughtUsd: 50, soldAmount: 80, soldUsd: 100 }),
      ico: null,
    });
    expect(p.realisedUsd).toBeNull();
    expect(p.costKnown).toBe(0);
    expect(p.unrealisedUsd).toBeNull();
  });

  it('never invents a cost when nothing has one', () => {
    const p = position({ holding: 500, priceUsd: 2, swaps: null, ico: null });
    expect(p.avgBuyUsd).toBeNull();
    expect(p.costKnown).toBe(0);
    expect(p.unrealisedUsd).toBeNull();
    expect(pnlAt(p, 3)).toBeNull();
    expect(p.valueUsd).toBe(1000);
  });

  it('reports zero coverage for an empty wallet', () => {
    const p = position({
      holding: 0,
      priceUsd: 2,
      swaps: swaps({ boughtAmount: 5, boughtUsd: 5, soldAmount: 5, soldUsd: 6 }),
      ico: null,
    });
    expect(p.costKnown).toBe(0);
    expect(p.realisedUsd).toBeCloseTo(1);
  });
});

describe('tradePnl', () => {
  it('marks a buy to the given price', () => {
    expect(tradePnl({ side: 'buy', amount: 100, priceUsd: 0.2 }, 0.3, null)).toBeCloseTo(10);
    expect(tradePnl({ side: 'buy', amount: 100, priceUsd: 0.2 }, 0.1, 0.5)).toBeCloseTo(-10);
  });

  it('measures a sell against the average buy price', () => {
    expect(tradePnl({ side: 'sell', amount: 50, priceUsd: 0.4 }, 0.1, 0.2)).toBeCloseTo(10);
    expect(tradePnl({ side: 'sell', amount: 50, priceUsd: 0.1 }, 0.9, 0.2)).toBeCloseTo(-5);
  });

  it('is unknown, never zero, without the price it needs', () => {
    expect(tradePnl({ side: 'buy', amount: 100, priceUsd: 0.2 }, null, 0.2)).toBeNull();
    expect(tradePnl({ side: 'sell', amount: 100, priceUsd: 0.2 }, 0.3, null)).toBeNull();
  });
});
