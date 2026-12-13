// Figures: 01Resolved metrics a thesis can cite as {{id}}. The server freezes the
// cited ones at publish time, so a thesis always shows what was true when it was signed.
// Pure: period labels, period selection and freezing only.

import type { Figure } from '@/adapters/project-data';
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
