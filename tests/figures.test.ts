import { describe, expect, it } from 'vitest';
import type { Figure } from '@/adapters/project-data';
import {
  byGroup,
  callFigures,
  freezeFigures,
  monthly,
  periodEnd,
  periodId,
  periodLabel,
  premiumHistoryFigures,
  priceHistoryFigures,
} from '@/lib/figures';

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

describe('callFigures', () => {
  it('gives the target, the date and the move from the price at posting', () => {
    const fs = callFigures({ targetUsd: '0.3', checkDate: '2027-02-28' }, 0.24);
    expect(fs.map((f) => [f.id, f.group, f.format])).toEqual([
      ['target_price', 'Call', 'usd_price'],
      ['target_date', 'Call', 'date'],
      ['move_to_target', 'Call', 'signed_pct'],
    ]);
    expect(fs[0]?.value).toBe(0.3);
    expect(fs[1]?.value).toBe('2027-02-28');
    expect(fs[2]?.value).toBeCloseTo(25);
  });

  it('leaves out what it cannot know yet', () => {
    expect(callFigures({ targetUsd: null, checkDate: '2027-02-28' }, 0.24).map((f) => f.id)).toEqual(['target_date']);
    expect(callFigures({ targetUsd: '0.3', checkDate: null }, null).map((f) => f.id)).toEqual(['target_price']);
  });

  it('sorts first, ahead of 01Resolved data', () => {
    const market = { id: 'price', label: 'Price', group: 'Market', format: 'usd_price', value: 1 } as const;
    expect(byGroup([market, ...callFigures({ targetUsd: '2', checkDate: null }, null)])[0]?.id).toBe('target_price');
  });
});

describe('history figures', () => {
  const prices = [
    { day: '2026-01-01', usd: 4 },
    { day: '2026-01-02', usd: 10 },
    { day: '2026-01-03', usd: 1 },
    { day: '2026-01-04', usd: 3 },
    { day: '2026-01-05', usd: 2.5 },
  ];
  const byId = (fs: readonly Figure[]) => new Map(fs.map((f) => [f.id, f.value]));

  it('finds the high, the low, the distance from each and the last lower day', () => {
    const f = byId(priceHistoryFigures(prices, 2));
    expect(f.get('ath')).toBe(10);
    expect(f.get('ath_date')).toBe('2026-01-02');
    expect(f.get('from_ath')).toBeCloseTo(-80, 6);
    expect(f.get('atl_date')).toBe('2026-01-03');
    expect(f.get('from_atl')).toBeCloseTo(100, 6);
    expect(f.get('lowest_since')).toBe('2026-01-03');
    expect(f.has('price_change_30d')).toBe(false);
  });

  it('leaves out lowest-since when the price is below every close', () => {
    expect(byId(priceHistoryFigures(prices, 0.5)).has('lowest_since')).toBe(false);
  });

  it('averages the premium once per day and finds its range', () => {
    const point = (at: string, premiumPct: number) => ({ at, premiumPct, navAsUsd: 1, treasuryUsd: 1, adjSupply: 1 });
    const f = byId(
      premiumHistoryFigures(
        [
          point('2026-01-01T00:00:00Z', 500),
          point('2026-01-01T12:00:00Z', 100),
          point('2026-01-02T00:00:00Z', 300),
          point('2026-06-01T00:00:00Z', -20),
        ],
        '2026-06-02'
      )
    );
    expect(f.get('prem_disc_avg')).toBeCloseTo(380 / 3, 6);
    expect(f.get('prem_disc_avg_90d')).toBeCloseTo(-20, 6);
    expect(f.get('prem_disc_high')).toBe(300);
    expect(f.get('prem_disc_high_date')).toBe('2026-01-02');
    expect(f.get('prem_disc_low_date')).toBe('2026-06-01');
  });
});
