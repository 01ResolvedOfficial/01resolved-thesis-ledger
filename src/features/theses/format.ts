// Display formatting. Numbers come in raw and leave as strings; nothing here rounds stored values.

import type { Figure, FigureFormat } from '@/adapters/project-data';

const fixed = (n: number, digits: number) =>
  n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });

/** Prices: four significant digits below $1 ($0.2657), cents above. */
export function usd(n: number): string {
  const abs = Math.abs(n);
  const body = abs > 0 && abs < 1 ? `$${abs.toPrecision(4)}` : `$${fixed(abs, 2)}`;
  return n < 0 ? `−${body}` : body;
}

/** Under half a cent shows as $0, so it carries no sign: never "-$0". */
const roundsToZeroUsd = (n: number): boolean => Math.abs(n) < 0.005;

/** Totals: $1.24M, $13.5K, $512. */
export function usdCompact(n: number): string {
  const body = `$${Math.abs(n).toLocaleString('en-US', { notation: 'compact', maximumFractionDigits: 2 })}`;
  return n < 0 && !roundsToZeroUsd(n) ? `−${body}` : body;
}

/** Below this a gain or loss shows as $0, with no sign and no colour. */
export const PNL_DUST = 0.00005;

/** Gains and losses under half a cent show four decimals, "−$0.0012", so they keep their sign. */
export function signedUsd(n: number): string {
  if (Math.abs(n) < PNL_DUST) return '$0';
  if (roundsToZeroUsd(n)) return `${n > 0 ? '+' : '−'}$${Math.abs(n).toFixed(4)}`;
  return `${n > 0 ? '+' : ''}${usdCompact(n)}`;
}

export const amount = (n: number): string =>
  n.toLocaleString('en-US', { notation: 'compact', maximumFractionDigits: n >= 1000 ? 1 : 2 });

/** 0.129 -> "+12.9%" when signed, "12.9%" otherwise. */
export function pct(fraction: number, signed = false, digits = 1): string {
  const shown = fixed(Math.abs(fraction * 100), digits);
  const body = `${shown}%`;
  // A value that rounds to 0.0% shows no sign.
  if (Number(shown) === 0) return body;
  if (!signed) return fraction < 0 ? `−${body}` : body;
  return fraction > 0 ? `+${body}` : `−${body}`;
}

/** Whole percent for coverage: 0.4 -> "40%". */
export const share = (fraction: number): string => `${Math.round(fraction * 100)}%`;

const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});

/** A UTC day (YYYY-MM-DD) or ISO instant, as "Dec 15, 2026". */
export const date = (value: string): string =>
  dateFormat.format(new Date(value.length === 10 ? `${value}T00:00:00Z` : value));

const stampFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'UTC',
});

/** An ISO instant as "Dec 13, 2026, 08:46 UTC". */
export const stamp = (iso: string): string => `${stampFormat.format(new Date(iso))} UTC`;

/** A target exactly as signed: "0.3" -> "$0.3". */
export const target = (canonical: string): string => `$${canonical}`;

export const conditionText = (c: 'at_or_above' | 'at_or_below'): string =>
  c === 'at_or_above' ? 'at or above' : 'at or below';

export const shortKey = (key: string): string => `${key.slice(0, 4)}…${key.slice(-4)}`;

const FIGURE_FORMAT: Record<Exclude<FigureFormat, 'text' | 'date'>, (n: number) => string> = {
  usd: usdCompact,
  usd_price: usd,
  signed_usd: signedUsd,
  pct: (n) => pct(n / 100),
  signed_pct: (n) => pct(n / 100, true),
  count: (n) => n.toLocaleString('en-US', { maximumFractionDigits: 0 }),
  tokens: amount,
  months: (n) => `${Math.round(n)} mo`,
  ratio: (n) => `${fixed(n, 1)}×`,
};

/** A 01Resolved figure as shown in a thesis. Percent figures arrive as 0-100. */
export function figure(f: Pick<Figure, 'format' | 'value'>): string {
  if (typeof f.value === 'string') return f.format === 'date' ? date(f.value) : f.value;
  return f.format === 'text' || f.format === 'date' ? String(f.value) : FIGURE_FORMAT[f.format](f.value);
}
