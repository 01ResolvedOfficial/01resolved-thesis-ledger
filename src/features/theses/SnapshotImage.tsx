// The thesis snapshot: a 1200x630 image drawn by next/og, laid out like 01resolved.com's decision market
// snapshot. Inline styles only, and every box with more than one child is a flex box, as the renderer needs.

import type { CSSProperties, ReactNode } from 'react';
import type { Sparkline } from '@/lib/sparkline';
import { MARK_PATH, WORDMARK_PATH } from './Brand';

export const SNAPSHOT_WIDTH = 1200;
export const SNAPSHOT_HEIGHT = 630;

export type SnapshotTheme = 'dark' | 'light';
export type SnapshotStatus = 'open' | 'hit' | 'missed';

/** Everything the card shows, already formatted. */
export interface SnapshotData {
  readonly projectName: string;
  readonly symbol: string;
  readonly imageUrl: string | null;
  readonly title: string;
  readonly status: SnapshotStatus;
  readonly handle: string;
  /** "60%" and its colour, or null before any call is checked. */
  readonly accuracy: { readonly share: string; readonly tone: 'positive' | 'negative' | 'neutral' } | null;
  /** "UMBRA at or above". */
  readonly call: string;
  readonly target: string;
  readonly ends: string;
  readonly posted: string;
  readonly priceAtPost: string;
  /** "Today" while open, "Scored at" once checked. */
  readonly nowLabel: string;
  readonly now: string;
  /** "+32.7%" while open; null once checked. */
  readonly fromTarget: string | null;
  readonly pastOdds: string;
  /** The mini price chart, or null without enough price history. */
  readonly chart: Sparkline | null;
  /** Where the chart starts: "Nov 29". */
  readonly chartFrom: string;
  /** When the image was made: "Dec 13, 2026, 03:03 UTC". */
  readonly madeAt: string;
}

/** The mini chart's box inside the call card. */
export const CHART = { width: 364, height: 64 } as const;

// 01Resolved brand blue, the page chart's call window.
const BRAND = '#546bf5';

// The page's data-green and data-red.
const TONE = { positive: '#31ba7c', negative: '#ff6477' } as const;

// 01resolved.com's snapshot palette.
const THEMES = {
  dark: {
    background: '#050505',
    wash: 'linear-gradient(180deg, rgba(10,10,10,0.6) 0%, #000000 100%)',
    strong: '#fafafa',
    subtle: '#a3a3a3',
    card: '#0a0a0a',
    border: '#1f1f1f',
    track: '#262626',
  },
  light: {
    background: '#f8f8f6',
    wash: 'linear-gradient(180deg, #ffffff 0%, rgba(248,248,246,0.9) 100%)',
    strong: '#0a0a0a',
    subtle: '#737373',
    card: '#ffffff',
    border: '#ececec',
    track: '#f0f0f0',
  },
} as const;

// Open stays amber only in its small pill, as 01resolved.com marks pending proposals; the target
// itself turns green or red once the call is scored.
const STATUS = {
  open: { label: 'Open', color: '#f59e0b', glow: 'rgba(0,0,0,0)' },
  hit: { label: 'Hit', color: '#06c384', glow: 'rgba(6,195,132,0.22)' },
  missed: { label: 'Missed', color: '#e87070', glow: 'rgba(232,112,112,0.22)' },
} as const;

const row: CSSProperties = { display: 'flex', alignItems: 'center' };
const col: CSSProperties = { display: 'flex', flexDirection: 'column' };
const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

export function SnapshotImage({ data, theme }: { data: SnapshotData; theme: SnapshotTheme }) {
  const c = THEMES[theme];
  const s = STATUS[data.status];
  const stat = (label: string, value: ReactNode) => (
    <div style={{ ...col, gap: 6, width: 240 }}>
      <span style={{ fontSize: 15, color: c.subtle }}>{label}</span>
      <span style={{ fontSize: 22, fontWeight: 500, color: c.strong }}>{value}</span>
    </div>
  );
  const line = (label: string, value: string, color: string = c.strong) => (
    <div style={{ ...row, justifyContent: 'space-between' }}>
      <span style={{ fontSize: 16, color: c.subtle }}>{label}</span>
      <span style={{ fontSize: 16, fontWeight: 500, color }}>{value}</span>
    </div>
  );

  return (
    <div
      style={{
        ...col,
        position: 'relative',
        width: SNAPSHOT_WIDTH,
        height: SNAPSHOT_HEIGHT,
        padding: '36px 44px 26px',
        justifyContent: 'space-between',
        fontFamily: 'Open Sauce One',
        color: c.strong,
        backgroundColor: c.background,
        backgroundImage: c.wash,
      }}
    >
      {/* Header: the brand left, what this is and when it was made right. */}
      <div style={{ ...row, justifyContent: 'space-between' }}>
        <div style={{ ...row, gap: 14 }}>
          {/* biome-ignore lint/a11y/noSvgWithoutTitle: drawn into a PNG by next/og; the image carries its alt text */}
          <svg width={21} height={42} viewBox='0 0 25 50' fill='none'>
            <path fill={c.strong} d={MARK_PATH} />
          </svg>
          {/* biome-ignore lint/a11y/noSvgWithoutTitle: drawn into a PNG by next/og; the image carries its alt text */}
          <svg width={170} height={22} viewBox='0 0 124 16' fill='none'>
            <path fill={c.strong} d={WORDMARK_PATH} />
          </svg>
        </div>
        <div style={{ ...col, alignItems: 'flex-end', gap: 6 }}>
          <span style={{ fontSize: 20, fontWeight: 600, letterSpacing: 0.4 }}>THESIS SNAPSHOT</span>
          <span style={{ fontSize: 13, fontWeight: 500, color: c.subtle }}>{data.madeAt}</span>
        </div>
      </div>

      <div style={{ ...row, alignItems: 'stretch', justifyContent: 'space-between', gap: 40 }}>
        {/* The thesis: project, title, author and the numbers that frame it. */}
        <div style={{ ...col, flex: 1, justifyContent: 'center', gap: 22 }}>
          <div style={{ ...row, gap: 12 }}>
            {data.imageUrl ? (
              // biome-ignore lint/performance/noImgElement: drawn by next/og, not the browser
              <img src={data.imageUrl} width={34} height={34} alt='' style={{ borderRadius: 8 }} />
            ) : (
              // As 01resolved.com's snapshots do for a logo they cannot draw: its first letter.
              <div
                style={{
                  ...row,
                  justifyContent: 'center',
                  width: 34,
                  height: 34,
                  borderRadius: 34,
                  backgroundColor: '#6f7dff',
                  color: '#050505',
                  fontSize: 16,
                  fontWeight: 600,
                }}
              >
                {data.projectName.charAt(0).toUpperCase()}
              </div>
            )}
            <span style={{ fontSize: 22, fontWeight: 500 }}>{data.projectName}</span>
            <span style={{ fontSize: 15, color: c.subtle }}>{data.symbol}</span>
          </div>
          <span style={{ fontSize: 44, fontWeight: 500, lineHeight: 1.15, letterSpacing: -0.5 }}>
            {clip(data.title, 70)}
          </span>
          <div style={{ ...row, gap: 14 }}>
            <div
              style={{
                ...row,
                gap: 8,
                padding: '5px 12px',
                borderRadius: 999,
                border: `1px solid ${c.border}`,
                fontSize: 15,
                fontWeight: 500,
                color: s.color,
              }}
            >
              <div style={{ width: 8, height: 8, borderRadius: 8, backgroundColor: s.color }} />
              {s.label}
            </div>
            <div style={{ ...row, gap: 6, fontSize: 17 }}>
              <span style={{ color: c.subtle }}>by</span>
              <span style={{ fontWeight: 500 }}>{`@${clip(data.handle, 24)}`}</span>
            </div>
          </div>
          <div style={{ ...col, gap: 18, marginTop: 8 }}>
            <div style={{ ...row }}>
              {stat('Posted', data.posted)}
              {stat('Ends', data.ends)}
            </div>
            <div style={{ ...row }}>
              {stat('Past odds', data.pastOdds)}
              {stat(
                'Accuracy',
                data.accuracy ? (
                  <span style={{ color: data.accuracy.tone === 'neutral' ? c.strong : TONE[data.accuracy.tone] }}>
                    {data.accuracy.share}
                  </span>
                ) : (
                  // The page's New caller badge.
                  <div
                    style={{
                      ...row,
                      alignItems: 'center',
                      gap: 6,
                      padding: '2px 10px',
                      borderRadius: 6,
                      border: `1px solid ${c.border}`,
                      fontSize: 17,
                      color: TONE.positive,
                    }}
                  >
                    {/* biome-ignore lint/a11y/noSvgWithoutTitle: decorative, next to its label */}
                    <svg
                      width={18}
                      height={18}
                      viewBox='0 0 24 24'
                      fill='none'
                      stroke={TONE.positive}
                      strokeWidth={2}
                      strokeLinecap='round'
                      strokeLinejoin='round'
                    >
                      <path d='M14 9.536V7a4 4 0 0 1 4-4h1.5a.5.5 0 0 1 .5.5V5a4 4 0 0 1-4 4 4 4 0 0 0-4 4c0 2 1 3 1 5a5 5 0 0 1-1 3' />
                      <path d='M4 9a5 5 0 0 1 8 4 5 5 0 0 1-8-4' />
                      <path d='M5 21h14' />
                    </svg>
                    New caller
                  </div>
                )
              )}
            </div>
          </div>
        </div>

        {/* The call, as 01resolved.com shows a market's result: glowing in the colour of where it stands. */}
        <div
          style={{
            ...col,
            width: 420,
            borderRadius: 14,
            border: `1px solid ${c.border}`,
            backgroundColor: c.card,
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              ...col,
              gap: 8,
              padding: '24px 28px 20px',
              backgroundImage: `radial-gradient(ellipse at 30% 0%, ${s.glow} 0%, transparent 75%)`,
            }}
          >
            <span style={{ fontSize: 18, color: c.subtle }}>{data.call}</span>
            <span
              style={{
                fontSize: 76,
                fontWeight: 500,
                lineHeight: 1,
                letterSpacing: -1.5,
                color: data.status === 'open' ? c.strong : s.color,
              }}
            >
              {data.target}
            </span>
            <span style={{ fontSize: 16, color: c.subtle }}>{`by ${data.ends}, 00:00 UTC`}</span>
          </div>
          <div style={{ ...col, gap: 10, padding: '16px 28px', borderTop: `1px solid ${c.border}` }}>
            {line('Price at posting', data.priceAtPost)}
            {line(data.nowLabel, data.now)}
            {data.fromTarget !== null && line('From target', data.fromTarget)}
          </div>
          <div style={{ ...col, gap: 10, padding: '18px 28px 24px', borderTop: `1px solid ${c.border}` }}>
            <span style={{ fontSize: 15, fontWeight: 500 }}>{`Price since ${data.chartFrom}`}</span>
            {data.chart ? (
              // The page's chart in small: the call's window in brand blue, the target dashed across it.
              // biome-ignore lint/a11y/noSvgWithoutTitle: an image, described by the text around it
              <svg width={CHART.width} height={CHART.height} viewBox={`0 0 ${CHART.width} ${CHART.height}`}>
                <rect
                  x={data.chart.startX}
                  y={0}
                  width={Math.max(data.chart.endX - data.chart.startX, 2)}
                  height={CHART.height}
                  fill={BRAND}
                  fillOpacity={0.1}
                />
                <line x1={data.chart.startX} y1={0} x2={data.chart.startX} y2={CHART.height} stroke={BRAND} />
                <line x1={data.chart.endX} y1={0} x2={data.chart.endX} y2={CHART.height} stroke={BRAND} />
                <path d={data.chart.area} fill={c.strong} fillOpacity={0.06} />
                <path d={data.chart.line} fill='none' stroke={c.strong} strokeWidth={2} strokeLinejoin='round' />
                <line
                  x1={0}
                  y1={data.chart.targetY}
                  x2={CHART.width}
                  y2={data.chart.targetY}
                  stroke={BRAND}
                  strokeWidth={1.5}
                  strokeDasharray='5 4'
                />
                <circle cx={data.chart.postedX} cy={data.chart.postedY} r={4} fill={BRAND} />
              </svg>
            ) : (
              <span style={{ fontSize: 15, color: c.subtle }}>Price history is not available</span>
            )}
            <div style={{ ...row, justifyContent: 'space-between', fontSize: 14, color: c.subtle }}>
              <span>{`Posted ${data.priceAtPost}`}</span>
              <span>{`Target ${data.target}`}</span>
            </div>
          </div>
        </div>
      </div>

      <div style={{ ...row, justifyContent: 'space-between', fontSize: 14, color: c.subtle }}>
        <span>{`${data.projectName} Thesis Snapshot`}</span>
        <span>Signed by the author&apos;s wallet. Scored on the CoinGecko price at 00:00 UTC.</span>
      </div>
    </div>
  );
}
