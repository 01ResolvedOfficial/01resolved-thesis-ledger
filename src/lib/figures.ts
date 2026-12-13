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

const STEP: Record<Interval, number> = { month: 1, quarter: 3, year: 12 };

/** "2026-12-12" -> "Dec 12". */
export function dayLabel(day: string): string {
  const [, m, d] = day.split('-').map(Number);
  return `${MONTHS[(m ?? 1) - 1] ?? ''} ${d}`;
}

const GROUPS = ['Market', 'Treasury', 'Financials', 'Operations', 'Supply', 'Holders', 'Governance', 'ICO'];

/** Groups in reading order, keeping each group's own order. Unknown groups go last. */
export function byGroup<T extends { readonly group: string }>(figures: readonly T[]): T[] {
  const rank = (g: string) => (GROUPS.includes(g) ? GROUPS.indexOf(g) : GROUPS.length);
  return [...figures].sort((a, b) => rank(a.group) - rank(b.group));
}

/** First day after the period that starts on `start`. */
export function periodEnd(start: string, interval: Interval): string {
  const [y, m] = start.split('-').map(Number);
  const months = (y ?? 0) * 12 + ((m ?? 1) - 1) + STEP[interval];
  return `${Math.floor(months / 12)}-${String((months % 12) + 1).padStart(2, '0')}-01`;
}

/** The latest period that ended on or before `today`: the current, partial one is skipped. */
export function lastComplete<T extends { readonly period: string }>(
  rows: readonly T[],
  interval: Interval,
  today: string
): T | null {
  const done = rows.filter((r) => periodEnd(r.period.slice(0, 10), interval) <= today);
  return done.reduce<T | null>((best, r) => (best === null || r.period > best.period ? r : best), null);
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
