import { describe, expect, it } from "vitest";
import {
  evaluateThesis,
  isUtcMidnight,
  positionPnlUsd,
  replayAuthorWindow,
} from "@/lib/scoring";
import type { WalletAddress } from "@/types/thesis";

const DAY_MS = 86_400_000;
// 2026-01-10T00:00:00Z — an exact 00:00 UTC instant.
const CHECK = Date.UTC(2026, 0, 10);

const base = {
  direction: "at-or-above" as const,
  targetPriceUsd: 100,
  checkDateUtc: CHECK,
};

describe("isUtcMidnight", () => {
  it("accepts exact 00:00 UTC instants", () => {
    expect(isUtcMidnight(CHECK)).toBe(true);
    expect(isUtcMidnight(0)).toBe(true);
  });
  it("rejects any other time of day", () => {
    expect(isUtcMidnight(CHECK + 1)).toBe(false);
    expect(isUtcMidnight(CHECK + 12 * 3_600_000)).toBe(false);
  });
});

describe("evaluateThesis", () => {
  it("is open before the check instant", () => {
    expect(evaluateThesis(base, 150, CHECK - 1)).toBe("open");
  });

  it("is open when the scoring price is unknown, even after the check instant", () => {
    expect(evaluateThesis(base, null, CHECK + DAY_MS)).toBe("open");
  });

  it("hits at-or-above when price reaches the target exactly", () => {
    expect(evaluateThesis(base, 100, CHECK + 1)).toBe("hit");
    expect(evaluateThesis(base, 150, CHECK + 1)).toBe("hit");
  });

  it("misses at-or-above when price is below target", () => {
    expect(evaluateThesis(base, 99.99, CHECK + 1)).toBe("missed");
  });

  it("hits at-or-below when price is at or under target", () => {
    const below = { ...base, direction: "at-or-below" as const };
    expect(evaluateThesis(below, 100, CHECK + 1)).toBe("hit");
    expect(evaluateThesis(below, 80, CHECK + 1)).toBe("hit");
    expect(evaluateThesis(below, 100.01, CHECK + 1)).toBe("missed");
  });

  it("rejects a check instant that is not 00:00 UTC", () => {
    const skewed = { ...base, checkDateUtc: CHECK + 60_000 };
    expect(() => evaluateThesis(skewed, 100, CHECK + DAY_MS)).toThrow();
  });

  it("replays deterministically: same inputs, same result", () => {
    const first = evaluateThesis(base, 120, CHECK + DAY_MS);
    const second = evaluateThesis(base, 120, CHECK + DAY_MS);
    expect(first).toBe(second);
  });
});

describe("positionPnlUsd", () => {
  const position = { quantity: 10, costBasisUsd: 1_000, costKnownPct: 0.5 };

  it("weights pnl by cost coverage", () => {
    // 5 known tokens bought for $500 total, now $120 each → +$100.
    expect(positionPnlUsd(position, 120)).toBeCloseTo(100);
  });

  it("returns null without any cost basis", () => {
    expect(positionPnlUsd({ quantity: 10, costBasisUsd: null, costKnownPct: 0 }, 120)).toBeNull();
    expect(positionPnlUsd({ quantity: 10, costBasisUsd: 1_000, costKnownPct: 0 }, 120)).toBeNull();
  });

  it("goes negative when price falls below cost", () => {
    expect(positionPnlUsd(position, 50)).toBeCloseTo(-250);
  });
});

describe("replayAuthorWindow", () => {
  const author = "11111111111111111111111111111111" as WalletAddress;
  const now = Date.UTC(2026, 1, 1);
  const mk = (checkDateUtc: number, result: "hit" | "missed", pnlUsd: number | null) => ({
    thesis: {
      checkDateUtc,
      positions: [{ assetId: "solana", quantity: 10, costBasisUsd: 1_000, costKnownPct: 0.5, marketValueUsd: 1_200 }],
    },
    result,
    pnlUsd,
  });

  it("counts only theses inside the rolling window", () => {
    const stats = replayAuthorWindow({
      author,
      windowDays: 7,
      nowUtc: now,
      theses: [
        mk(now - 2 * DAY_MS, "hit", 50),
        mk(now - 5 * DAY_MS, "missed", -20),
        mk(now - 30 * DAY_MS, "hit", 999), // outside the window
      ],
    });
    expect(stats.resolved).toBe(2);
    expect(stats.hits).toBe(1);
    expect(stats.hitRate).toBeCloseTo(0.5);
    expect(stats.pnlUsd).toBeCloseTo(30);
  });

  it("reports zero hit rate for an empty window", () => {
    const stats = replayAuthorWindow({ author, windowDays: 30, nowUtc: now, theses: [] });
    expect(stats.resolved).toBe(0);
    expect(stats.hitRate).toBe(0);
    expect(stats.costKnownPct).toBe(0);
  });

  it("aggregates cost coverage across positions", () => {
    const stats = replayAuthorWindow({
      author,
      windowDays: 30,
      nowUtc: now,
      theses: [mk(now - DAY_MS, "hit", 10)],
    });
    expect(stats.costKnownPct).toBeCloseTo(0.5);
  });
});
