// UTC calendar days as YYYY-MM-DD strings. Pure, no clock access.

export const DAY_MS = 86_400_000;

export const dayOf = (ms: number): string => new Date(ms).toISOString().slice(0, 10);

export function dayStartMs(day: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new Error(`not a UTC day: ${day}`);
  const ms = Date.parse(`${day}T00:00:00Z`);
  if (Number.isNaN(ms) || dayOf(ms) !== day) throw new Error(`not a UTC day: ${day}`);
  return ms;
}

export const addDays = (day: string, n: number): string => dayOf(dayStartMs(day) + n * DAY_MS);

export const daysBetween = (from: string, to: string): number => (dayStartMs(to) - dayStartMs(from)) / DAY_MS;

/** Time left until `endMs` as "1D 11H 56M", as 01resolved.com's snapshots show it; "Ended" once past. */
export function countdown(endMs: number, nowMs: number): string {
  const minutes = Math.floor((endMs - nowMs) / 60_000);
  if (minutes <= 0) return 'Ended';
  const d = Math.floor(minutes / 1440);
  const h = Math.floor((minutes % 1440) / 60);
  return [d ? `${d}D` : '', h ? `${h}H` : '', `${minutes % 60}M`].filter(Boolean).join(' ');
}
