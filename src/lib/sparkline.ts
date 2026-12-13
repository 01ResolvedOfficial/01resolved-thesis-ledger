// A small price chart as SVG geometry: the price line, the area under it and the call drawn from the
// price at posting to the target. History before posting fills the left two-thirds and the call the
// right third, whatever their lengths, so a short call is never a sliver. Pure: the caller passes the
// points, the time range and the box size.

export interface SparkPoint {
  readonly t: number;
  readonly usd: number;
}

export interface Sparkline {
  readonly line: string;
  readonly area: string;
  readonly targetY: number;
  /** Where the call starts and ends on the x axis. */
  readonly startX: number;
  readonly endX: number;
  /** The price at posting, as a dot. */
  readonly postedX: number;
  readonly postedY: number;
  /** The latest price, as a dot. */
  readonly lastX: number;
  readonly lastY: number;
}

const r = (n: number) => Math.round(n * 10) / 10;

/** The share of the width the history before posting takes; the call takes the rest. */
export const HISTORY_SHARE = 2 / 3;

/** Null with fewer than two points in range: there is no line to draw. */
export function sparkline(
  points: readonly SparkPoint[],
  range: { readonly from: number; readonly to: number; readonly startMs: number; readonly endMs: number },
  prices: { readonly target: number; readonly posted: number },
  box: { readonly width: number; readonly height: number }
): Sparkline | null {
  const shown = points.filter((p) => p.t >= range.from && p.t <= range.to);
  if (shown.length < 2) return null;
  const values = [...shown.map((p) => p.usd), prices.target, prices.posted];
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  // A tenth of the span as headroom, so neither the line nor the target touches an edge.
  const pad = (hi - lo || hi || 1) * 0.1;
  const split = box.width * HISTORY_SHARE;
  const x = (t: number) =>
    r(
      t <= range.startMs
        ? ((t - range.from) / (range.startMs - range.from || 1)) * split
        : split + ((t - range.startMs) / (range.to - range.startMs || 1)) * (box.width - split)
    );
  const y = (usd: number) => r(box.height - ((usd - (lo - pad)) / (hi - lo + 2 * pad)) * box.height);

  const line = shown.map((p, i) => `${i ? 'L' : 'M'}${x(p.t)} ${y(p.usd)}`).join(' ');
  const first = shown[0] as SparkPoint;
  const last = shown[shown.length - 1] as SparkPoint;
  return {
    line,
    area: `${line} L${x(last.t)} ${box.height} L${x(first.t)} ${box.height} Z`,
    targetY: y(prices.target),
    startX: x(range.startMs),
    endX: x(range.endMs),
    postedX: x(range.startMs),
    postedY: y(prices.posted),
    lastX: x(last.t),
    lastY: y(last.usd),
  };
}
