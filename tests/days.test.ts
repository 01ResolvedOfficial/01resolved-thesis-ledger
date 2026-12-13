import { describe, expect, it } from 'vitest';
import { countdown } from '@/lib/days';

describe('countdown', () => {
  it('counts down in days, hours and minutes, and ends', () => {
    const now = Date.UTC(2026, 11, 13, 4, 0);
    expect(countdown(Date.UTC(2026, 11, 14), now)).toBe('20H 0M');
    expect(countdown(Date.UTC(2026, 11, 15, 5, 7), now)).toBe('2D 1H 7M');
    expect(countdown(now, now)).toBe('Ended');
  });
});
