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
  /** "1D 11H 56M" while open; null once checked. */
  readonly endsIn: string | null;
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
  /** When the call was posted, where the chart's scale changes: "Dec 13". */
  readonly chartPosted: string;
  /** Where it ends: the check date, or today once that has passed. */
  readonly chartTo: string;
  /** When the image was made: "Dec 13, 2026, 03:03 UTC". */
  readonly madeAt: string;
}

/** The chart's box inside the result card. */
export const CHART = { width: 492, height: 150 } as const;

// 01Resolved brand blue, the page chart's call window.
const BRAND = '#546bf5';

// 01resolved.com's chart result colours.
const TONE = { positive: '#31ba7c', negative: '#ff6477' } as const;

// 01resolved.com's snapshot palette and its background overlay.
const THEMES = {
  dark: {
    background: '#050505',
    overlay: 'linear-gradient(180deg, rgba(10,10,10,0.9) 0%, #000000 100%)',
    strong: '#fafafa',
    subtle: '#a3a3a3',
    card: '#000000',
    border: '#171717',
    avatarBorder: '#171717',
  },
  light: {
    background: '#f8f8f6',
    overlay: 'linear-gradient(180deg, #FFFFFF 0%, rgba(255,255,255,0.9) 100%)',
    strong: '#0A0A0A',
    subtle: '#737373',
    card: '#FFFFFF',
    border: '#F5F5F5',
    avatarBorder: '#d4d4d4',
  },
} as const;

// 01resolved.com's proposal badges: Initiated's clock for an open call, Resolved's check once scored.
const BADGE = {
  open: { label: 'Open', color: '#F59E0B', dark: '#92400E', light: '#FDE68A' },
  hit: { label: 'Validated', color: '#737373', dark: '#262626', light: '#E5E5E5' },
  missed: { label: 'Invalidated', color: '#737373', dark: '#262626', light: '#E5E5E5' },
} as const;

const CLOCK =
  'M6.788 0a6.788 6.788 0 1 1-.002 13.576A6.788 6.788 0 0 1 6.788 0m0 1.5a5.288 5.288 0 1 0 0 10.577 5.288 5.288 0 0 0 0-10.577m0 .915a.75.75 0 0 1 .75.75v3.16l2 1a.75.75 0 0 1-.67 1.341L6.451 7.459a.75.75 0 0 1-.415-.67V3.164a.75.75 0 0 1 .75-.75';
const CHECK =
  'M5.731.083a6.8 6.8 0 0 1 4.448.825.75.75 0 0 1-.749 1.3 5.289 5.289 0 0 0-6.933 7.67 5.29 5.29 0 0 0 8.984-.656 5.3 5.3 0 0 0 .488-3.49.75.75 0 0 1 1.47-.3 6.79 6.79 0 0 1-3.93 7.574A6.788 6.788 0 1 1 5.732.083m6.563 1.345a.75.75 0 0 1 1.06 1.061L7.317 8.527a.75.75 0 0 1-1.06 0L4.445 6.716a.75.75 0 0 1 1.06-1.061l1.28 1.28z';

const row: CSSProperties = { display: 'flex', alignItems: 'center' };
const col: CSSProperties = { display: 'flex', flexDirection: 'column' };
const nowrap: CSSProperties = { whiteSpace: 'nowrap' };
const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

export function SnapshotImage({ data, theme }: { data: SnapshotData; theme: SnapshotTheme }) {
  const c = THEMES[theme];
  const b = BADGE[data.status];
  const result = data.status === 'hit' ? TONE.positive : data.status === 'missed' ? TONE.negative : c.strong;
  // Green for a call up, red for a call down, as the page draws it.
  const callColor = data.chart && data.chart.targetY > data.chart.postedY ? TONE.negative : TONE.positive;
  const ch = data.chart;
  const stats: readonly (readonly [string, string, string?])[][] = [
    [
      ['Price at Posting', data.priceAtPost],
      [data.nowLabel, data.now],
      ['To Target', data.fromTarget ?? '—'],
    ],
    [
      ['Past Odds', data.pastOdds],
      data.accuracy
        ? ['Win Rate', data.accuracy.share, data.accuracy.tone === 'neutral' ? undefined : TONE[data.accuracy.tone]]
        : ['Win Rate', 'New caller', TONE.positive],
      ['Author', `@${clip(data.handle, 14)}`],
    ],
  ];

  return (
    <div
      style={{
        ...col,
        position: 'relative',
        width: SNAPSHOT_WIDTH,
        height: SNAPSHOT_HEIGHT,
        padding: '24px 16px 14px',
        fontFamily: 'Open Sauce One',
        color: c.strong,
        backgroundColor: c.background,
      }}
    >
      <div style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundImage: c.overlay }} />

      <div style={{ ...col, position: 'relative', flex: 1, justifyContent: 'space-between' }}>
        {/* 01resolved.com's snapshot header. */}
        <div style={{ ...row, justifyContent: 'space-between', padding: 8 }}>
          <div style={{ ...row, gap: 16 }}>
            {/* biome-ignore lint/a11y/noSvgWithoutTitle: drawn into a PNG by next/og; the image carries its alt text */}
            <svg width={25} height={50} viewBox='0 0 25 50' fill='none'>
              <path fill={c.strong} d={MARK_PATH} />
            </svg>
            {/* biome-ignore lint/a11y/noSvgWithoutTitle: drawn into a PNG by next/og; the image carries its alt text */}
            <svg width={172} height={22} viewBox='0 0 124 16' fill='none'>
              <path fill={c.strong} d={WORDMARK_PATH} />
            </svg>
          </div>
          <div style={{ ...col, alignItems: 'flex-end', gap: 8 }}>
            <span style={{ ...nowrap, fontSize: 20, fontWeight: 600, lineHeight: 1 }}>THESIS SNAPSHOT</span>
            <span style={{ ...nowrap, fontSize: 12, fontWeight: 500, lineHeight: 1, color: c.subtle }}>
              {data.madeAt}
            </span>
          </div>
        </div>

        <div style={{ ...row, alignItems: 'stretch', justifyContent: 'space-between' }}>
          {/* The hero: project, title, status and the figures, as on a proposal snapshot. */}
          <div style={{ ...col, flex: 2, minWidth: 0, justifyContent: 'center', gap: 16 }}>
            <div style={{ ...col, gap: 16, padding: 24 }}>
              <div style={{ ...row, gap: 12 }}>
                <div
                  style={{
                    ...row,
                    justifyContent: 'center',
                    width: 36,
                    height: 36,
                    borderRadius: 8,
                    border: `1px solid ${c.avatarBorder}`,
                    overflow: 'hidden',
                  }}
                >
                  {data.imageUrl ? (
                    // biome-ignore lint/performance/noImgElement: drawn by next/og, not the browser
                    <img src={data.imageUrl} width={36} height={36} alt='' style={{ objectFit: 'contain' }} />
                  ) : (
                    <div
                      style={{
                        ...row,
                        justifyContent: 'center',
                        width: 28,
                        height: 28,
                        borderRadius: 6,
                        backgroundColor: '#6f7dff',
                        color: '#050505',
                        fontSize: 16,
                        fontWeight: 700,
                      }}
                    >
                      {data.projectName.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>
                <div style={{ ...row, gap: 8 }}>
                  <span style={{ ...nowrap, fontSize: 20, fontWeight: 600, lineHeight: 1 }}>{data.projectName}</span>
                  <span style={{ ...nowrap, fontSize: 16, fontWeight: 500, lineHeight: 1, color: c.subtle }}>
                    {clip(data.symbol, 10)}
                  </span>
                </div>
              </div>
              <span style={{ fontSize: 36, fontWeight: 600, lineHeight: 1.25 }}>{clip(data.title, 64)}</span>
              <div style={{ ...row, gap: 12 }}>
                <div
                  style={{
                    ...row,
                    ...nowrap,
                    gap: 6,
                    padding: '3px 8px',
                    borderRadius: 8,
                    border: `1px solid ${theme === 'dark' ? b.dark : b.light}`,
                    fontSize: 16,
                    fontWeight: 500,
                    lineHeight: 1,
                    color: b.color,
                  }}
                >
                  {/* biome-ignore lint/a11y/noSvgWithoutTitle: decorative, next to its label */}
                  <svg width={14} height={14} viewBox='0 0 14 14' fill='none'>
                    <path fill={b.color} d={data.status === 'open' ? CLOCK : CHECK} />
                  </svg>
                  {b.label}
                </div>
                {data.endsIn && (
                  <div style={{ ...row, gap: 12 }}>
                    <span style={{ ...nowrap, fontSize: 16, fontWeight: 500, color: c.subtle }}>Ends in</span>
                    <span style={{ ...nowrap, fontSize: 16, fontWeight: 600 }}>{data.endsIn}</span>
                  </div>
                )}
              </div>
            </div>

            <div style={{ ...col, gap: 20, padding: 24 }}>
              {stats.map((line) => (
                <div key={line[0]?.[0]} style={{ display: 'flex', gap: 12 }}>
                  {line.map(([label, value, color]) => (
                    <div key={label} style={{ ...col, gap: 8, width: 150 }}>
                      <span style={{ ...nowrap, fontSize: 14, lineHeight: 1, color: c.subtle }}>{label}</span>
                      <span
                        style={{ ...nowrap, fontSize: 18, fontWeight: 500, lineHeight: 1, color: color ?? c.strong }}
                      >
                        {value}
                      </span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>

          {/* The result card: the call, then the price against it. */}
          <div
            style={{
              ...col,
              justifyContent: 'center',
              width: 540,
              flexShrink: 0,
              borderRadius: 8,
              border: `1px solid ${c.border}`,
              backgroundColor: c.card,
              overflow: 'hidden',
            }}
          >
            <div style={{ ...col, gap: 8, padding: 24 }}>
              <span style={{ ...nowrap, fontSize: 24, fontWeight: 500, lineHeight: 1, color: c.subtle }}>
                {data.call}
              </span>
              <span style={{ ...nowrap, fontSize: 68, fontWeight: 600, lineHeight: 1, color: result }}>
                {data.target}
              </span>
              <span style={{ ...nowrap, fontSize: 16, fontWeight: 500, lineHeight: 1, color: c.subtle }}>
                {`by ${data.ends}`}
              </span>
            </div>
            <div style={{ display: 'flex', height: 1, width: '100%', backgroundColor: c.border }} />
            <div style={{ ...col, gap: 12, padding: 24 }}>
              {ch ? (
                // The page chart in small: the call's window shaded, the target dashed.
                <div style={{ display: 'flex', position: 'relative', width: CHART.width, height: CHART.height }}>
                  {/* biome-ignore lint/a11y/noSvgWithoutTitle: an image, described by the card around it */}
                  <svg width={CHART.width} height={CHART.height} viewBox={`0 0 ${CHART.width} ${CHART.height}`}>
                    <defs>
                      <linearGradient id='fade' x1='0' y1='0' x2='0' y2='1'>
                        <stop offset='0%' stopColor={BRAND} stopOpacity={0.25} />
                        <stop offset='100%' stopColor={BRAND} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <rect
                      x={ch.startX}
                      y={0}
                      width={Math.max(ch.endX - ch.startX, 2)}
                      height={CHART.height}
                      fill={BRAND}
                      fillOpacity={0.08}
                    />
                    <path d={ch.area} fill='url(#fade)' />
                    <path d={ch.line} fill='none' stroke={BRAND} strokeWidth={2} strokeLinejoin='round' />
                    {/* The call, as the page draws it: from the price at posting to the target on the check date. */}
                    <line
                      x1={ch.postedX}
                      y1={ch.postedY}
                      x2={ch.endX}
                      y2={ch.targetY}
                      stroke={callColor}
                      strokeWidth={2}
                      strokeDasharray='5 4'
                    />
                    <circle cx={ch.endX - 5} cy={ch.targetY} r={4} fill={c.card} stroke={callColor} strokeWidth={2} />
                    <circle cx={ch.postedX} cy={ch.postedY} r={4} fill={c.card} stroke={callColor} strokeWidth={2} />
                    <circle cx={ch.lastX} cy={ch.lastY} r={4} fill={BRAND} />
                  </svg>
                  <div
                    style={{
                      ...nowrap,
                      display: 'flex',
                      position: 'absolute',
                      right: 0,
                      top: ch.targetY > 34 ? ch.targetY - 34 : ch.targetY + 12,
                      padding: '3px 8px',
                      borderRadius: 4,
                      backgroundColor: callColor,
                      color: '#ffffff',
                      fontSize: 14,
                      fontWeight: 600,
                      lineHeight: 1,
                    }}
                  >
                    {`Target ${data.target}`}
                  </div>
                </div>
              ) : (
                <span style={{ fontSize: 16, color: c.subtle }}>No price history</span>
              )}
              {ch && (
                <div
                  style={{
                    display: 'flex',
                    position: 'relative',
                    height: 14,
                    fontSize: 14,
                    lineHeight: 1,
                    color: c.subtle,
                  }}
                >
                  <span style={{ position: 'absolute', left: 0 }}>{data.chartFrom}</span>
                  <span style={{ position: 'absolute', left: ch.startX - 23 }}>{data.chartPosted}</span>
                  <span style={{ position: 'absolute', right: 0 }}>{data.chartTo}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        <span style={{ ...nowrap, fontSize: 14, lineHeight: 1, color: c.subtle }}>
          {`${clip(data.projectName, 40)} Thesis Snapshot`}
        </span>
      </div>
    </div>
  );
}
