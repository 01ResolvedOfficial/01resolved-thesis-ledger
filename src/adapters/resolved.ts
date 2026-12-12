// 01Resolved API implementation of ProjectDataAdapter (https://api.01resolved.com/v1).
// The only file that knows 01Resolved URLs and response shapes.

import { cachedJson } from '@/adapters/http';
import type {
  IcoAllocation,
  Project,
  ProjectDataAdapter,
  ProjectHistoryPoint,
  ProjectSummary,
  Proposal,
} from '@/adapters/project-data';

type Envelope<T> = { data: T };
type LaunchRow = {
  organizationSlug: string;
  organizationName: string;
  organizationImageUrl: string | null;
  tokenSymbol: string | null;
  fdv: string | null;
  navPerAdjustedShareUsd: string | null;
  premiumDiscountPct: string | null;
};
type MarketMetrics = { baseMint: string };
type NavAsChart = {
  historical: { timestamp: string; navAs: string; premiumDiscountPct: string; treasuryValueUsd: string }[];
};
type ProposalRow = { publicKey: string; title: string; creationDate: string };
type IcoRow = { projectSlug: string; contribution: number; refunded: number; allocation: number };

const MINUTE = 60_000;

const num = (s: string | null): number | null => {
  const n = s === null ? Number.NaN : Number(s);
  return Number.isFinite(n) ? n : null;
};

export class ResolvedAdapter implements ProjectDataAdapter {
  constructor(
    private readonly base: string,
    private readonly apiKey: string
  ) {}

  private async get<T>(path: string, ttlMs: number): Promise<T> {
    return (await cachedJson<Envelope<T>>('01Resolved', `${this.base}${path}`, { 'x-api-key': this.apiKey }, ttlMs))
      .data;
  }

  private launches(): Promise<LaunchRow[]> {
    return this.get<LaunchRow[]>('/global-dashboard/projects-launch?limit=100', 5 * MINUTE);
  }

  async projects(): Promise<readonly ProjectSummary[]> {
    return (await this.launches()).filter((r) => r.tokenSymbol).map(summary);
  }

  async project(slug: string): Promise<Project | null> {
    const row = (await this.launches()).find((r) => r.organizationSlug === slug);
    if (!row?.tokenSymbol) return null;
    const metrics = await this.get<MarketMetrics>(
      `/project-overview/market-metrics?slug=${encodeURIComponent(slug)}`,
      60 * MINUTE
    );
    return {
      ...summary(row),
      mint: metrics.baseMint,
      fdvUsd: num(row.fdv),
      navAsUsd: num(row.navPerAdjustedShareUsd),
      premiumPct: num(row.premiumDiscountPct),
    };
  }

  async history(slug: string): Promise<readonly ProjectHistoryPoint[]> {
    const chart = await this.get<NavAsChart>(
      `/dao/treasury/nav-as-chart?slug=${encodeURIComponent(slug)}&range=ALL`,
      60 * MINUTE
    );
    return chart.historical.map((p) => ({
      at: p.timestamp,
      navAsUsd: Number(p.navAs),
      premiumPct: Number(p.premiumDiscountPct),
      treasuryUsd: Number(p.treasuryValueUsd),
    }));
  }

  async proposals(slug: string): Promise<readonly Proposal[]> {
    const rows = await this.get<ProposalRow[]>(`/proposal?slug=${encodeURIComponent(slug)}&limit=20`, 5 * MINUTE);
    return rows.map((r) => ({ publicKey: r.publicKey, title: r.title, createdAt: r.creationDate }));
  }

  async icoAllocation(wallet: string, slug: string): Promise<IcoAllocation | null> {
    const rows = await this.get<IcoRow[]>(
      `/trading-activity/special-wallet/ico-participation?walletPublicKey=${wallet}&limit=100`,
      60 * MINUTE
    );
    const row = rows.find((r) => r.projectSlug === slug);
    return row && row.allocation > 0 ? { tokens: row.allocation, costUsd: row.contribution - row.refunded } : null;
  }
}

const summary = (r: LaunchRow): ProjectSummary => ({
  slug: r.organizationSlug,
  name: r.organizationName,
  symbol: r.tokenSymbol ?? '',
  imageUrl: r.organizationImageUrl,
});
