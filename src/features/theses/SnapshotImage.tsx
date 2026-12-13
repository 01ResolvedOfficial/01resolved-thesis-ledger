// The thesis snapshot: a 1200x630 image drawn by next/og, laid out like 01resolved.com's decision market
// snapshot. Inline styles only, and every box with more than one child is a flex box, as the renderer needs.

import type { CSSProperties } from 'react';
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
export const CHART = { width: 524, height: 300 } as const;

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
  open: { label: 'Open', color: '#f59e0b' },
  hit: { label: 'Hit', color: '#06c384' },
  missed: { label: 'Missed', color: '#e87070' },
} as const;

const row: CSSProperties = { display: 'flex', alignItems: 'center' };
const col: CSSProperties = { display: 'flex', flexDirection: 'column' };
const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

export function SnapshotImage({ data, theme }: { data: SnapshotData; theme: SnapshotTheme }) {
  const c = THEMES[theme];
  const s = STATUS[data.status];
  const pill: CSSProperties = {
    ...row,
    gap: 7,
    padding: '5px 12px',
    borderRadius: 999,
    border: `1px solid ${c.border}`,
    fontSize: 15,
    fontWeight: 500,
  };
  const figure = (label: string, value: string, color: string = c.strong) => (
    <div style={{ ...col, gap: 6, flex: 1 }}>
      <span style={{ fontSize: 14, color: c.subtle }}>{label}</span>
      <span style={{ fontSize: 24, fontWeight: 500, color }}>{value}</span>
    </div>
  );
  const ch = data.chart;
  // Where the target sits, so its label rides on the dashed line.
  const targetTop = ch ? Math.min(Math.max(ch.targetY - 30, 0), CHART.height - 26) : 0;

  return (
    <div
      style={{
        ...col,
        width: SNAPSHOT_WIDTH,
        height: SNAPSHOT_HEIGHT,
        padding: '34px 44px 28px',
        justifyContent: 'space-between',
        fontFamily: 'Open Sauce One',
        color: c.strong,
        backgroundColor: c.background,
        backgroundImage: c.wash,
      }}
    >
      {/* Header: the brand left, what this is and when it was made right. */}
      <div style={{ ...row, justifyContent: 'space-between' }}>
        <div style={{ ...row, gap: 12 }}>
          {/* biome-ignore lint/a11y/noSvgWithoutTitle: drawn into a PNG by next/og; the image carries its alt text */}
          <svg width={18} height={36} viewBox='0 0 25 50' fill='none'>
            <path fill={c.strong} d={MARK_PATH} />
          </svg>
          {/* biome-ignore lint/a11y/noSvgWithoutTitle: drawn into a PNG by next/og; the image carries its alt text */}
          <svg width={148} height={19} viewBox='0 0 124 16' fill='none'>
            <path fill={c.strong} d={WORDMARK_PATH} />
          </svg>
        </div>
        <div style={{ ...col, alignItems: 'flex-end', gap: 4 }}>
          <span style={{ fontSize: 17, fontWeight: 600, letterSpacing: 0.4 }}>THESIS SNAPSHOT</span>
          <span style={{ fontSize: 13, color: c.subtle }}>{data.madeAt}</span>
        </div>
      </div>

      <div style={{ ...row, alignItems: 'stretch', gap: 40 }}>
        {/* The thesis: who called what, and where it stands. */}
        <div style={{ ...col, width: 520, justifyContent: 'space-between' }}>
          <div style={{ ...col, gap: 14 }}>
            <div style={{ ...row, gap: 10 }}>
              {data.imageUrl ? (
                // biome-ignore lint/performance/noImgElement: drawn by next/og, not the browser
                <img src={data.imageUrl} width={32} height={32} alt='' style={{ borderRadius: 8 }} />
              ) : (
                // As 01resolved.com's snapshots do for a logo they cannot draw: its first letter.
                <div
                  style={{
                    ...row,
                    justifyContent: 'center',
                    width: 32,
                    height: 32,
                    borderRadius: 8,
                    backgroundColor: BRAND,
                    color: '#ffffff',
                    fontSize: 16,
                    fontWeight: 600,
                  }}
                >
                  {data.projectName.charAt(0).toUpperCase()}
                </div>
              )}
              <span style={{ fontSize: 20, fontWeight: 500 }}>{data.projectName}</span>
              <span
                style={{
                  fontSize: 13,
                  fontWeight: 500,
                  color: c.subtle,
                  padding: '3px 8px',
                  borderRadius: 6,
                  border: `1px solid ${c.border}`,
                }}
              >
                {data.symbol}
              </span>
            </div>
            <span style={{ fontSize: 40, fontWeight: 500, lineHeight: 1.12, letterSpacing: -0.5 }}>
              {clip(data.title, 56)}
            </span>
            <div style={{ ...row, gap: 12 }}>
              <div style={{ ...pill, color: s.color }}>
                <div style={{ width: 8, height: 8, borderRadius: 8, backgroundColor: s.color }} />
                {s.label}
              </div>
              <span style={{ fontSize: 17, color: c.subtle }}>by</span>
              <span style={{ fontSize: 17, fontWeight: 500, marginLeft: -6 }}>{`@${clip(data.handle, 20)}`}</span>
              {data.accuracy ? (
                <div style={{ ...pill, color: c.subtle }}>
                  Accuracy
                  <span style={{ color: data.accuracy.tone === 'neutral' ? c.strong : TONE[data.accuracy.tone] }}>
                    {data.accuracy.share}
                  </span>
                </div>
              ) : (
                // The page's New caller badge.
                <div style={{ ...pill, borderRadius: 6, color: TONE.positive }}>
                  {/* biome-ignore lint/a11y/noSvgWithoutTitle: decorative, next to its label */}
                  <svg
                    width={16}
                    height={16}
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
              )}
            </div>
          </div>

          {/* The call itself, as one sentence with the target in large. */}
          <div style={{ ...col, gap: 4 }}>
            <span style={{ fontSize: 18, color: c.subtle }}>{data.call}</span>
            <div style={{ ...row, alignItems: 'baseline', gap: 14 }}>
              <span
                style={{
                  fontSize: 60,
                  fontWeight: 500,
                  lineHeight: 1,
                  letterSpacing: -1.5,
                  color: data.status === 'open' ? c.strong : s.color,
                }}
              >
                {data.target}
              </span>
              <span style={{ fontSize: 20, color: c.subtle }}>{`by ${data.ends}`}</span>
            </div>
          </div>

          <div style={{ ...row, gap: 16, paddingTop: 18, borderTop: `1px solid ${c.border}` }}>
            {figure('Posted at', data.priceAtPost)}
            {figure(data.nowLabel, data.now)}
            {data.fromTarget !== null && figure('To target', data.fromTarget)}
            {figure('Past odds', data.pastOdds)}
          </div>
        </div>

        {/* The price, with the call's window shaded and the target dashed across it. */}
        <div
          style={{
            ...col,
            flex: 1,
            gap: 14,
            padding: 22,
            borderRadius: 16,
            border: `1px solid ${c.border}`,
            backgroundColor: c.card,
          }}
        >
          <span style={{ fontSize: 15, color: c.subtle }}>{`${data.symbol} price since ${data.chartFrom}`}</span>
          {ch ? (
            <div style={{ display: 'flex', position: 'relative', width: CHART.width, height: CHART.height }}>
              {/* biome-ignore lint/a11y/noSvgWithoutTitle: an image, described by the labels around it */}
              <svg width={CHART.width} height={CHART.height} viewBox={`0 0 ${CHART.width} ${CHART.height}`}>
                <defs>
                  <linearGradient id='fade' x1='0' y1='0' x2='0' y2='1'>
                    <stop offset='0%' stopColor={BRAND} stopOpacity={0.28} />
                    <stop offset='100%' stopColor={BRAND} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <rect
                  x={ch.startX}
                  y={0}
                  width={Math.max(ch.endX - ch.startX, 2)}
                  height={CHART.height}
                  fill={c.strong}
                  fillOpacity={0.04}
                />
                <line x1={ch.startX} y1={0} x2={ch.startX} y2={CHART.height} stroke={c.border} strokeWidth={1.5} />
                <line x1={ch.endX} y1={0} x2={ch.endX} y2={CHART.height} stroke={c.border} strokeWidth={1.5} />
                <path d={ch.area} fill='url(#fade)' />
                <path d={ch.line} fill='none' stroke={BRAND} strokeWidth={2.5} strokeLinejoin='round' />
                <line
                  x1={0}
                  y1={ch.targetY}
                  x2={CHART.width}
                  y2={ch.targetY}
                  stroke={TONE.positive}
                  strokeWidth={1.5}
                  strokeDasharray='6 5'
                />
                <circle cx={ch.postedX} cy={ch.postedY} r={5} fill={c.card} stroke={BRAND} strokeWidth={2.5} />
                <circle cx={ch.lastX} cy={ch.lastY} r={5} fill={BRAND} />
              </svg>
              <div
                style={{
                  ...row,
                  position: 'absolute',
                  right: 0,
                  top: targetTop,
                  padding: '3px 8px',
                  borderRadius: 6,
                  backgroundColor: TONE.positive,
                  color: '#ffffff',
                  fontSize: 13,
                  fontWeight: 600,
                }}
              >
                {`Target ${data.target}`}
              </div>
              {/* Today's price beside its dot, and Posted at its own when the two are apart. */}
              <div
                style={{
                  ...row,
                  position: 'absolute',
                  left: Math.min(ch.lastX + 10, CHART.width - 84),
                  top: Math.min(Math.max(ch.lastY - 12, 0), CHART.height - 24),
                  padding: '3px 8px',
                  borderRadius: 6,
                  backgroundColor: BRAND,
                  color: '#ffffff',
                  fontSize: 13,
                  fontWeight: 600,
                }}
              >
                {data.now}
              </div>
              {ch.lastX - ch.postedX > 90 && (
                <div
                  style={{
                    position: 'absolute',
                    left: Math.max(ch.postedX - 24, 0),
                    top: ch.postedY > 40 ? ch.postedY - 30 : ch.postedY + 12,
                    fontSize: 13,
                    color: c.subtle,
                  }}
                >
                  Posted
                </div>
              )}
            </div>
          ) : (
            <div style={{ ...row, flex: 1, justifyContent: 'center', fontSize: 15, color: c.subtle }}>
              Price history is not available
            </div>
          )}
        </div>
      </div>

      <div style={{ ...row, justifyContent: 'space-between', fontSize: 13, color: c.subtle }}>
        <span>{`${data.projectName} on 01Resolved`}</span>
        <span>Signed by the author&apos;s wallet. Scored on the CoinGecko price at 00:00 UTC.</span>
      </div>
    </div>
  );
}
