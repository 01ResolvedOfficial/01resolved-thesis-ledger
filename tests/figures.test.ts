import { describe, expect, it } from 'vitest';
import type { Figure } from '@/adapters/project-data';
import { byGroup, dayLabel, freezeFigures, lastComplete, periodEnd, periodLabel } from '@/lib/figures';

describe('period labels', () => {
  it('names months, quarters and years from their start date', () => {
    expect(periodLabel('2026-07-01', 'quarter')).toBe('Q3 2026');
    expect(periodLabel('2026-11-01', 'month')).toBe('Nov 2026');
    expect(periodLabel('2026-01-01', 'year')).toBe('2026');
  });
  it('finds the first day after a period, across years', () => {
    expect(periodEnd('2026-10-01', 'quarter')).toBe('2027-01-01');
    expect(periodEnd('2026-12-01', 'month')).toBe('2027-01-01');
    expect(periodEnd('2026-02-01', 'month')).toBe('2026-03-01');
  });
});

describe('dayLabel and byGroup', () => {
  it('shortens a day', () => expect(dayLabel('2026-12-02')).toBe('Dec 2'));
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

describe('lastComplete', () => {
  const rows = [{ period: '2026-07-01' }, { period: '2026-10-01' }, { period: '2026-04-01' }];
  it('skips the current, partial period', () => {
    expect(lastComplete(rows, 'quarter', '2026-12-13')).toEqual({ period: '2026-07-01' });
  });
  it('counts a period as complete on the day after it ends', () => {
    expect(lastComplete(rows, 'quarter', '2027-01-01')).toEqual({ period: '2026-10-01' });
  });
  it('returns null when nothing has finished', () => {
    expect(lastComplete([{ period: '2026-12-01' }], 'month', '2026-12-13')).toBeNull();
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
