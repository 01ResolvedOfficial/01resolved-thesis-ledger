// Position and PnL on the average-cost method, counting only tokens with a
// known cost: swaps (CoinGecko) and ICO allocations (01Resolved). Tokens that
// arrived any other way (transfers, airdrops) have no cost, are never priced
// at zero, and lower `costKnown` instead. Sells use up known-cost tokens first.

import type { SwapTotals, Trade } from '@/adapters/market-data';
import type { IcoAllocation } from '@/adapters/project-data';

export interface Position {
  readonly holding: number;
  readonly valueUsd: number;
  /** Average cost of the known-cost tokens, or null when none have a known cost. */
  readonly avgBuyUsd: number | null;
  /** Share of the current holding whose cost is known, 0..1. */
  readonly costKnown: number;
  /** Tokens in the current holding whose cost is known. */
  readonly knownAmount: number;
  readonly unrealisedUsd: number | null;
  /** Null when some sold tokens had no known cost, so the realised figure would be a guess. */
  readonly realisedUsd: number | null;
  readonly trades: number;
}

export interface PositionInputs {
  readonly holding: number;
  readonly priceUsd: number;
  readonly swaps: SwapTotals | null;
  readonly ico: IcoAllocation | null;
  /**
   * Every swap, in any order. When given, cost is replayed trade by trade and resets once the
   * wallet sells out, so tokens bought and sold long ago do not weigh on a new buy.
   */
  readonly trades?: readonly Trade[] | null;
}

/** Below this the wallet has sold out: what is left is rounding, not a holding. */
const DUST = 1e-9;

/** Average-cost replay: the tokens still held with a known cost, their cost, and the realised PnL. */
export function replayCost(
  trades: readonly Trade[],
  ico: IcoAllocation | null
): { amount: number; costUsd: number; realisedUsd: number | null } {
  let amount = ico?.tokens ?? 0;
  let costUsd = ico?.costUsd ?? 0;
  let realisedUsd: number | null = 0;
  for (const t of [...trades].sort((a, b) => a.at.localeCompare(b.at))) {
    if (t.side === 'buy') {
      amount += t.amount;
      costUsd += t.valueUsd;
      continue;
    }
    // Selling more than had a known cost: some sold tokens came by transfer, so realised is unknown.
    if (t.amount > amount + DUST) realisedUsd = null;
    const sold = Math.min(t.amount, amount);
    if (sold > 0) {
      const avg = costUsd / amount;
      if (realisedUsd !== null) realisedUsd += t.valueUsd * (sold / t.amount) - sold * avg;
      costUsd -= sold * avg;
      amount -= sold;
    }
    if (amount <= DUST) {
      amount = 0;
      costUsd = 0;
    }
  }
  return { amount, costUsd, realisedUsd };
}

export function position({ holding, priceUsd, swaps, ico, trades }: PositionInputs): Position {
  if (trades) {
    const lot = replayCost(trades, ico);
    const avgBuyUsd = lot.amount > 0 ? lot.costUsd / lot.amount : null;
    const knownAmount = Math.min(holding, lot.amount);
    return {
      holding,
      valueUsd: holding * priceUsd,
      avgBuyUsd,
      costKnown: holding > 0 ? knownAmount / holding : 0,
      knownAmount,
      unrealisedUsd: pnlAt({ avgBuyUsd, knownAmount }, priceUsd)?.usd ?? null,
      realisedUsd: lot.realisedUsd,
      trades: trades.length,
    };
  }
  const acquired = (ico?.tokens ?? 0) + (swaps?.boughtAmount ?? 0);
  const cost = (ico?.costUsd ?? 0) + (swaps?.boughtUsd ?? 0);
  const sold = swaps?.soldAmount ?? 0;
  const avgBuyUsd = acquired > 0 ? cost / acquired : null;

  const knownAmount = Math.min(holding, Math.max(0, acquired - sold));
  const costKnown = holding > 0 ? knownAmount / holding : 0;

  let realisedUsd: number | null = 0;
  if (sold > 0) realisedUsd = avgBuyUsd !== null && sold <= acquired ? (swaps?.soldUsd ?? 0) - sold * avgBuyUsd : null;

  return {
    holding,
    valueUsd: holding * priceUsd,
    avgBuyUsd,
    costKnown,
    knownAmount,
    unrealisedUsd: pnlAt({ avgBuyUsd, knownAmount }, priceUsd)?.usd ?? null,
    realisedUsd,
    trades: (swaps?.buyCount ?? 0) + (swaps?.sellCount ?? 0),
  };
}

/** PnL of the known-cost tokens if the price were `priceUsd`. `pct` is against their cost. */
export function pnlAt(
  p: Pick<Position, 'avgBuyUsd' | 'knownAmount'>,
  priceUsd: number
): { usd: number; pct: number } | null {
  if (p.avgBuyUsd === null || p.avgBuyUsd === 0 || p.knownAmount === 0) return null;
  return { usd: p.knownAmount * (priceUsd - p.avgBuyUsd), pct: priceUsd / p.avgBuyUsd - 1 };
}

/**
 * One trade's PnL. A buy is marked to `priceUsd` (today, or the price at check); a sell is measured
 * against the average buy price. Null when the price it needs is unknown, never zero.
 */
export function tradePnl(
  trade: Pick<Trade, 'side' | 'amount' | 'priceUsd'>,
  priceUsd: number | null,
  avgBuyUsd: number | null
): number | null {
  if (trade.side === 'buy') return priceUsd === null ? null : trade.amount * (priceUsd - trade.priceUsd);
  return avgBuyUsd === null ? null : trade.amount * (trade.priceUsd - avgBuyUsd);
}
