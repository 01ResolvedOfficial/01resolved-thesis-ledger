// 01Resolved API implementation of ProjectDataAdapter (https://api.01resolved.com/v1).
// The only file that knows 01Resolved URLs and response shapes.

import { cachedJson } from '@/adapters/http';
import type {
  Figure,
  IcoAllocation,
  NavChart,
  Project,
  ProjectDataAdapter,
  ProjectSocialType,
  ProjectSummary,
  Proposal,
} from '@/adapters/project-data';
import { addDays } from '@/lib/days';
import { byGroup, type Interval, monthly, periodEnd, periodId, periodLabel, type Semantics } from '@/lib/figures';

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
type DaoOverview = {
  baseMint: string;
  url: string | null;
  socials: { type: string; value: string }[] | null;
};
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
type Holders = {
  meta: { holderView: { eligibleHolders: number | null; top5Percentage: string | null } | null };
};
type ProposalStats = { total: number; succeeded: number; defeated: number };
type IcoDetails = { icoPrice: string | number | null };
type IcoRaise = { fundsAccepted: string | null; committedAmount: string | null; totalContributors: number | null };
type Package = { locked: number | null; cliff: { date: string | null } | null };
type Growth = {
  metrics: {
    metricId: string;
    unit: string;
    semantics: string;
    observations: { date: string; value: string }[] | null;
  }[];
};
type NavAsChart = {
  historical: {
    timestamp: string;
    navAs: string;
    premiumDiscountPct: string;
    treasuryValueUsd: string;
    adjustedSupply: string;
  }[];
  projected: { timestamp: string; navAs: string }[] | null;
  decisionMarkets:
    | {
        closeAt: string;
        proposalTitle: string;
        status: string;
        proposalUrl: string | null;
        passBy: string | null;
        Threshold: string | null;
      }[]
    | null;
};

type ProposalRow = {
  publicKey: string;
  title: string;
  creationDate: string;
  result: string | null;
  status: string | null;
};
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
    const q = `slug=${encodeURIComponent(slug)}`;
    const overview = await this.get<DaoOverview>(`/dao/overview?${q}`, 60 * MINUTE).catch(() => null);
    const mint =
      overview?.baseMint ??
      (await this.get<MarketMetrics>(`/project-overview/market-metrics?${q}`, 60 * MINUTE)).baseMint;
    return {
      ...summary(row),
      mint,
      fdvUsd: num(row.fdv),
      navAsUsd: num(row.navPerAdjustedShareUsd),
      premiumPct: num(row.premiumDiscountPct),
      url: overview?.url ? externalHref(overview.url) : null,
      socials: (overview?.socials ?? []).flatMap((s) => {
        const value = externalHref(s.value);
        return isProjectSocialType(s.type) && value ? [{ type: s.type, value }] : [];
      }),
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
        adjSupply: Number(p.adjustedSupply),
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
        passByPct: num(m.passBy),
        thresholdPct: num(m.Threshold),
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
    const yesterday = addDays(today, -1);
    const settled = await Promise.allSettled([
      this.get<FullMetrics>(`/project-overview/market-metrics?${q}`, ttl).then(market),
      this.get<TreasuryOverview>(`/dao/treasury/overview?${q}`, ttl).then(treasury),
      this.get<Runway>(`/dao/treasury/runway-breakdown?${q}`, ttl).then(runway),
      this.periodFigures(q, today),
      this.fullGet<Holders>(`/project-overview/token-holders?baseMint=${encodeURIComponent(mint)}&limit=1`, ttl).then(
        holders
      ),
      this.get<ProposalStats>(`/proposal/analytics?${q}`, ttl).then(proposalStats),
      this.get<ProposalRow[]>(`/proposal?${q}&limit=100`, 5 * MINUTE).then(proposalResults),
      this.get<IcoDetails>(`/project-overview/ico-details?${q}`, 60 * MINUTE).then(icoDetails),
      this.get<IcoRaise>(`/project-overview/ico-contributor?${q}`, 60 * MINUTE).then(icoRaise),
      this.get<Package>(`/project-overview/performance-package?${q}`, ttl).then(teamPackage),
      // The longest range the feed allows, rolled up into calendar months.
      this.get<Growth>(`/growth-feed?${q}&from=${addDays(yesterday, -365)}&to=${yesterday}`, 10 * MINUTE).then((g) =>
        growth(g, today)
      ),
    ]);
    return byGroup(settled.flatMap((r) => (r.status === 'fulfilled' ? r.value : [])));
  }

  /** Revenue, expenses and net income for every complete month and quarter, and all-time totals. */
  private async periodFigures(q: string, today: string): Promise<Figure[]> {
    const [revM, revQ, expM, expQ, revTotal, expTotal] = await Promise.all([
      this.get<Revenue[]>(`/dao/revenues?${q}`, 10 * MINUTE),
      this.get<Revenue[]>(`/dao/revenues?${q}&interval=quarter`, 10 * MINUTE),
      this.get<Expense[]>(`/dao/expenses?${q}`, 10 * MINUTE),
      this.get<Expense[]>(`/dao/expenses?${q}&interval=quarter`, 10 * MINUTE),
      this.get<{ totalRevenue: string | null }>(`/dao/total-revenue?${q}`, 10 * MINUTE),
      this.get<{ totalExpense: string | null }>(`/dao/total-expense?${q}`, 10 * MINUTE),
    ]);
    const rows = (interval: Interval, rev: Revenue[], exp: Expense[]) => {
      const done = (period: string) => periodEnd(period.slice(0, 10), interval) <= today;
      const r = rev.filter((x) => done(x.period)).map((x) => ({ period: x.period, value: num(x.revenue) }));
      const e = exp.filter((x) => done(x.period)).map((x) => ({ period: x.period, value: num(x.expense) }));
      // Net income only where both sides are on record for the period.
      const n = r.flatMap((x) => {
        const cost = e.find((y) => y.period === x.period)?.value;
        return x.value !== null && cost !== undefined && cost !== null
          ? [{ period: x.period, value: x.value - cost }]
          : [];
      });
      return [
        ...series('revenue', 'Revenue', interval, r, 'usd'),
        ...series('expenses', 'Expenses', interval, e, 'usd'),
        ...series('net_income', 'Net income', interval, n, 'signed_usd'),
      ];
    };
    return [
      ...rows('month', revM, expM),
      ...rows('quarter', revQ, expQ),
      ...figures('Financials', [
        ['revenue_total', 'Revenue (all time)', 'usd', revTotal.totalRevenue],
        ['expenses_total', 'Expenses (all time)', 'usd', expTotal.totalExpense],
      ]),
    ];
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

const PROJECT_SOCIAL_TYPES: readonly ProjectSocialType[] = [
  'x',
  'youtube',
  'discord',
  'github',
  'website',
  'telegram',
  'fundraise_page',
  'docs',
];

const isProjectSocialType = (type: string): type is ProjectSocialType =>
  (PROJECT_SOCIAL_TYPES as readonly string[]).includes(type);

/** Project links are admin-entered; add a missing scheme and keep only web URLs. */
const externalHref = (value: string): string | null => {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const url = new URL(withScheme);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
  } catch {
    return null;
  }
};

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
    ['price_change_24h', 'Price (24h)', 'signed_pct', m.priceChange24h?.pct],
    ['price_change_7d', 'Price (7d)', 'signed_pct', m.priceChange7d?.pct],
    ['market_cap', 'Market cap', 'usd', m.marketCap?.usd],
    ['fdv', 'FDV', 'usd', m.fdv?.usd],
    ['liquidity', 'Liquidity', 'usd', m.liquidity?.usd],
    ['volume_24h', 'Volume (24h)', 'usd', m.volume24h?.usd],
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
    ['prem_disc', 'Prem/Disc', 'signed_pct', t.spotPremiumDiscountToNav],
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
    // Holders of the adjusted supply: protocol and DAO wallets left out, as 01Resolved counts them.
    ['holders', 'Holders', 'count', h.meta.holderView?.eligibleHolders],
    ['top5_share', 'Top 5 holders share', 'pct', h.meta.holderView?.top5Percentage],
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

/** One figure per proposal, newest first: its result, or its status while it has none. */
const proposalResults = (rows: ProposalRow[]): Figure[] =>
  rows.flatMap((p) => {
    const raw = p.result || p.status;
    if (!raw) return [];
    return figures('Governance', [
      [`proposal_${p.publicKey.toLowerCase().slice(0, 12)}`, p.title, 'text', RESULT[raw] ?? capitalize(raw)],
    ]).map((f) => ({ ...f, family: { key: 'proposal', label: 'Proposal result', option: p.title } }));
  });

const capitalize = (s: string) => `${s.charAt(0).toUpperCase()}${s.slice(1)}`;

/** Figures for each complete period, newest first, one family per kind and interval. */
const series = (
  kind: string,
  name: string,
  interval: Interval,
  rows: readonly { period: string; value: number | null }[],
  format: Figure['format']
): Figure[] =>
  [...rows]
    .sort((a, b) => b.period.localeCompare(a.period))
    .flatMap((r) => {
      const start = r.period.slice(0, 10);
      const option = periodLabel(start, interval);
      return figures('Financials', [
        [`${kind}_${periodId(start, interval)}`, `${name}, ${option}`, format, r.value],
      ]).map((f) => ({ ...f, family: { key: `${kind}_${interval}`, label: `${name} (${interval})`, option } }));
    });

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

// The Growth Feed sends catalog ids only; these are the catalog's names for them.
const METRIC_NAMES: Record<string, string> = {
  new_users: 'New users',
  app_downloads: 'App downloads',
  total_users: 'Total users',
  daily_active_users: 'Daily active users',
  transactions: 'Transactions',
  protocol_volume_usd: 'Protocol volume',
  value_held_usd: 'Value held',
  net_inflows_usd: 'Net inflows',
  supplied_assets_usd: 'Supplied assets',
  outstanding_borrows_usd: 'Outstanding borrows',
  stablecoin_supply_usd: 'Stablecoin supply',
  stablecoin_mint_volume_usd: 'Stablecoins minted',
  stablecoin_redemption_volume_usd: 'Stablecoins redeemed',
  yield_earned_usd: 'Yield earned',
  staked_tokens_usd: 'Tokens staked',
  unclaimed_rewards_usd: 'Unclaimed rewards',
};

const SEMANTICS: readonly Semantics[] = ['flow', 'stock', 'interval_unique'];

/** Operating metrics by complete month: flows summed, stocks at month end, daily uniques averaged. */
const growth = (g: Growth, today: string): Figure[] =>
  g.metrics.flatMap((m) => {
    const semantics = SEMANTICS.find((s) => s === m.semantics);
    if (!semantics) return [];
    const base = METRIC_NAMES[m.metricId] ?? capitalize(m.metricId.replace(/_usd$/, '').replace(/_/g, ' '));
    const name = semantics === 'interval_unique' ? `Avg. ${base.toLowerCase()}` : base;
    const days = (m.observations ?? []).flatMap((o) => {
      const value = num(o.value);
      return value === null ? [] : [{ date: o.date, value }];
    });
    return series(
      `op_${m.metricId}`,
      name,
      'month',
      monthly(days, semantics, today).map((x) => ({ period: `${x.month}-01`, value: x.value })),
      m.unit !== 'USD' ? 'count' : m.metricId === 'net_inflows_usd' ? 'signed_usd' : 'usd'
    ).map((f) => ({ ...f, group: 'Operations' }));
  });
