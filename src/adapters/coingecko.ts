// CoinGecko implementation of MarketDataAdapter. The only file that knows
// CoinGecko URLs and response shapes.
//
// Plans (checked live 2026-12-12):
// - Demo: api.coingecko.com, x-cg-demo-api-key, 365 days of history, no wallet endpoints.
// - Analyst and above: pro-api.coingecko.com, x-cg-pro-api-key, full history,
//   /onchain/wallets/* (balances, PnL) and wallet trades (max 30-day windows).

import { cachedJson } from '@/adapters/http';
import type { DailyPrice, Liquidity, MarketDataAdapter, SpotPrice, SwapTotals, Trade } from '@/adapters/market-data';
import { DAY_MS, dayOf, dayStartMs } from '@/lib/days';

type TokenPriceResponse = Record<string, { usd?: number; usd_24h_change?: number } | undefined>;
type MarketChartResponse = { prices: [number, number][] };
type BalancesResponse = { data: { attributes: { balances: { address: string; balance: string }[] } } };
type PnlResponse = {
  data: {
    attributes: {
      token_stats: {
        address: string;
        total_buy_token_amount: string;
        total_buy_usd: string;
        total_sell_token_amount: string;
        total_sell_usd: string;
        total_buy_count: number;
        total_sell_count: number;
      }[];
    };
  };
};
type TradesResponse = {
  data: {
    attributes: {
      block_timestamp: string;
      tx_hash: string;
      pool_dex: string;
      from_token_address: string;
      to_token_address: string;
      from_token_amount: string;
      to_token_amount: string;
      price_from_in_usd: string;
      price_to_in_usd: string;
      volume_in_usd: string;
    };
  }[];
  meta?: { next_cursor?: string | null };
};
type PoolsResponse = {
  data: {
    attributes: { reserve_in_usd: string | null; volume_usd: { h24: string | null } };
    relationships: { dex: { data: { id: string } } };
  }[];
  included?: { id: string; type: string; attributes: { name?: string } }[];
};

const MINUTE = 60_000;
const PAGE = 100;
const MAX_PAGES = 10;
const TRADE_WINDOW_DAYS = 30;

export class CoinGeckoAdapter implements MarketDataAdapter {
  private readonly base: string;
  private readonly headers: Record<string, string>;
  private readonly pro: boolean;

  constructor(apiKey: string, plan: 'pro' | 'demo') {
    this.pro = plan === 'pro';
    this.base = this.pro ? 'https://pro-api.coingecko.com/api/v3' : 'https://api.coingecko.com/api/v3';
    this.headers = { [this.pro ? 'x-cg-pro-api-key' : 'x-cg-demo-api-key']: apiKey };
  }

  private get<T>(path: string, ttlMs: number): Promise<T> {
    return cachedJson<T>('CoinGecko', `${this.base}${path}`, this.headers, ttlMs);
  }

  async spotPrice(mint: string): Promise<SpotPrice> {
    const res = await this.get<TokenPriceResponse>(
      `/simple/token_price/solana?contract_addresses=${mint}&vs_currencies=usd&include_24hr_change=true`,
      MINUTE
    );
    const row = res[mint];
    if (row?.usd === undefined) throw new Error(`CoinGecko has no price for ${mint}`);
    return { usd: row.usd, change24hPct: row.usd_24h_change ?? null };
  }

  async dailyPrices(mint: string): Promise<readonly DailyPrice[]> {
    // Bucket the "to" bound to the hour so every caller shares one cached response.
    const to = Math.floor(Date.now() / 3_600_000) * 3600;
    const from = this.pro ? 1_546_300_800 : to - 364 * 86_400; // Demo is capped at 365 days.
    const res = await this.get<MarketChartResponse>(
      `/coins/solana/contract/${mint}/market_chart/range?vs_currency=usd&from=${from}&to=${to}&interval=daily`,
      10 * MINUTE
    );
    // The final point is the live price, not a 00:00 UTC close: keep exact midnights only.
    const byDay = new Map<string, number>();
    for (const [ms, usd] of res.prices) if (ms % DAY_MS === 0) byDay.set(dayOf(ms), usd);
    return [...byDay].map(([day, usd]) => ({ day, usd })).sort((a, b) => a.day.localeCompare(b.day));
  }

  async liquidity(mint: string): Promise<Liquidity | null> {
    // The first page holds the token's 20 most active pools, which is where its depth and volume are.
    const res = await this.get<PoolsResponse>(`/onchain/networks/solana/tokens/${mint}/pools?include=dex`, 5 * MINUTE);
    const pools = res.data.map((p) => ({
      dexId: p.relationships.dex.data.id,
      reserveUsd: Number(p.attributes.reserve_in_usd ?? 0),
      volumeUsd: Number(p.attributes.volume_usd.h24 ?? 0),
    }));
    const deepest = pools.toSorted((a, b) => b.reserveUsd - a.reserveUsd)[0];
    if (!deepest || !(deepest.reserveUsd > 0)) return null;
    const dex = res.included?.find((i) => i.type === 'dex' && i.id === deepest.dexId)?.attributes.name;
    return {
      dex: dex ?? deepest.dexId,
      reserveUsd: deepest.reserveUsd,
      volume24hUsd: pools.reduce((sum, p) => sum + p.volumeUsd, 0),
    };
  }

  async priceAtUtcMidnight(mint: string, day: string): Promise<number | null> {
    dayStartMs(day);
    return (await this.dailyPrices(mint)).find((p) => p.day === day)?.usd ?? null;
  }

  async walletBalance(wallet: string, mint: string): Promise<number> {
    for (let page = 1; page <= MAX_PAGES; page++) {
      const res = await this.get<BalancesResponse>(
        `/onchain/wallets/${wallet}/balances?networks=solana&per_page=${PAGE}&page=${page}`,
        MINUTE
      );
      const { balances } = res.data.attributes;
      const row = balances.find((b) => b.address === mint);
      if (row) return Number(row.balance);
      if (balances.length < PAGE) break;
    }
    return 0;
  }

  async walletSwapTotals(wallet: string, mint: string): Promise<SwapTotals | null> {
    for (let page = 1; page <= MAX_PAGES; page++) {
      const res = await this.get<PnlResponse>(
        `/onchain/wallets/${wallet}/pnl?networks=solana&per_page=300&page=${page}`,
        5 * MINUTE
      );
      const stats = res.data.attributes.token_stats;
      const t = stats.find((s) => s.address === mint);
      if (t) {
        return {
          boughtAmount: Number(t.total_buy_token_amount),
          boughtUsd: Number(t.total_buy_usd),
          soldAmount: Number(t.total_sell_token_amount),
          soldUsd: Number(t.total_sell_usd),
          buyCount: t.total_buy_count,
          sellCount: t.total_sell_count,
        };
      }
      if (stats.length < 300) break;
    }
    return null;
  }

  async walletTrades(wallet: string, mint: string, sinceDay: string): Promise<readonly Trade[]> {
    const since = Math.floor(dayStartMs(sinceDay) / 1000);
    // CoinGecko rejects a `to` in the future; rounding down to the cache TTL keeps URLs cacheable.
    const now = Math.floor(Date.now() / (5 * MINUTE)) * ((5 * MINUTE) / 1000);
    const windows: [number, number][] = [];
    for (let to = now; to > since; to -= TRADE_WINDOW_DAYS * 86_400) {
      windows.push([Math.max(since, to - TRADE_WINDOW_DAYS * 86_400), to]);
    }
    const pages = await Promise.all(windows.map(([from, to]) => this.tradesInWindow(wallet, mint, from, to)));
    return pages.flat().sort((a, b) => b.at.localeCompare(a.at));
  }

  private async tradesInWindow(wallet: string, mint: string, from: number, to: number): Promise<Trade[]> {
    const trades: Trade[] = [];
    let cursor: string | null | undefined;
    for (let page = 0; page < MAX_PAGES; page++) {
      const res = await this.get<TradesResponse>(
        `/onchain/networks/solana/wallets/${wallet}/trades?token=${mint}&from=${from}&to=${to}&per_page=300${cursor ? `&cursor=${cursor}` : ''}`,
        5 * MINUTE
      );
      for (const { attributes: a } of res.data) {
        const buy = a.to_token_address === mint;
        trades.push({
          at: a.block_timestamp,
          side: buy ? 'buy' : 'sell',
          amount: Number(buy ? a.to_token_amount : a.from_token_amount),
          priceUsd: Number(buy ? a.price_to_in_usd : a.price_from_in_usd),
          valueUsd: Number(a.volume_in_usd),
          venue: a.pool_dex,
          txHash: a.tx_hash,
        });
      }
      cursor = res.meta?.next_cursor;
      if (!cursor) break;
    }
    return trades;
  }
}
