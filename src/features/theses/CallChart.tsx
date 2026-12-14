'use client';

import { ChevronRight, CircleCheck, CircleHelp, CircleX, Maximize2, Minimize2 } from 'lucide-react';
// 01Resolved's price and NAV/AS chart, with the call drawn on it: the target as a
// dashed level, and the span from posting (or today) to the check date shaded.
import { type PointerEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceArea,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { MarketMark } from '@/adapters/project-data';
import { requiredMove } from '@/lib/calls';
import { dayOf } from '@/lib/days';
import { amount, date, pct, usd, usdCompact } from './format';
import { Check, X } from './icons';
import { buttonClass, cn } from './ui';

export interface ChartPoint {
  readonly t: number;
  readonly price?: number;
  readonly nav?: number;
  /** NAV/AS forecast by 01Resolved at the current monthly allowance. */
  readonly projNav?: number;
  readonly treasury?: number;
  readonly adjSupply?: number;
}

export interface ChartData {
  readonly points: readonly ChartPoint[];
  readonly markets: readonly MarketMark[];
}

/** Optional layers, as toggled in the legend. */
interface Layers {
  readonly nav: boolean;
  readonly forecast: boolean;
  readonly premDisc: boolean;
  readonly markets: boolean;
}

// As on 01resolved.com, except Decision Markets, which start hidden here.
const LAYERS: Layers = { nav: true, forecast: false, premDisc: true, markets: false };

const marketOutcome = (status: string): 'passed' | 'failed' | 'open' =>
  /approved|passed/i.test(status) ? 'passed' : /rejected|failed/i.test(status) ? 'failed' : 'open';

const marketColor = (status: string): string =>
  ({ passed: C.premium, failed: C.discount, open: C.muted })[marketOutcome(status)];

/** 11.1148 -> "+11.11%", 3 -> "+3%". */
const signedPct = (n: number): string => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Number(Math.abs(n).toFixed(2))}%`;

const DAY_MS = 86_400_000;
/** The chart opens on the month before the call; the timeline below moves the window. */
const OPEN_DAYS = 31;

// Colours of 01resolved.com's NAV chart; the neutral ones follow its light and dark chart tokens.
const C = {
  premium: '#31BA7C',
  premiumLight: '#88DFB8',
  discount: '#FF6477',
  discountLight: '#FFC8CE',
  nav: '#EAB308',
  ink: 'var(--chart-ink)',
  grid: 'var(--chart-grid)',
  muted: 'var(--chart-tick-muted)',
  guide: 'var(--chart-guide)',
  /** The call's window, from posting to the target date: 01Resolved brand blue. */
  call: 'var(--brand-500)',
} as const;

// Plot geometry, fixed so the value pills beside the chart line up with the lines.
const MIN_HEIGHT = 320;
const TOP = 28;
const X_AXIS = 40;

const axisDate = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'UTC',
});

/** Four even steps from zero to a round top above the highest value. */
export function yTicks(max: number): number[] {
  const raw = max / 4;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 2, 2.5, 5, 10].find((m) => m * mag >= raw) ?? 10) * mag;
  return [0, 1, 2, 3, 4].map((i) => Number((i * step).toPrecision(6)));
}

interface Row {
  readonly t: number;
  readonly price?: number;
  readonly nav?: number;
  readonly premium?: number;
  readonly discount?: number;
  readonly premiumBand?: readonly [number, number];
  readonly discountBand?: readonly [number, number];
}

/** Splits price into premium and discount runs, joined at the crossings so both lines stay unbroken. */
export function toRows(raw: readonly ChartPoint[]): Row[] {
  // NAV/AS moves in steps on its own dates: hold the latest one (or the first, before it starts) on every price.
  const firstNav = raw.find((p) => p.nav !== undefined)?.nav;
  let held = firstNav;
  const points = raw
    .map((p) => {
      held = p.nav ?? held;
      return { t: p.t, price: p.price, nav: firstNav === undefined ? undefined : held };
    })
    .filter((p) => p.price !== undefined || raw.every((q) => q.price === undefined));
  const above = (p: ChartPoint | undefined) =>
    p?.price !== undefined && p.nav !== undefined ? p.price >= p.nav : undefined;
  return points.map((p, i) => {
    const side = above(p);
    if (side === undefined || p.price === undefined || p.nav === undefined) {
      return { t: p.t, price: p.price, nav: p.nav };
    }
    const near = [above(points[i - 1]), side, above(points[i + 1])];
    const band: readonly [number, number] = [Math.min(p.price, p.nav), Math.max(p.price, p.nav)];
    return {
      t: p.t,
      price: p.price,
      nav: p.nav,
      premium: near.includes(true) ? p.price : undefined,
      discount: near.includes(false) ? p.price : undefined,
      premiumBand: side ? band : undefined,
      discountBand: side ? undefined : band,
    };
  });
}

/** Pill height plus a 2px gap: price tags closer than this would overlap. */
const PILL_GAP = 20;

/**
 * Moves the right-edge price tags apart so none overlaps another, keeping each as near its price as it can.
 * Takes and returns centre positions in pixels, in the order given.
 */
export function spreadTags(tops: readonly number[], gap = PILL_GAP): number[] {
  const order = tops.map((top, i) => ({ top, i })).sort((a, b) => a.top - b.top);
  const placed = order.map((o) => o.top);
  for (let k = 1; k < placed.length; k++) placed[k] = Math.max(placed[k] ?? 0, (placed[k - 1] ?? 0) + gap);
  // Centre the pushed group on where its tags wanted to be, so a pile-up spreads both ways.
  let start = 0;
  for (let k = 1; k <= placed.length; k++) {
    if (k === placed.length || (placed[k] ?? 0) - (placed[k - 1] ?? 0) > gap) {
      const want = order.slice(start, k).reduce((sum, o) => sum + o.top, 0) / (k - start);
      const have = placed.slice(start, k).reduce((sum, t) => sum + t, 0) / (k - start);
      for (let j = start; j < k; j++) placed[j] = (placed[j] ?? 0) + want - have;
      start = k;
    }
  }
  const out: number[] = [];
  order.forEach((o, k) => {
    out[o.i] = placed[k] ?? o.top;
  });
  return out;
}

const Pill = ({
  value,
  color,
  label,
  top,
  dashed = false,
}: {
  value: number;
  color: string;
  label: string;
  top: number;
  /** A projected value: outlined and dashed, as on 01resolved.com. */
  dashed?: boolean;
}) => (
  <div
    className={cn(
      'group absolute right-0 flex h-[18px] min-w-[30px] cursor-default items-center justify-center whitespace-nowrap rounded-[3px] border px-1.5 font-medium font-open-sauce-one text-[0.688rem]',
      dashed ? 'border-dashed bg-general-background' : 'text-general-primary-foreground'
    )}
    style={{
      top,
      transform: 'translateY(-50%)',
      backgroundColor: dashed ? undefined : color,
      borderColor: color,
      color: dashed ? color : undefined,
    }}
  >
    <span className='pointer-events-none absolute right-full mr-1.5 hidden rounded-[3px] border border-general-border bg-general-background px-1.5 py-0.5 text-general-foreground group-hover:block'>
      {label}
      <span className='sr-only'>: </span>
    </span>
    {usd(value)}
  </div>
);

const swatchFrame = 'flex h-5.5 shrink-0 items-center gap-1 rounded-full border border-general-border px-1.5';

/** A price picked on the chart, rounded to four decimals like the prices beside it. */
export const snapLevel = (usdValue: number): number => Number(Math.max(usdValue, 0).toFixed(4));

export type MarkerPosition = 'insideTopLeft' | 'insideTopRight';

/** Drop Today's label one row when another marker is close enough to collide with it on the top row. */
export function todayMarkerDy({
  startDistancePx,
  targetDistancePx,
}: {
  startDistancePx: number;
  targetDistancePx: number | null;
}): number {
  return startDistancePx < 72 || (targetDistancePx !== null && targetDistancePx < 72) ? 12 : 0;
}

/** The check day for a time picked on the chart: no earlier than tomorrow, no later than the last day shown. */
export function snapDay(t: number, todayMs: number, maxMs: number): string {
  return dayOf(Math.min(Math.max(t, todayMs + DAY_MS), maxMs));
}

export type PickStep = 'level' | 'date' | 'done';

export interface Pick {
  readonly step: PickStep;
  readonly onLevel: (usdValue: number) => void;
  readonly onDate: (day: string) => void;
}

/** Lets a replay drag the call's two ends: the start along the price line, the end anywhere. */
export interface Drag {
  readonly minMs: number;
  readonly maxMs: number;
  readonly onStart: (day: string) => void;
  /** `rising` is whether the target is at or above the price at the start. */
  readonly onEnd: (day: string, usdValue: number, rising: boolean) => void;
  /** Called when a drag is let go. */
  readonly onDone: () => void;
}

export interface Window {
  readonly from: number;
  readonly to: number;
}

/**
 * Moves the timeline selection by dt ms: one edge for 'from' or 'to', both for 'pan'.
 * Stays inside [min, max] and never narrower than minSpan.
 */
export function moveWindow(
  win: Window,
  dt: number,
  mode: 'from' | 'to' | 'pan',
  min: number,
  max: number,
  minSpan: number
): Window {
  if (mode === 'pan') {
    const span = win.to - win.from;
    const from = Math.min(Math.max(win.from + dt, min), max - span);
    return { from, to: from + span };
  }
  if (mode === 'from') return { from: Math.min(Math.max(win.from + dt, min), win.to - minSpan), to: win.to };
  return { from: win.from, to: Math.max(Math.min(win.to + dt, max), win.from + minSpan) };
}

/** A legend entry. With onToggle it is a button that shows or hides its layer, dimmed while hidden. */
function LegendItem({
  swatch,
  label,
  on = true,
  onToggle,
}: {
  swatch: ReactNode;
  label: string;
  on?: boolean;
  onToggle?: () => void;
}) {
  const body = (
    <>
      {swatch}
      <p className='whitespace-nowrap font-open-sauce-one text-general-muted-foreground text-xs leading-normal'>
        {label}
      </p>
    </>
  );
  if (!onToggle) return <div className='flex flex-nowrap items-center justify-start gap-1.5'>{body}</div>;
  return (
    <button
      type='button'
      aria-pressed={on}
      title={on ? `Hide ${label}` : `Show ${label}`}
      onClick={onToggle}
      className={cn(
        'flex cursor-pointer flex-nowrap items-center justify-start gap-1.5 transition-opacity hover:opacity-80',
        !on && 'opacity-40'
      )}
    >
      {body}
    </button>
  );
}

const Dash = ({ color, className = 'w-2' }: { color: string; className?: string }) => (
  <span className={cn('h-px rounded-full', className)} style={{ backgroundColor: color }} />
);

export function CallChart({
  chart,
  targetUsd,
  startMs,
  startLabel,
  checkMs,
  todayMs,
  action,
  pick,
  drag,
}: {
  chart: ChartData;
  targetUsd: number | null;
  /** Where the call starts: posting time, or now while writing. */
  startMs: number;
  startLabel: string;
  checkMs: number | null;
  todayMs: number;
  /** A button at the right of the toolbar, as Backtest on the write page. */
  action?: ReactNode;
  /** Lets the writer set the level and check date by clicking the chart. */
  pick?: Pick;
  drag?: Drag;
}) {
  // Expanded fills the window, as the price chart on 01resolved.com. Escape or the button shrinks it.
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    if (!expanded) return;
    const close = (e: KeyboardEvent) => e.key === 'Escape' && setExpanded(false);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', close);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener('keydown', close);
    };
  }, [expanded]);

  // The plot fills whatever height its card gives it, never less than MIN_HEIGHT.
  const box = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(MIN_HEIGHT);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const resize = new ResizeObserver(() => {
      setHeight(Math.max(el.clientHeight, MIN_HEIGHT));
      setWidth(el.clientWidth);
    });
    resize.observe(el);
    return () => resize.disconnect();
  }, []);
  const plot = height - TOP - X_AXIS;
  const points = chart.points;
  const [layers, setLayers] = useState(LAYERS);
  const flip = (k: keyof Layers) => () => setLayers((l) => ({ ...l, [k]: !l[k] }));
  const [picked, setPicked] = useState<Window | null>(null);
  const first = points[0]?.t ?? startMs;
  const forecastPoints = points.filter((p) => p.projNav !== undefined);
  const forecastEnd = forecastPoints[forecastPoints.length - 1]?.t ?? 0;
  // While writing, leave three months ahead so there is room to pick a check date. The forecast,
  // when shown, stretches the chart to its last month, as on 01resolved.com.
  const end = Math.max(checkMs ?? 0, todayMs + (pick ? 92 * DAY_MS : 0), layers.forecast ? forecastEnd : 0) + DAY_MS;
  const preset = { from: Math.max(first, Math.min(startMs, todayMs) - OPEN_DAYS * DAY_MS), to: end };
  const win = picked ? moveWindow(picked, 0, 'pan', first, end, 0) : preset;
  const { from, to } = win;
  const shown = points.filter((p) => p.t >= from && p.t <= to);
  const rows = toRows(shown);
  // Everything known on each day, for the hover card: price and NAV/AS arrive as separate points.
  const byDay = new Map<string, ChartPoint>();
  for (const p of points) {
    const day = dayOf(p.t);
    byDay.set(day, { ...byDay.get(day), ...p });
  }
  const hasNav = shown.some((p) => p.nav !== undefined);
  // The forecast starts from the last NAV/AS on record so the two lines join.
  const lastNavPoint = points.findLast((p) => p.nav !== undefined);
  const hasForecast = forecastPoints.length > 0 && lastNavPoint !== undefined;
  // NAV/AS steps down each month as the allowance is spent.
  const forecast =
    hasForecast && layers.forecast
      ? [
          { t: lastNavPoint.t, projNav: lastNavPoint.nav },
          ...forecastPoints.map((p) => ({ t: p.t, projNav: p.projNav })),
        ]
      : [];
  const markets = (layers.markets ? chart.markets : [])
    .map((m) => ({ ...m, t: Date.parse(m.at) }))
    .filter((m) => Number.isFinite(m.t) && m.t >= from && m.t <= to);

  const values = [
    ...shown.flatMap((p) => [p.price, layers.nav ? p.nav : undefined]),
    ...forecast.filter((p) => p.t >= from && p.t <= to).map((p) => p.projNav),
  ].filter((v): v is number => v !== undefined);
  const ticks = yTicks(Math.max(...values, targetUsd ?? 0, Number.EPSILON) * 1.05);
  const top = ticks[ticks.length - 1] ?? 1;
  const yOf = (v: number) => TOP + plot * (1 - v / top);

  const lastPrice = shown.findLast((p) => p.price !== undefined)?.price;
  const lastNavShown = shown.findLast((p) => p.nav !== undefined)?.nav;
  const lastForecast = forecastPoints[forecastPoints.length - 1]?.projNav;
  // The NAV/AS pill shows the forecast's last step while the forecast is on.
  const navPill = layers.forecast && lastForecast !== undefined ? lastForecast : layers.nav ? lastNavShown : undefined;
  const priceColor =
    lastPrice !== undefined && lastNavShown !== undefined
      ? lastPrice >= lastNavShown
        ? C.premium
        : C.discount
      : C.ink;
  // The right-edge tags, pushed apart where their prices sit close.
  const wanted = [
    lastPrice !== undefined && { value: lastPrice, color: priceColor, label: 'Token Price' },
    navPill !== undefined && {
      value: navPill,
      color: C.nav,
      label: layers.forecast ? 'Projected NAV/AS' : 'NAV/AS',
      dashed: layers.forecast,
    },
    targetUsd !== null && { value: targetUsd, color: C.ink, label: 'Target Price' },
  ].filter((tag) => tag !== false);
  const spread = spreadTags(wanted.map((tag) => yOf(tag.value)));
  const tags = wanted.map((tag, i) => ({ ...tag, top: spread[i] ?? yOf(tag.value) }));
  // The call itself: from the price when it starts to the target on the check date.
  const startPrice = points.findLast((p) => p.price !== undefined && p.t <= startMs)?.price;
  const path =
    targetUsd !== null && checkMs !== null && startPrice !== undefined
      ? ([
          { x: startMs, y: startPrice },
          { x: checkMs, y: targetUsd },
        ] as const)
      : null;
  const pathColor = path && path[1].y < path[0].y ? C.discount : C.premium;
  const data = [...rows, ...forecast];
  // A window too narrow for both labels: "Posted" and "Target" would overlap inside it.
  // Measured in plot pixels: 48px is the y axis, 8px the right gap, 60px the price-tag rail.
  const plotWidth = Math.max(width - 116, 1);
  const narrow = checkMs !== null && ((checkMs - startMs) / (to - from)) * plotWidth < 110;
  const startPosition: MarkerPosition = narrow ? 'insideTopRight' : 'insideTopLeft';
  const targetPosition: MarkerPosition = narrow ? 'insideTopLeft' : 'insideTopRight';
  const pxPerMs = plotWidth / Math.max(to - from, 1);
  const todayDy = todayMarkerDy({
    startDistancePx: Math.abs(todayMs - startMs) * pxPerMs,
    targetDistancePx: checkMs === null ? null : Math.abs(todayMs - checkMs) * pxPerMs,
  });
  const marker = (value: string, position: MarkerPosition, dy = 0) =>
    ({ value, position, fontSize: 10, fill: C.muted, offset: 6, dy }) as const;

  const expander = (
    <button
      type='button'
      aria-label={expanded ? 'Shrink the chart' : 'Expand the chart'}
      title={expanded ? 'Shrink the chart' : 'Expand the chart'}
      onClick={() => setExpanded((e) => !e)}
      className={buttonClass('outline', 'icon', 'size-8')}
    >
      {expanded ? <Minimize2 /> : <Maximize2 />}
    </button>
  );

  return (
    <div
      className={cn('flex flex-1 flex-col gap-4', expanded && 'fixed inset-0 z-200 bg-general-background p-4 md:p-6')}
    >
      {/* A toolbar only when there is something besides the expand button, so it costs no row on its own. */}
      {(pick || action) && (
        <div className='flex flex-col items-stretch justify-start gap-2 md:flex-row md:items-center md:justify-between'>
          {pick && (
            <div className='flex items-center gap-4'>
              <h3 className='whitespace-nowrap font-medium font-open-sauce-one text-general-foreground text-sm'>
                Publish Thesis
              </h3>
              <span className='hidden h-4 w-px bg-general-border xl:block' />
              <Steps step={pick.step} />
            </div>
          )}
          <div className='flex items-center gap-2 md:ml-auto'>
            {action}
            {expander}
          </div>
        </div>
      )}

      <div ref={box} className='relative flex flex-1 font-open-sauce-one' style={{ minHeight: MIN_HEIGHT }}>
        {!(pick || action) && <div className='absolute top-0 right-0 z-20'>{expander}</div>}
        <div className='relative min-w-0 flex-1'>
          {/* Absolute, so the chart fills the box's height without setting it. Labels may run past its edge. */}
          <div className='absolute inset-0 [&_.recharts-surface]:overflow-visible'>
            <ResponsiveContainer width='100%' height='100%'>
              <ComposedChart data={data} margin={{ top: TOP, right: 8, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id='nav-price-premium-gradient' x1='0' y1='0' x2='0' y2='1'>
                    <stop offset='0%' stopColor={C.premium} />
                    <stop offset='100%' stopColor={C.premiumLight} />
                  </linearGradient>
                  <linearGradient id='nav-price-discount-gradient' x1='0' y1='0' x2='0' y2='1'>
                    <stop offset='0%' stopColor={C.discountLight} />
                    <stop offset='100%' stopColor={C.discount} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke={C.grid} />
                <XAxis
                  dataKey='t'
                  type='number'
                  domain={[from, to]}
                  allowDataOverflow
                  tickFormatter={(t: number) => axisDate.format(t)}
                  tick={{ fontSize: 10, fill: C.muted }}
                  tickLine={false}
                  axisLine={false}
                  height={X_AXIS}
                  tickMargin={10}
                  minTickGap={48}
                />
                <YAxis
                  domain={[0, top]}
                  ticks={ticks}
                  tickFormatter={(v: number) => `$${v.toFixed(2)}`}
                  tick={{ fontSize: 10, fill: C.ink }}
                  tickLine={false}
                  axisLine={false}
                  width={48}
                />
                <Tooltip
                  cursor={{ stroke: C.guide, strokeDasharray: '3 3' }}
                  content={({ active, label }) =>
                    active && label !== undefined ? (
                      <ChartTip day={byDay.get(dayOf(Number(label)))} t={Number(label)} layers={layers} />
                    ) : null
                  }
                />
                {checkMs !== null && <ReferenceArea x1={startMs} x2={checkMs} fill={C.call} fillOpacity={0.08} />}
                {/* Too narrow for both labels inside the window: each goes outside its own line instead. */}
                <ReferenceLine x={startMs} stroke={C.call} label={marker(startLabel, startPosition)} />
                {/* Only inside the call window: at its edge the label clips and adds nothing. */}
                {todayMs > startMs && (checkMs === null || todayMs < checkMs) && (
                  <ReferenceLine
                    x={todayMs}
                    stroke={C.guide}
                    strokeDasharray='3 3'
                    label={marker('Today', 'insideTopLeft', todayDy)}
                  />
                )}
                {checkMs !== null && (
                  <ReferenceLine x={checkMs} stroke={C.call} label={marker('Target', targetPosition)} />
                )}
                {markets.map((m) => (
                  <ReferenceLine
                    key={`${m.at}${m.title}`}
                    x={m.t}
                    stroke={marketColor(m.status)}
                    strokeOpacity={0.6}
                    strokeDasharray='2 3'
                  />
                ))}
                {forecast.length > 0 && (
                  <Line
                    dataKey='projNav'
                    name='Projected NAV/AS'
                    type='stepAfter'
                    stroke={C.nav}
                    strokeWidth={1.5}
                    strokeDasharray='4 4'
                    dot={false}
                    isAnimationActive={false}
                  />
                )}
                {hasNav && layers.premDisc && (
                  <Area
                    dataKey='discountBand'
                    fill='url(#nav-price-discount-gradient)'
                    fillOpacity={0.25}
                    stroke='none'
                    isAnimationActive={false}
                    tooltipType='none'
                  />
                )}
                {hasNav && layers.premDisc && (
                  <Area
                    dataKey='premiumBand'
                    fill='url(#nav-price-premium-gradient)'
                    fillOpacity={0.25}
                    stroke='none'
                    isAnimationActive={false}
                    tooltipType='none'
                  />
                )}
                {hasNav && layers.nav && (
                  <Line
                    dataKey='nav'
                    name='NAV/AS'
                    stroke={C.nav}
                    strokeWidth={1.5}
                    dot={false}
                    isAnimationActive={false}
                  />
                )}
                {hasNav && (
                  <Line
                    dataKey='discount'
                    stroke={C.discount}
                    strokeWidth={1.75}
                    dot={false}
                    isAnimationActive={false}
                    tooltipType='none'
                  />
                )}
                {hasNav && (
                  <Line
                    dataKey='premium'
                    stroke={C.premium}
                    strokeWidth={1.75}
                    dot={false}
                    isAnimationActive={false}
                    tooltipType='none'
                  />
                )}
                <Line
                  dataKey='price'
                  name='Token Price'
                  stroke={hasNav ? 'none' : C.ink}
                  strokeWidth={1.75}
                  dot={false}
                  connectNulls
                  isAnimationActive={false}
                />
                {targetUsd !== null && path === null && (
                  <ReferenceLine y={targetUsd} stroke={C.ink} strokeDasharray='4 4' />
                )}
                {path && <ReferenceLine segment={path} stroke={pathColor} strokeWidth={1.5} strokeDasharray='6 4' />}
                {path && (
                  <ReferenceDot
                    x={path[1].x}
                    y={path[1].y}
                    r={4}
                    fill='var(--general-background)'
                    stroke={pathColor}
                    strokeWidth={1.5}
                  />
                )}
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          {pick && (
            <Picker
              pick={pick}
              from={from}
              to={to}
              top={top}
              todayMs={todayMs}
              priceUsd={points.findLast((p) => p.price !== undefined)?.price ?? null}
              checkMs={checkMs}
              plot={plot}
            />
          )}
          {drag && path && (
            <Handles drag={drag} path={path} from={from} to={to} top={top} plot={plot} color={pathColor} />
          )}
          {!drag && path && <TargetTip path={path} from={from} to={to} top={top} plot={plot} color={pathColor} />}
          {markets.length > 0 && <MarketMarks markets={markets} from={from} to={to} plot={plot} />}
        </div>
        <div className='relative z-10 shrink-0 font-open-sauce-one' style={{ width: 60 }}>
          {tags.map((tag) => (
            <Pill key={tag.label} {...tag} />
          ))}
        </div>
      </div>

      <div className='flex flex-wrap items-center gap-x-4 gap-y-2'>
        {hasNav && (
          <LegendItem
            label='Historic NAV/AS'
            on={layers.nav}
            onToggle={flip('nav')}
            swatch={
              <span className='flex size-5.5 shrink-0 items-center justify-center rounded-full border border-general-border'>
                <Dash color={C.nav} />
              </span>
            }
          />
        )}
        {hasForecast && (
          <LegendItem
            label='Projected NAV/AS'
            on={layers.forecast}
            onToggle={flip('forecast')}
            swatch={
              <span className='flex size-5.5 shrink-0 items-center justify-center rounded-full border border-general-border'>
                <span className='w-2.5 border-t border-dashed' style={{ borderColor: C.nav }} />
              </span>
            }
          />
        )}
        <LegendItem
          label='Token Price'
          swatch={
            <span className={swatchFrame}>
              {hasNav && <Dash color={C.discount} />}
              <Dash color={hasNav ? C.premium : C.ink} />
            </span>
          }
        />
        {hasNav && (
          <LegendItem
            label='Prem/Disc'
            on={layers.premDisc}
            onToggle={flip('premDisc')}
            swatch={
              <span className={swatchFrame}>
                <span
                  className='size-3 shrink-0 rounded-full opacity-25'
                  style={{ background: `linear-gradient(to bottom, ${C.discountLight}, ${C.discount})` }}
                />
                <span
                  className='size-3 shrink-0 rounded-full opacity-25'
                  style={{ background: `linear-gradient(to bottom, ${C.premiumLight}, ${C.premium})` }}
                />
              </span>
            }
          />
        )}
        {chart.markets.length > 0 && (
          <LegendItem
            label='Decision Markets'
            on={layers.markets}
            onToggle={flip('markets')}
            swatch={
              <span className={swatchFrame}>
                <CircleCheck className='size-3' style={{ color: C.premium }} />
                <CircleX className='size-3' style={{ color: C.discount }} />
                <CircleHelp className='size-3 text-general-muted-foreground' />
              </span>
            }
          />
        )}
        {targetUsd !== null && (
          <LegendItem
            label={path ? 'Call' : 'Target Price'}
            swatch={
              <span className={swatchFrame}>
                <span
                  className='w-3 border-t border-dashed'
                  style={{ borderColor: path ? pathColor : 'var(--general-foreground)' }}
                />
              </span>
            }
          />
        )}
      </div>

      <Timeline points={points} min={first} max={end} win={win} onChange={setPicked} />
    </div>
  );
}

/** 01Resolved's timeline under the chart: the whole price history, with a selection to drag or resize. */
function Timeline({
  points,
  min,
  max,
  win,
  onChange,
}: {
  points: readonly ChartPoint[];
  min: number;
  max: number;
  win: Window;
  onChange: (w: Window) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ mode: 'from' | 'to' | 'pan'; x: number; win: Window } | null>(null);
  const span = Math.max(max - min, 1);
  const priced = points.filter((p): p is ChartPoint & { price: number } => p.price !== undefined);
  const peak = Math.max(...priced.map((p) => p.price), Number.EPSILON);
  const xOf = (t: number) => ((t - min) / span) * 1000;
  const yOf = (v: number) => 39 - (v / peak) * 34;
  const line = priced.map((p, i) => `${i ? 'L' : 'M'}${xOf(p.t).toFixed(1)},${yOf(p.price).toFixed(1)}`).join('');
  const lastX = priced.length ? xOf(priced[priced.length - 1]?.t ?? min) : 0;
  const firstX = priced.length ? xOf(priced[0]?.t ?? min) : 0;
  const left = ((win.from - min) / span) * 100;
  const width = ((win.to - win.from) / span) * 100;

  const start = (mode: 'from' | 'to' | 'pan') => (e: PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { mode, x: e.clientX, win };
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    const w = ref.current?.clientWidth;
    if (!d || !w) return;
    onChange(moveWindow(d.win, ((e.clientX - d.x) / w) * span, d.mode, min, max, DAY_MS));
  };
  const end = () => {
    drag.current = null;
  };
  const handle = (side: 'from' | 'to') => (
    <div
      role='slider'
      aria-label={side === 'from' ? 'Start of range' : 'End of range'}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={side === 'from' ? win.from : win.to}
      tabIndex={0}
      onPointerDown={start(side)}
      onPointerMove={move}
      onPointerUp={end}
      className={cn(
        '-translate-y-1/2 absolute top-1/2 flex h-5 w-2 cursor-ew-resize touch-none items-center justify-center gap-px rounded-xs border border-[#A3A3A3] bg-general-background',
        side === 'from' ? '-translate-x-1/2 left-0' : 'right-0 translate-x-1/2'
      )}
    >
      <span className='h-2 w-px bg-[#A3A3A3]' />
    </div>
  );

  return (
    <div ref={ref} className='relative h-10 w-full select-none'>
      <svg aria-hidden='true' viewBox='0 0 1000 40' preserveAspectRatio='none' className='absolute inset-0 size-full'>
        {line && (
          <>
            <path d={`${line}L${lastX.toFixed(1)},40L${firstX.toFixed(1)},40Z`} fill='var(--chart-axis)' />
            <path d={line} fill='none' stroke='#A3A3A3' strokeWidth={1.5} vectorEffect='non-scaling-stroke' />
          </>
        )}
      </svg>
      <div
        onPointerDown={start('pan')}
        onPointerMove={move}
        onPointerUp={end}
        className='absolute inset-y-0 cursor-grab touch-none rounded-[4px] border border-[#A3A3A3] bg-[#A3A3A31A] active:cursor-grabbing'
        style={{ left: `${left}%`, width: `${width}%` }}
      >
        {handle('from')}
        {handle('to')}
      </div>
    </div>
  );
}

const STEPS = [
  { key: 'level', label: 'Target Price' },
  { key: 'date', label: 'Set Date' },
  { key: 'publish', label: 'Write Thesis' },
] as const;

/** The two picking steps above the chart: done, current or still to come. */
function Steps({ step }: { step: PickStep }) {
  const at = step === 'level' ? 0 : step === 'date' ? 1 : 2;
  return (
    <ol className='hidden items-center gap-2 xl:flex'>
      {STEPS.map((s, i) => (
        <li key={s.key} className='flex items-center gap-2'>
          {i > 0 && <ChevronRight className='size-3.5 text-general-muted-foreground' />}
          <span
            className={cn(
              'flex size-5 shrink-0 items-center justify-center rounded-full border font-medium font-open-sauce-one text-[0.688rem]',
              i < at
                ? 'border-semantic-success-foreground text-semantic-success-foreground'
                : i === at
                  ? 'animate-pulse border-general-foreground text-general-foreground'
                  : 'border-general-border text-general-muted-foreground'
            )}
          >
            {i < at ? <Check className='size-3' /> : i + 1}
          </span>
          <p
            className={cn(
              'whitespace-nowrap font-open-sauce-one text-xs leading-normal',
              i === at ? 'text-general-foreground' : 'text-general-muted-foreground'
            )}
          >
            {s.label}
          </p>
        </li>
      ))}
    </ol>
  );
}

/**
 * A layer over the plot that turns pointer positions into a level and a check date.
 * It sits exactly on the plot: the y axis is 48px wide and the chart keeps 8px on its right.
 */
function Picker({
  pick,
  from,
  to,
  top,
  todayMs,
  priceUsd,
  checkMs,
  plot,
}: {
  pick: Pick;
  from: number;
  to: number;
  top: number;
  todayMs: number;
  priceUsd: number | null;
  checkMs: number | null;
  /** Height of the plot area in px. */
  plot: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef(false);
  const [hover, setHover] = useState<{ x: number; y: number; w: number } | null>(null);

  const at = (e: PointerEvent<HTMLDivElement>) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return null;
    return {
      x: Math.min(Math.max(e.clientX - r.left, 0), r.width),
      y: Math.min(Math.max(e.clientY - r.top, 0), r.height),
      w: r.width,
    };
  };
  const levelAt = (y: number) => snapLevel(top * (1 - y / plot));
  const timeAt = (x: number, w: number) => from + (x / w) * (to - from);
  const share = (t: number) => `${((t - from) / (to - from)) * 100}%`;
  // The first click sets the price. After that, a click or drag anywhere moves the
  // call there: the height sets the price, the position sets the date.
  const both = pick.step !== 'level';
  const apply = (p: { x: number; y: number; w: number }) => {
    pick.onLevel(levelAt(p.y));
    if (both) pick.onDate(snapDay(timeAt(p.x, p.w), todayMs, to - DAY_MS));
  };

  const down = (e: PointerEvent<HTMLDivElement>) => {
    const p = at(e);
    if (!p) return;
    apply(p);
    if (!both) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = true;
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const p = at(e);
    setHover(p);
    if (p && drag.current) apply(p);
  };

  const hoverLevel = hover ? levelAt(hover.y) : null;
  const hoverTime = hover ? Math.max(timeAt(hover.x, hover.w), todayMs + DAY_MS) : null;
  const tag =
    'absolute z-10 whitespace-nowrap rounded-[3px] bg-general-foreground px-1.5 py-0.5 font-medium font-open-sauce-one text-[0.688rem] text-general-background';

  return (
    <div
      ref={ref}
      role='application'
      aria-label='Click to set the price, then click or drag anywhere to move the price and date'
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={() => {
        drag.current = false;
      }}
      onPointerLeave={() => !drag.current && setHover(null)}
      className={cn(
        'absolute touch-none select-none',
        both ? 'cursor-crosshair active:cursor-grabbing' : 'cursor-crosshair'
      )}
      style={{ top: TOP, height: plot, left: 48, right: 8 }}
    >
      {hover && hoverLevel !== null && (
        <>
          <div
            className='pointer-events-none absolute inset-x-0 border-general-foreground border-t border-dashed'
            style={{ top: hover.y }}
          />
          <span className={cn(tag, '-translate-y-1/2 right-1')} style={{ top: hover.y }}>
            {usd(hoverLevel)}
            {priceUsd ? ` (${pct(requiredMove(priceUsd, hoverLevel), true)})` : ''}
          </span>
        </>
      )}
      {hover && both && hoverTime !== null && (
        <>
          <div
            className='pointer-events-none absolute inset-y-0 border-general-foreground border-l border-dashed'
            style={{ left: share(hoverTime) }}
          />
          <span className={cn(tag, '-translate-x-1/2 bottom-1')} style={{ left: share(hoverTime) }}>
            {date(snapDay(hoverTime, todayMs, to - DAY_MS))}
          </span>
        </>
      )}
      {!hover && pick.step === 'level' && (
        <span
          className={cn(tag, '-translate-x-1/2 -translate-y-1/2 pointer-events-none top-1/2 animate-pulse')}
          style={{ left: share(todayMs + (to - todayMs) / 2) }}
        >
          Click to set your price
        </span>
      )}
      {checkMs !== null && pick.step !== 'level' && (
        <div
          className={cn(
            '-translate-x-1/2 pointer-events-none absolute bottom-6 flex h-5 w-2 items-center justify-center rounded-xs border border-general-foreground bg-general-background',
            pick.step === 'date' && 'animate-pulse'
          )}
          style={{ left: share(checkMs) }}
        >
          <span className='h-2 w-px bg-general-foreground' />
        </div>
      )}
    </div>
  );
}

/** The call's two ends as handles over the plot. Same geometry as the picker. */
function Handles({
  drag,
  path,
  from,
  to,
  top,
  plot,
  color,
}: {
  drag: Drag;
  path: readonly [{ x: number; y: number }, { x: number; y: number }];
  from: number;
  to: number;
  top: number;
  plot: number;
  color: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [held, setHeld] = useState<'start' | 'end' | null>(null);
  const xOf = (t: number) => `${((t - from) / (to - from)) * 100}%`;
  const yOf = (v: number) => plot * (1 - Math.min(v, top) / top);

  const move = (which: 'start' | 'end') => (e: PointerEvent<HTMLButtonElement>) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r || held !== which) return;
    const t = from + (Math.min(Math.max(e.clientX - r.left, 0), r.width) / r.width) * (to - from);
    if (which === 'start') {
      drag.onStart(dayOf(Math.min(Math.max(t, drag.minMs), path[1].x - DAY_MS)));
    } else {
      const y = Math.min(Math.max(e.clientY - r.top, 0), r.height);
      const level = snapLevel(top * (1 - y / plot));
      drag.onEnd(dayOf(Math.min(Math.max(t, path[0].x + DAY_MS), drag.maxMs)), level, level >= path[0].y);
    }
  };
  const handle = (which: 'start' | 'end') => {
    const p = which === 'start' ? path[0] : path[1];
    return (
      <button
        type='button'
        aria-label={which === 'start' ? 'Drag to change the posting date' : 'Drag to change the check date and target'}
        title={which === 'start' ? 'Drag to change the posting date' : 'Drag to change the check date and target'}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          setHeld(which);
        }}
        onPointerMove={move(which)}
        onPointerUp={() => {
          setHeld(null);
          drag.onDone();
        }}
        className={cn(
          '-translate-x-1/2 -translate-y-1/2 pointer-events-auto absolute size-3.5 touch-none rounded-full border-2 bg-general-background transition-transform hover:scale-125',
          which === 'start' ? 'cursor-ew-resize' : 'cursor-move',
          held === which && 'scale-125'
        )}
        style={{ left: xOf(p.x), top: yOf(p.y), borderColor: color }}
      />
    );
  };
  return (
    <div ref={ref} className='pointer-events-none absolute z-10' style={{ top: TOP, height: plot, left: 48, right: 8 }}>
      {handle('start')}
      {handle('end')}
    </div>
  );
}

/** The target dot at the call's end, with its own hover card: the price rows stop at today, so the chart's tooltip never reaches it. */
function TargetTip({
  path,
  from,
  to,
  top,
  plot,
  color,
}: {
  path: readonly [{ x: number; y: number }, { x: number; y: number }];
  from: number;
  to: number;
  top: number;
  plot: number;
  color: string;
}) {
  const [end, start] = [path[1], path[0]];
  return (
    <div className='pointer-events-none absolute z-10' style={{ top: TOP, height: plot, left: 48, right: 8 }}>
      <div
        className='group -translate-x-1/2 -translate-y-1/2 pointer-events-auto absolute flex size-5 items-center justify-center'
        style={{ left: `${((end.x - from) / (to - from)) * 100}%`, top: plot * (1 - Math.min(end.y, top) / top) }}
      >
        <span
          className='size-2.5 rounded-full border-[1.5px] bg-general-background transition-transform group-hover:scale-125'
          style={{ borderColor: color }}
        />
        <div className='absolute top-1/2 right-full mr-2 hidden min-w-48 -translate-y-1/2 flex-col gap-2 rounded-md border border-general-border bg-general-background p-3 font-open-sauce-one text-xs leading-normal shadow-md group-hover:flex'>
          <span className='font-medium text-general-muted-foreground'>{axisDate.format(end.x)}</span>
          <div className='flex items-center gap-3'>
            <span className='flex-1 text-general-muted-foreground'>Target Price</span>
            <span className='font-semibold text-general-foreground tabular-nums'>{usd(end.y)}</span>
          </div>
          <div className='flex items-center gap-3'>
            <span className='flex-1 text-general-muted-foreground'>From Posting</span>
            <span className='font-semibold tabular-nums' style={{ color }}>
              {pct(end.y / start.y - 1, true)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

type Mark = MarketMark & { readonly t: number };

const OUTCOME_ICON = { passed: CircleCheck, failed: CircleX, open: CircleHelp } as const;

/** Decision markets as 01resolved.com shows them: an outcome icon above the plot, and a card on hover. */
function MarketMarks({
  markets,
  from,
  to,
  plot,
}: {
  markets: readonly Mark[];
  from: number;
  to: number;
  plot: number;
}) {
  const [open, setOpen] = useState<Mark | null>(null);
  // Leaving an icon closes its card after a moment, so the pointer can move onto the card.
  const closing = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const show = (m: Mark | null) => {
    clearTimeout(closing.current);
    setOpen(m);
  };
  const hide = () => {
    closing.current = setTimeout(() => setOpen(null), 200);
  };
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(null);
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, []);
  const share = (t: number) => ((t - from) / (to - from)) * 100;

  return (
    // Above the picker and the handles, so each icon can be hovered and opened.
    <div className='pointer-events-none absolute z-20' style={{ top: TOP, height: plot, left: 48, right: 8 }}>
      {markets.map((m) => {
        const I = OUTCOME_ICON[marketOutcome(m.status)];
        return (
          <button
            key={`${m.at}${m.title}`}
            type='button'
            aria-label={`${m.title}, ${m.status}`}
            onMouseEnter={() => show(m)}
            onMouseLeave={hide}
            onFocus={() => show(m)}
            onBlur={hide}
            onClick={() => show(m)}
            className='-translate-x-1/2 -translate-y-1/2 pointer-events-auto absolute top-0 flex cursor-pointer rounded-full bg-general-background'
            style={{ left: `${share(m.t)}%`, color: marketColor(m.status) }}
          >
            <I className='size-4' />
          </button>
        );
      })}
      {open && <MarketCard m={open} left={share(open.t)} onEnter={() => show(open)} onLeave={hide} />}
    </div>
  );
}

function MarketCard({
  m,
  left,
  onEnter,
  onLeave,
}: {
  m: Mark;
  left: number;
  onEnter: () => void;
  onLeave: () => void;
}) {
  const outcome = marketOutcome(m.status);
  const color = marketColor(m.status);
  const Badge = outcome === 'passed' ? Check : outcome === 'failed' ? X : CircleHelp;
  const marginLabel = outcome === 'passed' ? 'Passed by' : outcome === 'failed' ? 'Failed by' : 'Margin';
  return (
    <div
      role='dialog'
      aria-label={m.title}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      className='pointer-events-auto absolute top-4 z-30 flex w-72 flex-col gap-3 rounded-lg border border-general-border bg-general-background p-4 font-open-sauce-one shadow-lg'
      style={{ left: `clamp(0px, calc(${left}% - 9rem), calc(100% - 18rem))` }}
    >
      <div className='flex items-center justify-between gap-3'>
        <span
          className='inline-flex items-center gap-1 rounded-md border border-general-border px-2 py-1 font-medium text-sm'
          style={{ color }}
        >
          <Badge className='size-3.5' />
          {m.status.charAt(0).toUpperCase()}
          {m.status.slice(1)}
        </span>
        <span className='text-general-muted-foreground text-sm'>{axisDate.format(Date.parse(m.at))}</span>
      </div>
      <p className='font-medium text-base text-general-foreground leading-snug'>{m.title}</p>
      <div className='flex flex-col gap-1.5 text-sm'>
        {m.passByPct !== null && (
          <div className='flex items-center justify-between gap-3'>
            <span className='text-general-muted-foreground'>{marginLabel}</span>
            <span style={{ color: m.passByPct >= 0 ? C.premium : C.discount }}>{signedPct(m.passByPct)}</span>
          </div>
        )}
        {m.thresholdPct !== null && (
          <div className='flex items-center justify-between gap-3'>
            <span className='text-general-muted-foreground'>Pass Threshold</span>
            <span className='text-general-foreground'>{signedPct(m.thresholdPct)}</span>
          </div>
        )}
      </div>
      {m.url && (
        <a
          href={m.url}
          target='_blank'
          rel='noopener noreferrer'
          className={buttonClass('secondary', 'default', 'w-full')}
        >
          View Decision Market
        </a>
      )}
    </div>
  );
}

/** The hover card, as on 01resolved.com's NAV chart: the day, each series with its legend mark, then Prem/Disc. */
function ChartTip({ day, t, layers }: { day: ChartPoint | undefined; t: number; layers: Layers }) {
  if (!day) return null;
  const nav = layers.nav ? day.nav : undefined;
  const prem = day.price !== undefined && day.nav ? day.price / day.nav - 1 : undefined;
  const mark = (node: ReactNode) => (
    <span className='flex size-6 shrink-0 items-center justify-center rounded-full border border-general-border'>
      {node}
    </span>
  );
  const row = (label: string, value: string, icon: ReactNode = <span className='size-6 shrink-0' />) => (
    <div key={label} className='flex items-center gap-3'>
      {icon}
      <span className='flex-1 text-general-muted-foreground'>{label}</span>
      <span className='font-semibold text-general-foreground tabular-nums'>{value}</span>
    </div>
  );
  return (
    <div className='flex min-w-48 flex-col gap-2 rounded-md border border-general-border bg-general-background p-3 font-open-sauce-one text-xs leading-normal shadow-md'>
      <span className='font-medium text-general-muted-foreground'>{axisDate.format(t)}</span>
      {day.price !== undefined && row('Token Price', usd(day.price), mark(<Dash color={C.premium} />))}
      {nav !== undefined && row('NAV/AS', usd(nav), mark(<Dash color={C.nav} />))}
      {nav !== undefined && day.adjSupply !== undefined && row('Adj. Supply', amount(day.adjSupply))}
      {nav !== undefined && day.treasury !== undefined && row('Treasury', usdCompact(day.treasury))}
      {layers.forecast &&
        day.projNav !== undefined &&
        row(
          'Projected NAV/AS',
          usd(day.projNav),
          mark(<span className='w-2.5 border-t border-dashed' style={{ borderColor: C.nav }} />)
        )}
      {layers.premDisc && prem !== undefined && (
        <>
          <span className='h-px w-full bg-general-border' />
          <div className='flex items-center gap-3'>
            {mark(
              <span
                className='size-3.5 rounded-full opacity-40'
                style={{ backgroundColor: prem >= 0 ? C.premium : C.discount }}
              />
            )}
            <span className='flex-1 text-general-muted-foreground'>Prem/Disc</span>
            <span className='font-semibold tabular-nums' style={{ color: prem >= 0 ? C.premium : C.discount }}>
              {pct(prem, true, 2)}
            </span>
          </div>
        </>
      )}
    </div>
  );
}
