import { describe, expect, it } from 'vitest';
import { pct, signedUsd, usdCompact } from '@/features/theses/format';
import { toneOf } from '@/features/theses/ui';

describe('amounts that round to zero', () => {
  it('show $0 with no sign', () => {
    expect(signedUsd(-0.0004)).toBe('$0');
    expect(signedUsd(0.0004)).toBe('$0');
    expect(usdCompact(-0.0004)).toBe('$0');
  });

  it('keep their sign once they show', () => {
    expect(signedUsd(-0.08)).toBe('−$0.08');
    expect(signedUsd(0.08)).toBe('+$0.08');
  });

  it('are neutral in colour', () => {
    expect(toneOf(-0.0004)).toBe('neutral');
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
