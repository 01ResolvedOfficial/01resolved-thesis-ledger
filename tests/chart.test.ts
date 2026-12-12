import { describe, expect, it } from 'vitest';
import { moveWindow, projection, snapDay, snapLevel, toRows, yTicks } from '@/features/theses/CallChart';

describe('yTicks', () => {
  it('steps evenly from zero to a round top', () => {
    expect(yTicks(0.7)).toEqual([0, 0.2, 0.4, 0.6, 0.8]);
    expect(yTicks(3.1)).toEqual([0, 1, 2, 3, 4]);
  });
});

describe('toRows', () => {
  it('holds the latest NAV/AS on each price and splits premium from discount', () => {
    const rows = toRows([
      { t: 1, price: 2 },
      { t: 2, nav: 1.5 },
      { t: 3, price: 1 },
      { t: 4, price: 1.2 },
    ]);
    expect(rows.map((r) => r.nav)).toEqual([1.5, 1.5, 1.5]);
    expect(rows[0]?.premiumBand).toEqual([1.5, 2]);
    expect(rows[1]?.discountBand).toEqual([1, 1.5]);
    // The premium line runs into the crossing point so it joins the discount line.
    expect(rows[1]?.premium).toBe(1);
    expect(rows[2]?.premium).toBeUndefined();
  });

  it('leaves price alone when there is no NAV/AS', () => {
    expect(toRows([{ t: 1, price: 2 }])).toEqual([{ t: 1, price: 2, nav: undefined }]);
  });
});

describe('moveWindow', () => {
  const win = { from: 40, to: 60 };

  it('pans both edges and stops at the ends', () => {
    expect(moveWindow(win, 10, 'pan', 0, 100, 5)).toEqual({ from: 50, to: 70 });
    expect(moveWindow(win, 90, 'pan', 0, 100, 5)).toEqual({ from: 80, to: 100 });
    expect(moveWindow(win, -90, 'pan', 0, 100, 5)).toEqual({ from: 0, to: 20 });
  });

  it('moves one edge and keeps the minimum span', () => {
    expect(moveWindow(win, -15, 'from', 0, 100, 5)).toEqual({ from: 25, to: 60 });
    expect(moveWindow(win, 30, 'from', 0, 100, 5)).toEqual({ from: 55, to: 60 });
    expect(moveWindow(win, 90, 'to', 0, 100, 5)).toEqual({ from: 40, to: 100 });
    expect(moveWindow(win, -30, 'to', 0, 100, 5)).toEqual({ from: 40, to: 45 });
  });
});

describe('picking on the chart', () => {
  it('rounds a picked price to four decimals, never below zero', () => {
    expect(snapLevel(0.312345)).toBe(0.3123);
    expect(snapLevel(12.98765)).toBe(12.9877);
    expect(snapLevel(-0.01)).toBe(0);
  });

  it('picks a check day from tomorrow to the last day shown', () => {
    const today = Date.UTC(2026, 11, 12, 15);
    const last = Date.UTC(2027, 2, 14);
    expect(snapDay(Date.UTC(2027, 0, 11, 18), today, last)).toBe('2027-01-11');
    expect(snapDay(today - 5 * 86_400_000, today, last)).toBe('2026-12-13');
    expect(snapDay(Date.UTC(2028, 0, 1), today, last)).toBe('2027-03-14');
  });
});

describe('projection', () => {
  const up = [
    { x: 0, y: 1 },
    { x: 10, y: 2 },
  ] as const;

  it('holds NAV/AS flat to the check date and bands it against the call line', () => {
    expect(projection(0, 0.5, up)).toEqual([
      { t: 0, projNav: 0.5, projPremiumBand: [0.5, 1] },
      { t: 10, projNav: 0.5, projPremiumBand: [0.5, 2] },
    ]);
  });

  it('starts at the end of the data and splits where the line crosses NAV/AS', () => {
    expect(projection(4, 1.5, up)).toEqual([
      { t: 4, projNav: 1.5, projDiscountBand: [1.4, 1.5] },
      { t: 5, projNav: 1.5, projPremiumBand: [1.5, 1.5], projDiscountBand: [1.5, 1.5] },
      { t: 10, projNav: 1.5, projPremiumBand: [1.5, 2] },
    ]);
  });

  it('draws nothing once the check date has passed', () => {
    expect(projection(12, 1, up)).toEqual([]);
  });
});
