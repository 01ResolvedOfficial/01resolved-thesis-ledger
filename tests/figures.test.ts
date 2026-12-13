import { describe, expect, it } from 'vitest';
import type { Figure } from '@/adapters/project-data';
import { byGroup, freezeFigures, monthly, periodEnd, periodId, periodLabel } from '@/lib/figures';

describe('period labels', () => {
  it('names months, quarters and years from their start date', () => {
    expect(periodLabel('2026-07-01', 'quarter')).toBe('Q3 2026');
    expect(periodLabel('2026-11-01', 'month')).toBe('Nov 2026');
    expect(periodLabel('2026-01-01', 'year')).toBe('2026');
  });
  it('turns a period into an id part', () => {
    expect(periodId('2026-07-01', 'quarter')).toBe('2026_q3');
    expect(periodId('2026-11-01', 'month')).toBe('2026_11');
  });
  it('finds the first day after a period, across years', () => {
    expect(periodEnd('2026-10-01', 'quarter')).toBe('2027-01-01');
    expect(periodEnd('2026-12-01', 'month')).toBe('2027-01-01');
    expect(periodEnd('2026-02-01', 'month')).toBe('2026-03-01');
  });
});

describe('byGroup', () => {
  it('orders groups for reading and keeps order within a group', () => {
    const rows = [
      { id: 'a', group: 'ICO' },
      { id: 'b', group: 'Market' },
      { id: 'c', group: 'Other' },
      { id: 'd', group: 'Market' },
    ];
    expect(byGroup(rows).map((r) => r.id)).toEqual(['b', 'd', 'a', 'c']);
  });
});

describe('monthly', () => {
  const days = (month: string, n: number, value: (d: number) => number) =>
    Array.from({ length: n }, (_, i) => ({ date: `${month}-${String(i + 1).padStart(2, '0')}`, value: value(i + 1) }));
  const obs = [...days('2026-10', 31, () => 1), ...days('2026-11', 30, (d) => d), ...days('2026-12', 12, () => 5)];
  it('sums flows over complete months and skips the current one', () => {
    expect(monthly(obs, 'flow', '2026-12-13')).toEqual([
      { month: '2026-10', value: 31 },
      { month: '2026-11', value: 465 },
    ]);
  });
  it('keeps the last value of a stock', () => {
    expect(monthly(obs, 'stock', '2026-12-13')).toEqual([
      { month: '2026-10', value: 1 },
      { month: '2026-11', value: 30 },
    ]);
  });
  it('averages daily uniques instead of summing them', () => {
    expect(monthly(obs, 'interval_unique', '2026-12-13')[1]).toEqual({ month: '2026-11', value: 15.5 });
  });
  it('drops a flow month with a missing day', () => {
    expect(
      monthly(
        days('2026-11', 29, () => 1),
        'flow',
        '2026-12-13'
      )
    ).toEqual([]);
  });
});

describe('freezeFigures', () => {
  const nav: Figure = { id: 'nav_as', label: 'NAV/AS', group: 'Treasury', format: 'usd_price', value: 0.17 };
  it('keeps only the cited figures, in citation order', () => {
    const fdv: Figure = { id: 'fdv', label: 'FDV', group: 'Market', format: 'usd', value: 6e6 };
    expect(freezeFigures('{{fdv}} then {{nav_as}} and {{fdv}}', [nav, fdv])).toEqual({ values: [fdv, nav] });
  });
  it('lists cited ids that are not available', () => {
    expect(freezeFigures('{{nav_as}} {{revenue_last_quarter}}', [nav])).toEqual({ missing: ['revenue_last_quarter'] });
  });
});
