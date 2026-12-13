// 01Resolved API implementation of ProjectDataAdapter (https://api.01resolved.com/v1).
// The only file that knows 01Resolved URLs and response shapes.

import { cachedJson } from '@/adapters/http';
import type {
  Figure,
  IcoAllocation,
  NavChart,
  Project,
  ProjectDataAdapter,
  ProjectSummary,
  Proposal,
} from '@/adapters/project-data';
import { byGroup, dayLabel, type Interval, lastComplete, periodLabel } from '@/lib/figures';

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
type Pct = { pct: string | null } | null;
type FullMetrics = {
  tokenPrice: string | null;
  priceChange24h: Pct;
  priceChange7d: Pct;
  liquidity: { usd: string | null } | null;
  volume24h: { usd: string | null } | null;
  marketCap: { usd: string | null; circulatingSupply: string | null } | null;
  fdv: { usd: string | null; totalSupply: string | null } | null;
  icoReturn: Pct;
  nav: { adjustedSupply: string | null } | null;
};
type TreasuryOverview = {
  nav: string | null;
  navPerAdjustedShare: string | null;
  spotPremiumDiscountToNav: string | null;
  monthlyAllowance: string | null;
  allowance: { remainingUsd: string | null } | null;
};
type Runway = {
  nonNativeTreasuryValueUsd: string | null;
  runwayExcludingLpMonths: string | null;
  runwayIncludingLpMonths: string | null;
};
type Revenue = { period: string; revenue: string };
type Expense = { period: string; expense: string };
type Holders = { meta: { totalItems: number; holderView: { top5Percentage: string | null } | null } };
type ProposalStats = { total: number; succeeded: number; defeated: number };
type IcoDetails = { icoPrice: string | number | null };
type IcoRaise = { fundsAccepted: string | null; committedAmount: string | null; totalContributors: number | null };
type Package = { locked: number | null; cliff: { date: string | null } | null };
type Growth = {
  metrics: { metricId: string; unit: string; semantics: string; latest: { date: string; value: string } | null }[];
};
type NavAsChart = {
  historical: { timestamp: string; navAs: string; premiumDiscountPct: string; treasuryValueUsd: string }[];
  projected: { timestamp: string; navAs: string }[] | null;
  decisionMarkets: { closeAt: string; proposalTitle: string; status: string; proposalUrl: string | null }[] | null;
};
type ProposalRow = { publicKey: string; title: string; creationDate: string; result: string | null };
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

  async navChart(slug: string): Promise<NavChart> {
    const chart = await this.get<NavAsChart>(
      `/dao/treasury/nav-as-chart?slug=${encodeURIComponent(slug)}&range=ALL`,
      60 * MINUTE
    );
    return {
      history: chart.historical.map((p) => ({
        at: p.timestamp,
        navAsUsd: Number(p.navAs),
        premiumPct: Number(p.premiumDiscountPct),
        treasuryUsd: Number(p.treasuryValueUsd),
      })),
      projected: (chart.projected ?? []).flatMap((p) => {
        const navAsUsd = num(p.navAs);
        return navAsUsd === null ? [] : [{ at: p.timestamp, navAsUsd }];
      }),
      markets: (chart.decisionMarkets ?? []).map((m) => ({
        at: m.closeAt,
        title: m.proposalTitle,
        status: m.status,
        url: m.proposalUrl,
      })),
    };
  }

  async proposals(slug: string): Promise<readonly Proposal[]> {
    const rows = await this.get<ProposalRow[]>(`/proposal?slug=${encodeURIComponent(slug)}&limit=20`, 5 * MINUTE);
    return rows.map((r) => ({ publicKey: r.publicKey, title: r.title, createdAt: r.creationDate }));
  }

  async figures(slug: string, mint: string, today: string): Promise<readonly Figure[]> {
    const q = `slug=${encodeURIComponent(slug)}`;
    const ttl = 2 * MINUTE;
    const yesterday = new Date(Date.parse(`${today}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
    const settled = await Promise.allSettled([
      this.get<FullMetrics>(`/project-overview/market-metrics?${q}`, ttl).then(market),
      this.get<TreasuryOverview>(`/dao/treasury/overview?${q}`, ttl).then(treasury),
      this.get<Runway>(`/dao/treasury/runway-breakdown?${q}`, ttl).then(runway),
      this.periodFigures(q, today),
      this.fullGet<Holders>(`/project-overview/token-holders?baseMint=${encodeURIComponent(mint)}&limit=1`, ttl).then(
        holders
      ),
      this.get<ProposalStats>(`/proposal/analytics?${q}`, ttl).then(proposalStats),
      this.get<ProposalRow[]>(`/proposal?${q}&limit=20`, 5 * MINUTE).then(latestProposal),
      this.get<IcoDetails>(`/project-overview/ico-details?${q}`, 60 * MINUTE).then(icoDetails),
      this.get<IcoRaise>(`/project-overview/ico-contributor?${q}`, 60 * MINUTE).then(icoRaise),
      this.get<Package>(`/project-overview/performance-package?${q}`, ttl).then(teamPackage),
      this.get<Growth>(`/growth-feed?${q}&from=${yesterday}&to=${yesterday}`, 10 * MINUTE).then(growth),
    ]);
    return byGroup(settled.flatMap((r) => (r.status === 'fulfilled' ? r.value : [])));
  }

  /** Last complete month and quarter of revenue and expenses, totals, and net income. */
  private async periodFigures(q: string, today: string): Promise<Figure[]> {
    const [revM, revQ, expM, expQ, revTotal, expTotal] = await Promise.all([
      this.get<Revenue[]>(`/dao/revenues?${q}`, 10 * MINUTE),
      this.get<Revenue[]>(`/dao/revenues?${q}&interval=quarter`, 10 * MINUTE),
      this.get<Expense[]>(`/dao/expenses?${q}`, 10 * MINUTE),
      this.get<Expense[]>(`/dao/expenses?${q}&interval=quarter`, 10 * MINUTE),
      this.get<{ totalRevenue: string | null }>(`/dao/total-revenue?${q}`, 10 * MINUTE),
      this.get<{ totalExpense: string | null }>(`/dao/total-expense?${q}`, 10 * MINUTE),
    ]);
    const out: Figure[] = [];
    const add = (id: string, label: string, value: number | null, format: Figure['format'] = 'usd') => {
      if (value !== null) out.push({ id, label, group: 'Financials', format, value });
    };
    const period = <T extends { period: string }>(rows: T[], interval: Interval, pick: (r: T) => string) => {
      const r = lastComplete(rows, interval, today);
      return r ? { label: periodLabel(r.period.slice(0, 10), interval), value: num(pick(r)), period: r.period } : null;
    };
    const rm = period(revM, 'month', (r) => r.revenue);
    const rq = period(revQ, 'quarter', (r) => r.revenue);
    const em = period(expM, 'month', (r) => r.expense);
    const eq = period(expQ, 'quarter', (r) => r.expense);
    if (rm) add('revenue_last_month', `Revenue, ${rm.label}`, rm.value);
    if (rq) add('revenue_last_quarter', `Revenue, ${rq.label}`, rq.value);
    if (em) add('expenses_last_month', `Expenses, ${em.label}`, em.value);
    if (eq) add('expenses_last_quarter', `Expenses, ${eq.label}`, eq.value);
    const eqSame = eq && expQ.find((r) => r.period === rq?.period);
    if (rq && rq.value !== null && eqSame) {
      const e = num(eqSame.expense);
      if (e !== null) add('net_income_last_quarter', `Net income, ${rq.label}`, rq.value - e, 'signed_usd');
    }
    add('revenue_total', 'Revenue, all time', num(revTotal.totalRevenue));
    add('expenses_total', 'Expenses, all time', num(expTotal.totalExpense));
    return out;
  }

  /** For the one endpoint whose useful fields sit in `meta`. */
  private fullGet<T>(path: string, ttlMs: number): Promise<T> {
    return cachedJson<T>('01Resolved', `${this.base}${path}`, { 'x-api-key': this.apiKey }, ttlMs);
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

/** Builds figures from (id, label, format, raw value) rows, dropping any value that is missing. */
const figures = (
  group: string,
  rows: readonly (readonly [string, string, Figure['format'], string | number | null | undefined])[]
): Figure[] =>
  rows.flatMap(([id, label, format, raw]): Figure[] => {
    if (raw === null || raw === undefined) return [];
    if (format === 'text' || format === 'date') return [{ id, label, group, format, value: String(raw) }];
    const value = typeof raw === 'number' ? raw : num(raw);
    return value === null ? [] : [{ id, label, group, format, value }];
  });

const market = (m: FullMetrics): Figure[] =>
  figures('Market', [
    ['price', 'Price', 'usd_price', m.tokenPrice],
    ['price_change_24h', 'Price change, 24h', 'signed_pct', m.priceChange24h?.pct],
    ['price_change_7d', 'Price change, 7d', 'signed_pct', m.priceChange7d?.pct],
    ['market_cap', 'Market cap', 'usd', m.marketCap?.usd],
    ['fdv', 'FDV', 'usd', m.fdv?.usd],
    ['liquidity', 'Liquidity', 'usd', m.liquidity?.usd],
    ['volume_24h', 'Volume, 24h', 'usd', m.volume24h?.usd],
    ['ico_return', 'Return since ICO', 'signed_pct', m.icoReturn?.pct],
  ]).concat(
    figures('Supply', [
      ['total_supply', 'Total supply', 'tokens', m.fdv?.totalSupply],
      ['circulating_supply', 'Circulating supply', 'tokens', m.marketCap?.circulatingSupply],
      ['adjusted_supply', 'Adjusted supply', 'tokens', m.nav?.adjustedSupply],
    ])
  );

const treasury = (t: TreasuryOverview): Figure[] =>
  figures('Treasury', [
    ['nav', 'NAV', 'usd', t.nav],
    ['nav_as', 'NAV/AS', 'usd_price', t.navPerAdjustedShare],
    ['prem_disc', 'Prem/Disc to NAV/AS', 'signed_pct', t.spotPremiumDiscountToNav],
  ]).concat(
    figures('Financials', [
      ['monthly_allowance', 'Monthly allowance', 'usd', t.monthlyAllowance],
      ['allowance_remaining', 'Allowance left this month', 'usd', t.allowance?.remainingUsd],
    ])
  );

const runway = (r: Runway): Figure[] =>
  figures('Treasury', [
    ['treasury_ex_lp', 'Treasury excl. LP', 'usd', r.nonNativeTreasuryValueUsd],
    ['runway_ex_lp', 'Runway excl. LP', 'months', r.runwayExcludingLpMonths],
    ['runway_incl_lp', 'Runway incl. LP', 'months', r.runwayIncludingLpMonths],
  ]);

const holders = (h: Holders): Figure[] =>
  figures('Holders', [
    ['holders', 'Holders', 'count', h.meta.totalItems],
    ['top5_share', 'Top 5 holders, share of adjusted supply', 'pct', h.meta.holderView?.top5Percentage],
  ]);

const proposalStats = (p: ProposalStats): Figure[] =>
  figures('Governance', [
    ['proposals_total', 'Proposals', 'count', p.total],
    ['proposals_passed', 'Proposals passed', 'count', p.succeeded],
    ['proposals_failed', 'Proposals failed', 'count', p.defeated],
  ]);

const RESULT: Record<string, string> = {
  approved: 'Approved',
  rejected: 'Rejected',
  failed: 'Failed',
  passed: 'Passed',
};

const latestProposal = (rows: ProposalRow[]): Figure[] => {
  const p = rows[0];
  if (!p) return [];
  return figures('Governance', [
    ['latest_proposal', 'Latest proposal', 'text', p.title],
    ['latest_proposal_result', 'Latest proposal result', 'text', p.result ? (RESULT[p.result] ?? p.result) : null],
  ]);
};

const icoDetails = (d: IcoDetails): Figure[] => figures('ICO', [['ico_price', 'ICO price', 'usd_price', d.icoPrice]]);

const icoRaise = (r: IcoRaise): Figure[] => {
  const accepted = num(r.fundsAccepted);
  const committed = num(r.committedAmount);
  return figures('ICO', [
    ['ico_raised', 'Raised at ICO', 'usd', accepted],
    ['ico_committed', 'Committed at ICO', 'usd', committed],
    ['ico_oversubscription', 'ICO oversubscription', 'ratio', accepted && committed ? committed / accepted : null],
    ['ico_contributors', 'ICO contributors', 'count', r.totalContributors],
  ]);
};

const teamPackage = (p: Package): Figure[] =>
  figures('Supply', [
    ['team_locked', 'Team tokens locked', 'tokens', p.locked],
    ['team_cliff', 'Team unlock cliff', 'date', p.cliff?.date?.slice(0, 10)],
  ]);

/** Growth Feed metrics differ by project; the label comes from the metric id, e.g. daily_active_users. */
const growth = (g: Growth): Figure[] =>
  g.metrics.flatMap((m) => {
    if (!m.latest) return [];
    const name = m.metricId.replace(/_usd$/, '').replace(/_/g, ' ');
    const label = `${name.charAt(0).toUpperCase()}${name.slice(1)}, ${dayLabel(m.latest.date)}`;
    return figures('Operations', [[`op_${m.metricId}`, label, m.unit === 'USD' ? 'usd' : 'count', m.latest.value]]);
  });
