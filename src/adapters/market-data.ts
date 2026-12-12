import type { PositionSnapshot, PricePoint, WalletAddress } from "@/types/thesis";

/**
 * Boundary every market-data source must satisfy. CoinGecko implements this
 * for the competition submission; 01Resolved's internal API implements it
 * post-submission — nothing outside `src/adapters/` may depend on the
 * provider behind it.
 *
 * All prices are USD. All times are unix ms UTC.
 */
export interface MarketDataAdapter {
  /** Latest spot price for an asset, or null when unknown. */
  currentPrice(assetId: string): Promise<number | null>;

  /**
   * Daily price series over [fromUtc, toUtc], ascending by time.
   * Used for charts and rolling-window replay.
   */
  priceSeries(assetId: string, fromUtc: number, toUtc: number): Promise<readonly PricePoint[]>;

  /**
   * The price at exactly 00:00 UTC of the given day — the scoring price.
   * Returns null when the source has no candle for that day. Implementations
   * must not interpolate: scoring depends on this value being the real one.
   */
  scoringPriceUtc(assetId: string, dayUtc: number): Promise<number | null>;

  /**
   * Token positions of a wallet for cost-basis context, or null when the
   * wallet's trades are not visible to this source. Positions with unknown
   * cost basis report `costBasisUsd: null` and contribute 0 to
   * `costKnownPct` coverage.
   */
  walletPositions(wallet: WalletAddress): Promise<readonly PositionSnapshot[] | null>;
}
