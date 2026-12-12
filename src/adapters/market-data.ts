// Market data boundary. CoinGecko implements it today; 01Resolved's internal
// data layer replaces it after the merge. Tokens are Solana mints, days are
// UTC dates (YYYY-MM-DD), amounts are whole tokens, money is USD.

/** Price at exactly 00:00 UTC on `day`. */
export interface DailyPrice {
  readonly day: string;
  readonly usd: number;
}

export interface SpotPrice {
  readonly usd: number;
  readonly change24hPct: number | null;
}

/** Lifetime swap totals of one wallet in one token. */
export interface SwapTotals {
  readonly boughtAmount: number;
  readonly boughtUsd: number;
  readonly soldAmount: number;
  readonly soldUsd: number;
  readonly buyCount: number;
  readonly sellCount: number;
}

export interface Trade {
  readonly at: string;
  readonly side: 'buy' | 'sell';
  readonly amount: number;
  readonly priceUsd: number;
  readonly valueUsd: number;
  readonly venue: string;
  readonly txHash: string;
}

export interface MarketDataAdapter {
  spotPrice(mint: string): Promise<SpotPrice>;
  /** Every completed 00:00 UTC price, oldest first. */
  dailyPrices(mint: string): Promise<readonly DailyPrice[]>;
  /** The scoring price: the 00:00 UTC price on `day`, or null while it is not published yet. */
  priceAtUtcMidnight(mint: string, day: string): Promise<number | null>;
  walletBalance(wallet: string, mint: string): Promise<number>;
  /** Null when the wallet never swapped the token. */
  walletSwapTotals(wallet: string, mint: string): Promise<SwapTotals | null>;
  /** Swaps since `sinceDay`, newest first. */
  walletTrades(wallet: string, mint: string, sinceDay: string): Promise<readonly Trade[]>;
}
