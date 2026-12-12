import type { MarketDataAdapter } from "@/adapters/market-data";
import type { PositionSnapshot, PricePoint, WalletAddress } from "@/types/thesis";

/**
 * CoinGecko implementation of the market-data boundary.
 *
 * Rate limits: the free tier allows roughly 5-15 calls/minute. Every public
 * method must route through `request()` so caching and throttling hooks
 * apply in exactly one place — see the TODOs inside.
 *
 * Key handling: the key comes from COINGECKO_API_KEY at construction time
 * only. Never hardcode, never log, never send it anywhere but the api.coingecko.com origin.
 */
export class CoinGeckoAdapter implements MarketDataAdapter {
  private readonly baseUrl: string;
  private readonly apiKey: string | undefined;

  constructor(env: { coingeckoApiKey?: string; coingeckoBaseUrl?: string } = {}) {
    this.baseUrl = env.coingeckoBaseUrl ?? "https://api.coingecko.com/api/v3";
    this.apiKey = env.coingeckoApiKey;
  }

  private async request<T>(path: string): Promise<T> {
    // TODO: add a small in-process cache (per path+params, TTL ~60s) and a
    // token-bucket throttle so the free-tier rate limit is never hit.
    // TODO: map HTTP 429 to a typed RateLimitError with retry-after seconds.
    const headers: Record<string, string> = { accept: "application/json" };
    if (this.apiKey) headers["x-cg-demo-api-key"] = this.apiKey;
    const res = await fetch(`${this.baseUrl}${path}`, { headers });
    if (!res.ok) {
      throw new Error(`coingecko ${path}: HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  }

  async currentPrice(assetId: string): Promise<number | null> {
    // TODO: GET /simple/price?ids=<assetId>&vs_currencies=usd
    void assetId;
    throw new Error("not implemented");
  }

  async priceSeries(assetId: string, fromUtc: number, toUtc: number): Promise<readonly PricePoint[]> {
    // TODO: GET /coins/<assetId>/market_chart/range — map [ms, price] pairs,
    // sort ascending, and dedupe the trailing partial candle.
    void assetId;
    void fromUtc;
    void toUtc;
    throw new Error("not implemented");
  }

  async scoringPriceUtc(assetId: string, dayUtc: number): Promise<number | null> {
    // TODO: derive from the daily candle whose open time equals dayUtc exactly.
    // Do not interpolate across missing days — return null instead.
    void assetId;
    void dayUtc;
    throw new Error("not implemented");
  }

  async walletPositions(wallet: WalletAddress): Promise<readonly PositionSnapshot[] | null> {
    // CoinGecko has no wallet-scoped cost data. The competition build reports
    // positions as quantity-only with costBasisUsd null; the 01Resolved API
    // adapter (post-submission) fills cost basis in.
    void wallet;
    return null;
  }
}
