// Figures: 01Resolved metrics a thesis can cite as {{id}}. The server freezes the
// cited ones at publish time, so a thesis always shows what was true when it was signed.
// Pure: period labels, period selection and freezing only.

import type { DailyPrice } from '@/adapters/market-data';
import type { Figure, ProjectHistoryPoint } from '@/adapters/project-data';
import { addDays } from '@/lib/days';
import { variableIds } from '@/lib/thesis-text';

export type Interval = 'month' | 'quarter' | 'year';

/** The figures a thesis cited, as fetched by the server when it was published. */
export interface FigureSnapshot {
  /** ISO time the server fetched them. */
  readonly at: string;
  readonly values: readonly Figure[];
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

/** "2026-07-01" -> "Q3 2026" (quarter), "Jul 2026" (month), "2026" (year). */
export function periodLabel(start: string, interval: Interval): string {
  const [y, m] = start.split('-').map(Number);
  const month = (m ?? 1) - 1;
  if (interval === 'year') return String(y);
  if (interval === 'quarter') return `Q${Math.floor(month / 3) + 1} ${y}`;
  return `${MONTHS[month] ?? ''} ${y}`;
}

/** Part of a figure id for a period: "2026-07-01" -> "2026_07" (month), "2026_q3" (quarter), "2026" (year). */
export function periodId(start: string, interval: Interval): string {
  const [y, m] = start.split('-');
  if (interval === 'year') return `${y}`;
  if (interval === 'quarter') return `${y}_q${Math.floor((Number(m) - 1) / 3) + 1}`;
  return `${y}_${m}`;
}

const STEP: Record<Interval, number> = { month: 1, quarter: 3, year: 12 };

const GROUPS = ['Call', 'Market', 'Treasury', 'Financials', 'Operations', 'Supply', 'Holders', 'Governance', 'ICO'];

/** Groups in reading order, keeping each group's own order. Unknown groups go last. */
export function byGroup<T extends { readonly group: string }>(figures: readonly T[]): T[] {
  const rank = (g: string) => (GROUPS.includes(g) ? GROUPS.indexOf(g) : GROUPS.length);
  return [...figures].sort((a, b) => rank(a.group) - rank(b.group));
}

/**
 * The call's own figures: its target, its check date and the move it needs from `priceUsd`, the price
 * at posting. Each is left out until the value it needs is known. Move is percent, 0-100 like the others.
 */
export function callFigures(
  call: { readonly targetUsd: string | null; readonly checkDate: string | null },
  priceUsd: number | null
): Figure[] {
  const target = call.targetUsd === null ? null : Number(call.targetUsd);
  return [
    ...(target === null
      ? []
      : [{ id: 'target_price', label: 'Target Price', group: 'Call', format: 'usd_price' as const, value: target }]),
    ...(call.checkDate === null
      ? []
      : [{ id: 'target_date', label: 'Target Date', group: 'Call', format: 'date' as const, value: call.checkDate }]),
    ...(target === null || !priceUsd
      ? []
      : [
          {
            id: 'move_to_target',
            label: 'Move to target',
            group: 'Call',
            format: 'signed_pct' as const,
            value: (target / priceUsd - 1) * 100,
          },
        ]),
  ];
}

/** First day after the period that starts on `start`. */
export function periodEnd(start: string, interval: Interval): string {
  const [y, m] = start.split('-').map(Number);
  const months = (y ?? 0) * 12 + ((m ?? 1) - 1) + STEP[interval];
  return `${Math.floor(months / 12)}-${String((months % 12) + 1).padStart(2, '0')}-01`;
}

/** How a Growth Feed metric adds up: flow sums, stock keeps the last value, interval_unique averages. */
export type Semantics = 'flow' | 'stock' | 'interval_unique';

const daysIn = (month: string): number => {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y ?? 0, m ?? 1, 0)).getUTCDate();
};

/**
 * Daily observations rolled up into complete calendar months, oldest first. The month `today` falls in
 * is skipped, and so is a flow month with a missing day, since its sum would be too low.
 */
export function monthly(
  observations: readonly { readonly date: string; readonly value: number }[],
  semantics: Semantics,
  today: string
): { readonly month: string; readonly value: number }[] {
  const byMonth = new Map<string, { date: string; value: number }[]>();
  for (const o of [...observations].sort((a, b) => a.date.localeCompare(b.date))) {
    const month = o.date.slice(0, 7);
    if (month >= today.slice(0, 7)) continue;
    byMonth.set(month, [...(byMonth.get(month) ?? []), o]);
  }
  return [...byMonth].flatMap(([month, days]) => {
    const values = days.map((d) => d.value);
    if (semantics === 'stock') return [{ month, value: values[values.length - 1] ?? 0 }];
    const total = values.reduce((a, v) => a + v, 0);
    if (semantics === 'interval_unique') return [{ month, value: total / values.length }];
    return days.length === daysIn(month) ? [{ month, value: total }] : [];
  });
}

/** The figures a body cites, or the ids that are not available right now. */
export function freezeFigures(
  body: string,
  available: readonly Figure[]
): { readonly values: readonly Figure[] } | { readonly missing: readonly string[] } {
  const ids = variableIds(body);
  const byId = new Map(available.map((f) => [f.id, f]));
  const missing = ids.filter((id) => !byId.has(id));
  if (missing.length) return { missing };
  return { values: ids.map((id) => byId.get(id)).filter((f): f is Figure => f !== undefined) };
}

const fig = (id: string, label: string, group: string, format: Figure['format'], value: number | string): Figure => ({
  id,
  label,
  group,
  format,
  value,
});

/** The entry with the highest (or lowest) `pick`, the earliest on a tie. */
function extreme<T>(rows: readonly T[], pick: (r: T) => number, high: boolean): T | undefined {
  return rows.reduce<T | undefined>((best, r) => {
    if (best === undefined) return r;
    return high ? (pick(r) > pick(best) ? r : best) : pick(r) < pick(best) ? r : best;
  }, undefined);
}

/**
 * Figures from the daily price history: the all-time high and low, how far the price is from each,
 * the last day it was this low, and the change over 30, 90 and 365 days. `prices` are completed
 * 00:00 UTC prices, oldest first; `priceUsd` is the price now.
 */
export function priceHistoryFigures(prices: readonly DailyPrice[], priceUsd: number | null): Figure[] {
  if (prices.length === 0 || !priceUsd) return [];
  const out: Figure[] = [];
  const ath = extreme(prices, (p) => p.usd, true);
  const atl = extreme(prices, (p) => p.usd, false);
  if (ath && ath.usd > 0) {
    out.push(fig('ath', 'All-time high', 'Market', 'usd_price', ath.usd));
    out.push(fig('ath_date', 'All-time high date', 'Market', 'date', ath.day));
    out.push(fig('from_ath', 'From all-time high', 'Market', 'signed_pct', (priceUsd / ath.usd - 1) * 100));
  }
  if (atl && atl.usd > 0) {
    out.push(fig('atl', 'All-time low', 'Market', 'usd_price', atl.usd));
    out.push(fig('atl_date', 'All-time low date', 'Market', 'date', atl.day));
    out.push(fig('from_atl', 'From all-time low', 'Market', 'signed_pct', (priceUsd / atl.usd - 1) * 100));
  }
  // The last earlier day priced at or below today: the price is the lowest it has been since then.
  const last = prices[prices.length - 1];
  const below = [...prices].reverse().find((p) => p.usd <= priceUsd);
  if (below) out.push(fig('lowest_since', 'Lowest price since', 'Market', 'date', below.day));
  if (last) {
    for (const days of [30, 90, 365]) {
      const then = prices.find((p) => p.day === addDays(last.day, -days));
      if (then && then.usd > 0) {
        out.push(
          fig(`price_change_${days}d`, `Price (${days}d)`, 'Market', 'signed_pct', (priceUsd / then.usd - 1) * 100)
        );
      }
    }
  }
  return out;
}

/**
 * Figures from the NAV/AS history: the average premium or discount to NAV over all time and the last
 * 90 days, and its highest and lowest close. Each day counts once, at its last snapshot.
 */
export function premiumHistoryFigures(history: readonly ProjectHistoryPoint[], today: string): Figure[] {
  const byDay = new Map<string, number>();
  for (const p of [...history].sort((a, b) => a.at.localeCompare(b.at))) {
    if (Number.isFinite(p.premiumPct)) byDay.set(p.at.slice(0, 10), p.premiumPct);
  }
  const days = [...byDay].map(([day, pct]) => ({ day, pct }));
  if (days.length === 0) return [];
  const avg = (rows: readonly { pct: number }[]) => rows.reduce((a, r) => a + r.pct, 0) / rows.length;
  const recent = days.filter((d) => d.day >= addDays(today, -90));
  const high = extreme(days, (d) => d.pct, true);
  const low = extreme(days, (d) => d.pct, false);
  return [
    fig('prem_disc_avg', 'Prem/Disc (all-time avg)', 'Treasury', 'signed_pct', avg(days)),
    ...(recent.length ? [fig('prem_disc_avg_90d', 'Prem/Disc (90d avg)', 'Treasury', 'signed_pct', avg(recent))] : []),
    ...(high
      ? [
          fig('prem_disc_high', 'Prem/Disc (all-time high)', 'Treasury', 'signed_pct', high.pct),
          fig('prem_disc_high_date', 'Prem/Disc high date', 'Treasury', 'date', high.day),
        ]
      : []),
    ...(low
      ? [
          fig('prem_disc_low', 'Prem/Disc (all-time low)', 'Treasury', 'signed_pct', low.pct),
          fig('prem_disc_low_date', 'Prem/Disc low date', 'Treasury', 'date', low.day),
        ]
      : []),
  ];
}
