import { describe, expect, it } from 'vitest';
import { pct, signedUsd, usdCompact } from '@/features/theses/format';
import { accuracyTone, toneOf } from '@/features/theses/ui';

describe('amounts that round to zero', () => {
  it('show $0 with no sign as totals', () => {
    expect(usdCompact(-0.0004)).toBe('$0');
  });

  it('keep their sign as gains and losses', () => {
    expect(signedUsd(-0.0012)).toBe('−$0.0012');
    expect(signedUsd(0.0004)).toBe('+$0.0004');
    expect(signedUsd(-0.00001)).toBe('$0');
    expect(signedUsd(0)).toBe('$0');
  });

  it('keep their sign once they show', () => {
    expect(signedUsd(-0.08)).toBe('−$0.08');
    expect(signedUsd(0.08)).toBe('+$0.08');
  });

  it('are red when a loss and green when a gain', () => {
    expect(toneOf(-0.0004)).toBe('negative');
    expect(toneOf(0.0004)).toBe('positive');
    expect(toneOf(0)).toBe('neutral');
    expect(toneOf(-0.00001)).toBe('neutral');
    expect(toneOf(-0.08)).toBe('negative');
    expect(toneOf(0.08)).toBe('positive');
  });

  it('show 0.0% with no sign', () => {
    expect(pct(-0.0001, true)).toBe('0.0%');
    expect(pct(-0.0001)).toBe('0.0%');
    expect(pct(-0.069, true)).toBe('−6.9%');
    expect(pct(0.1, true)).toBe('+10.0%');
  });
});

describe('accuracyTone', () => {
  it('is green when most checked calls hit, red when most missed, neutral at half', () => {
    expect(accuracyTone(3, 5)).toBe('positive');
    expect(accuracyTone(1, 4)).toBe('negative');
    expect(accuracyTone(2, 4)).toBe('neutral');
  });
});
