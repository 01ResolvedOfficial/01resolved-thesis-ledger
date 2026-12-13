// Project data boundary: ownership coin metadata, NAV/AS and treasury history,
// proposals and ICO allocations. 01Resolved's public API implements it today;
// after the merge it is a direct call into 01resolved-api.

export interface ProjectSummary {
  readonly slug: string;
  readonly name: string;
  readonly symbol: string;
  readonly imageUrl: string | null;
}

export type ProjectSocialType =
  | 'x'
  | 'youtube'
  | 'discord'
  | 'github'
  | 'website'
  | 'telegram'
  | 'fundraise_page'
  | 'docs';

export interface ProjectSocial {
  readonly type: ProjectSocialType;
  readonly value: string;
}

export interface Project extends ProjectSummary {
  readonly mint: string;
  readonly fdvUsd: number | null;
  readonly navAsUsd: number | null;
  readonly premiumPct: number | null;
  readonly url: string | null;
  readonly socials: readonly ProjectSocial[];
}

/** One NAV/AS snapshot. `at` is an ISO timestamp. */
export interface ProjectHistoryPoint {
  readonly at: string;
  readonly navAsUsd: number;
  readonly premiumPct: number;
  readonly treasuryUsd: number;
  /** Supply less treasury and other excluded holdings: the shares NAV/AS divides by. */
  readonly adjSupply: number;
}

/** A decision market, placed on the chart where it closed. */
export interface MarketMark {
  readonly at: string;
  readonly title: string;
  /** As the API gives it: approved, rejected, failed, pending… */
  readonly status: string;
  readonly url: string | null;
  /** How far the pass side finished from the threshold, in percent; negative when it failed. */
  readonly passByPct: number | null;
  /** The threshold the pass price had to beat, in percent. */
  readonly thresholdPct: number | null;
}

/** NAV/AS history, its forecast at the current monthly allowance, and the project's decision markets. */
export interface NavChart {
  readonly history: readonly ProjectHistoryPoint[];
  readonly projected: readonly { readonly at: string; readonly navAsUsd: number }[];
  readonly markets: readonly MarketMark[];
}

export interface Proposal {
  readonly publicKey: string;
  readonly title: string;
  readonly createdAt: string;
}

/** Tokens a wallet received from the project's ICO, and what it paid for them net of refunds. */
export interface IcoAllocation {
  readonly tokens: number;
  readonly costUsd: number;
}

export type FigureFormat =
  | 'usd'
  | 'usd_price'
  | 'signed_usd'
  | 'pct'
  | 'signed_pct'
  | 'count'
  | 'tokens'
  | 'months'
  | 'ratio'
  | 'date'
  | 'text';

/** One metric a thesis can cite. Period figures carry the period in the label: "Revenue, Q3 2026". */
export interface Figure {
  readonly id: string;
  readonly label: string;
  readonly group: string;
  readonly format: FigureFormat;
  readonly value: number | string;
  /**
   * Figures that are one choice from a list, such as revenue for one month or one proposal's result,
   * share a family: the panel shows one row per family and a picker of its options, newest first.
   */
  readonly family?: { readonly key: string; readonly label: string; readonly option: string };
}

export interface ProjectDataAdapter {
  projects(): Promise<readonly ProjectSummary[]>;
  project(slug: string): Promise<Project | null>;
  navChart(slug: string): Promise<NavChart>;
  proposals(slug: string): Promise<readonly Proposal[]>;
  icoAllocation(wallet: string, slug: string): Promise<IcoAllocation | null>;
  /** Every figure available for the project right now. A source that fails is left out, never guessed. */
  figures(slug: string, mint: string, today: string): Promise<readonly Figure[]>;
}
