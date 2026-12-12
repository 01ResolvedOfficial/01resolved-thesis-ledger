'use client';

// Price with the call drawn on it: the target as a dashed level, the span from
// posting (or today) to the check date shaded, and both ends marked.
import { useState } from 'react';
import {
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { date, usd } from './format';
import { cn } from './ui';

export interface ChartPoint {
  readonly t: number;
  readonly price?: number;
  readonly nav?: number;
}

const DAY_MS = 86_400_000;
const RANGES = [
  { key: '3M', days: 92 },
  { key: '1Y', days: 365 },
  { key: 'All', days: null },
] as const;

const axisDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const tick = { fontSize: 12, fill: '#737373' };
const markerLabel = (value: string, side: 'insideTopLeft' | 'insideBottomRight' = 'insideTopLeft') =>
  ({ value, position: side, fontSize: 11, fill: '#737373', offset: 6 }) as const;

export function CallChart({
  points,
  targetUsd,
  startMs,
  startLabel,
  checkMs,
  todayMs,
}: {
  points: readonly ChartPoint[];
  targetUsd: number | null;
  /** Where the call starts: posting time, or now while writing. */
  startMs: number;
  startLabel: string;
  checkMs: number | null;
  todayMs: number;
}) {
  const [range, setRange] = useState<(typeof RANGES)[number]['key']>('3M');
  const days = RANGES.find((r) => r.key === range)?.days ?? null;
  const first = points[0]?.t ?? startMs;
  const from = days === null ? first : Math.max(first, Math.min(startMs, todayMs) - days * DAY_MS);
  const to = Math.max(checkMs ?? 0, todayMs) + DAY_MS;
  const data = points.filter((p) => p.t >= from);
  const hasNav = data.some((p) => p.nav !== undefined);

  return (
    <div className='space-y-3'>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <div className='flex flex-wrap items-center gap-x-4 gap-y-1 text-general-muted-foreground text-xs'>
          <span className='flex items-center gap-1.5'>
            <span className='h-0.5 w-3 bg-general-foreground' /> Price (CoinGecko)
          </span>
          {hasNav && (
            <span className='flex items-center gap-1.5'>
              <span className='h-0.5 w-3 bg-data-blue' /> NAV/AS (01Resolved)
            </span>
          )}
          {targetUsd !== null && (
            <span className='flex items-center gap-1.5'>
              <span className='w-3 border-[#31BA7C] border-t border-dashed' /> Target
            </span>
          )}
        </div>
        <div className='flex gap-1'>
          {RANGES.map((r) => (
            <button
              key={r.key}
              type='button'
              aria-pressed={range === r.key}
              onClick={() => setRange(r.key)}
              className={cn(
                'rounded-sm px-2 py-0.5 font-medium text-xs',
                range === r.key ? 'bg-general-secondary text-general-foreground' : 'text-general-muted-foreground'
              )}
            >
              {r.key}
            </button>
          ))}
        </div>
      </div>
      <div className='h-72 w-full'>
        <ResponsiveContainer>
          <ComposedChart data={data} margin={{ top: 20, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke='#f5f5f5' />
            <XAxis
              dataKey='t'
              type='number'
              domain={[from, to]}
              allowDataOverflow
              tickFormatter={(t: number) => axisDate.format(t)}
              tick={tick}
              tickLine={false}
              axisLine={{ stroke: '#e5e5e5' }}
              minTickGap={40}
            />
            <YAxis
              orientation='right'
              domain={['auto', 'auto']}
              tickFormatter={(v: number) => `$${Number(v.toPrecision(3))}`}
              tick={tick}
              tickLine={false}
              axisLine={false}
              width={64}
            />
            <Tooltip
              labelFormatter={(t) => date(new Date(Number(t)).toISOString())}
              formatter={(v, name) => [usd(Number(v)), name === 'nav' ? 'NAV/AS' : 'Price']}
              contentStyle={{ borderRadius: 8, border: '1px solid #e5e5e5', fontSize: 12 }}
            />
            {checkMs !== null && (
              <ReferenceArea x1={startMs} x2={checkMs} fill='#f5f5f5' fillOpacity={0.8} ifOverflow='extendDomain' />
            )}
            {targetUsd !== null && (
              <ReferenceLine
                y={targetUsd}
                stroke='#31BA7C'
                strokeDasharray='4 4'
                ifOverflow='extendDomain'
                label={{
                  value: `Target ${usd(targetUsd)}`,
                  position: 'insideBottomLeft',
                  fontSize: 11,
                  fill: '#31BA7C',
                }}
              />
            )}
            <ReferenceLine x={startMs} stroke='#a3a3a3' label={markerLabel(startLabel)} />
            {Math.abs(todayMs - startMs) > DAY_MS && (
              <ReferenceLine x={todayMs} stroke='#d4d4d4' label={markerLabel('Today')} />
            )}
            {checkMs !== null && (
              <ReferenceLine x={checkMs} stroke='#0a0a0a' label={markerLabel('Check date', 'insideBottomRight')} />
            )}
            {hasNav && (
              <Line
                dataKey='nav'
                stroke='#546bf5'
                strokeWidth={1.25}
                dot={false}
                connectNulls
                isAnimationActive={false}
              />
            )}
            <Line
              dataKey='price'
              stroke='#0a0a0a'
              strokeWidth={1.5}
              dot={false}
              connectNulls
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
