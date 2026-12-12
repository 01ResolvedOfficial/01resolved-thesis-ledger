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
