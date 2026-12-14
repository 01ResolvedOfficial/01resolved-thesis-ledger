// Server-side wiring: adapters from environment variables. The only place the
// providers are chosen, so swapping CoinGecko for 01Resolved data is one line.

import { CoinGeckoAdapter } from '@/adapters/coingecko';
import type { MarketDataAdapter } from '@/adapters/market-data';
import type { ProjectDataAdapter } from '@/adapters/project-data';
import { ResolvedAdapter } from '@/adapters/resolved';

const env = (name: string): string => {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
};

let market: MarketDataAdapter | undefined;
let projects: ProjectDataAdapter | undefined;

export function marketData(): MarketDataAdapter {
  market ??= new CoinGeckoAdapter(env('COINGECKO_API_KEY'), env('COINGECKO_PLAN') === 'pro' ? 'pro' : 'demo');
  return market;
}

export function projectData(): ProjectDataAdapter {
  projects ??= new ResolvedAdapter(env('RESOLVED_API_BASE'), env('RESOLVED_API_KEY'));
  return projects;
}

/** Base URL and key of the main 01Resolved API, for verifying sign-in tokens. */
export function resolvedApi(): { base: string; key: string } {
  return { base: env('RESOLVED_API_BASE'), key: env('RESOLVED_API_KEY') };
}
