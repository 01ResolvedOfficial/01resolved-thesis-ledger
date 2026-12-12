// Cost to exit: what selling a whole position at once into a pool would return.
// Pure: takes the position value and the pool's figures as arguments.

export interface ExitCost {
  /** USD received for selling the whole position at once. */
  readonly proceedsUsd: number;
  /** Average sale price against the spot price, negative: -0.15 is 15% below spot. */
  readonly impactPct: number;
  /** The position as a multiple of the token's 24h volume; null when nothing traded. */
  readonly daysOfVolume: number | null;
}

/**
 * Estimate for a constant-product pool (x * y = k) holding equal value on each side,
 * fees ignored. Selling tokens worth V at spot into a side worth H returns H * V / (H + V).
 * Null when there is no position or no pool to sell into.
 */
export function exitCost(valueUsd: number, reserveUsd: number, volume24hUsd: number): ExitCost | null {
  if (!(valueUsd > 0) || !(reserveUsd > 0)) return null;
  const side = reserveUsd / 2;
  const proceedsUsd = (side * valueUsd) / (side + valueUsd);
  return {
    proceedsUsd,
    impactPct: proceedsUsd / valueUsd - 1,
    daysOfVolume: volume24hUsd > 0 ? valueUsd / volume24hUsd : null,
  };
}
