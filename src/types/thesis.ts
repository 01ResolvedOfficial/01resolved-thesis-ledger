/**
 * Core domain types for the 01Resolved Thesis Ledger.
 *
 * A thesis is an immutable, wallet-signed price call: the author commits a
 * direction, a target price and a check date (always 00:00 UTC), signs the
 * canonical message with their Solana ed25519 key, and the ledger never edits
 * it afterwards. Scoring is deterministic — anyone can replay history and
 * arrive at the same Hit / Missed / Open result.
 */

export type ThesisDirection = "at-or-above" | "at-or-below";

export type ThesisResult = "open" | "hit" | "missed";

/** Base58-encoded Solana ed25519 public key. */
export type WalletAddress = string & { readonly __brand: "WalletAddress" };

/** Base58-encoded ed25519 signature over the canonical thesis message. */
export type Signature = string & { readonly __brand: "Signature" };

/**
 * One token position the author held when posting the thesis.
 * `costKnownPct` is the share of the position quantity whose cost basis is
 * known (0..1). PnL figures are only as trustworthy as this coverage — the
 * UI must disclose it next to any PnL number.
 */
export interface PositionSnapshot {
  readonly assetId: string;
  readonly quantity: number;
  readonly costBasisUsd: number | null;
  readonly costKnownPct: number;
  readonly marketValueUsd: number;
}

/** Immutable signed price call, exactly as posted. Never mutated in place. */
export interface Thesis {
  readonly id: string;
  readonly author: WalletAddress;
  readonly assetId: string;
  readonly direction: ThesisDirection;
  readonly targetPriceUsd: number;
  /** Unix ms of posting. */
  readonly postedAt: number;
  /** Unix ms of the 00:00 UTC instant the call is scored against. */
  readonly checkDateUtc: number;
  readonly signature: Signature;
  /** Exact canonical message bytes that were signed (UTF-8). */
  readonly canonicalMessage: string;
  /** Author positions at posting time — context for skin-in-the-game. */
  readonly positions: readonly PositionSnapshot[];
}

export interface ThesisScore {
  readonly thesisId: string;
  readonly result: ThesisResult;
  /** Price at the 00:00 UTC scoring instant, once known. */
  readonly scoringPriceUsd: number | null;
}

/** Rolling-window replay stats for one author across resolved theses. */
export interface AuthorStats {
  readonly author: WalletAddress;
  readonly windowDays: number;
  readonly resolved: number;
  readonly hits: number;
  readonly hitRate: number;
  /** Aggregate realized + unrealized PnL in USD across the window. */
  readonly pnlUsd: number;
  /** Share of position quantity with known cost basis across the window. */
  readonly costKnownPct: number;
}

/** A single point of a historical price series. */
export interface PricePoint {
  readonly timeUtc: number;
  readonly priceUsd: number;
}
