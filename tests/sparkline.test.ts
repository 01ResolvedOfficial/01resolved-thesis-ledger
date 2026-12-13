import { describe, expect, it } from 'vitest';
import { sparkline } from '@/lib/sparkline';

const box = { width: 100, height: 50 };
const range = { from: 0, to: 10, startMs: 5, endMs: 10 };

describe('sparkline', () => {
  it('needs two points in range', () => {
    expect(sparkline([{ t: 1, usd: 1 }], range, { target: 2, posted: 1 }, box)).toBeNull();
    expect(
      sparkline(
        [
          { t: 20, usd: 1 },
          { t: 30, usd: 2 },
        ],
        range,
        { target: 2, posted: 1 },
        box
      )
    ).toBeNull();
  });

  it('maps time across the width and keeps the target inside the box', () => {
    const s = sparkline(
      [
        { t: 0, usd: 1 },
        { t: 5, usd: 1 },
      ],
      range,
      { target: 2, posted: 1 },
      box
    );
    expect(s?.line).toMatch(/^M0 /);
    expect(s?.startX).toBe(50);
    expect(s?.endX).toBe(100);
    // Higher prices sit higher, so the target is above the posted price, and both have headroom.
    expect(s && s.targetY < s.postedY).toBe(true);
    expect(s && s.targetY > 0 && s.postedY < box.height).toBe(true);
  });
});
