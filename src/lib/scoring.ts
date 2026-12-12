import type {
  AuthorStats,
  PositionSnapshot,
  Thesis,
  ThesisResult,
  WalletAddress,
} from "@/types/thesis";

/**
 * Pure scoring math. No I/O, no clock access — every function takes all of
 * its inputs, so replaying history always produces identical results.
 */

const DAY_MS = 86_400_000;

/** True when `timeUtc` falls exactly on a 00:00 UTC day boundary. */
export function isUtcMidnight(timeUtc: number): boolean {
  return timeUtc % DAY_MS === 0;
}

/**
 * Evaluate one thesis against its 00:00 UTC scoring price.
 *
 * - `open` when the scoring instant is still in the future, or the price at
 *   that instant is not yet known.
 * - `hit` when the direction condition holds at the scoring price.
 * - `missed` otherwise. A thesis never flips back once resolved: the caller
 *   passes the price for exactly the thesis's check instant.
 */
export function evaluateThesis(
  thesis: Pick<Thesis, "direction" | "targetPriceUsd" | "checkDateUtc">,
  scoringPriceUsd: number | null,
  nowUtc: number,
): ThesisResult {
  if (nowUtc < thesis.checkDateUtc) return "open";
  if (scoringPriceUsd === null) return "open";
  if (!isUtcMidnight(thesis.checkDateUtc)) {
    throw new Error("check date must be a 00:00 UTC instant");
  }
  const hit =
    thesis.direction === "at-or-above"
      ? scoringPriceUsd >= thesis.targetPriceUsd
      : scoringPriceUsd <= thesis.targetPriceUsd;
  return hit ? "hit" : "missed";
}

/**
 * Realized PnL of one position at `currentPriceUsd`, weighted by cost
 * coverage: the unknown-cost share of the quantity contributes nothing.
 * Returns null when the position has no cost basis at all.
 */
export function positionPnlUsd(
  position: Pick<PositionSnapshot, "quantity" | "costBasisUsd" | "costKnownPct">,
  currentPriceUsd: number,
): number | null {
  if (position.costBasisUsd === null || position.costKnownPct === 0) return null;
  // shortcut: cost is assumed uniform across the quantity, upgrade to lot-level cost when the ledger tracks individual fills
  const costShare = position.costBasisUsd * position.costKnownPct;
  const currentValue = position.quantity * position.costKnownPct * currentPriceUsd;
  return currentValue - costShare;
}

/**
 * Rolling-window replay of an author's resolved theses.
 *
 * `windowDays` counts back from `nowUtc`; only theses whose check instant
 * falls inside the window are counted. Positions enter PnL through
 * `positionPnlUsd` — pass `pnlByThesisId` resolved with whatever price the
 * replay is run at, never a stored figure.
 */
export function replayAuthorWindow(input: {
  author: WalletAddress;
  windowDays: number;
  nowUtc: number;
  theses: readonly {
    thesis: Pick<Thesis, "checkDateUtc" | "positions">;
    result: Exclude<ThesisResult, "open">;
    pnlUsd: number | null;
  }[];
}): AuthorStats {
  const windowStart = input.nowUtc - input.windowDays * DAY_MS;
  const inside = input.theses.filter(
    ({ thesis }) => thesis.checkDateUtc >= windowStart && thesis.checkDateUtc <= input.nowUtc,
  );
  const hits = inside.filter(({ result }) => result === "hit").length;

  let pnlSum = 0;
  let pnlCount = 0;
  let knownQuantityWeight = 0;
  let totalQuantityWeight = 0;
  for (const { thesis, pnlUsd } of inside) {
    if (pnlUsd !== null) {
      pnlSum += pnlUsd;
      pnlCount += 1;
    }
    for (const position of thesis.positions) {
      totalQuantityWeight += position.quantity;
      knownQuantityWeight += position.quantity * position.costKnownPct;
    }
  }

  return {
    author: input.author,
    windowDays: input.windowDays,
    resolved: inside.length,
    hits,
    hitRate: inside.length === 0 ? 0 : hits / inside.length,
    // PnL is 0 when no position in the window has known cost — the UI must
    // read costKnownPct before showing the figure as meaningful.
    pnlUsd: pnlCount === 0 ? 0 : pnlSum,
    costKnownPct: totalQuantityWeight === 0 ? 0 : knownQuantityWeight / totalQuantityWeight,
  };
}
