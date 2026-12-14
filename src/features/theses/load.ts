// Server-side page data. One project load per request, shared by the layout and the page.

import { notFound } from 'next/navigation';
import { cache } from 'react';
import sharp from 'sharp';
import { requiredMove } from '@/lib/calls';
import { countdown, DAY_MS, dayOf, dayStartMs, daysBetween } from '@/lib/days';
import { db } from '@/lib/db';
import { withScores } from '@/lib/ledger';
import { replayWindows } from '@/lib/replay';
import { marketData, projectData } from '@/lib/services';
import { sparkline } from '@/lib/sparkline';
import { getThesis, hitRecords, type Thesis } from '@/lib/theses';
import type { ChartData, ChartPoint } from './CallChart';
import { conditionText, date, pct, share, stamp, target as targetText, usd } from './format';
import { CHART, type SnapshotData } from './SnapshotImage';
import { accuracyTone } from './ui';

export const loadProject = cache(async (slug: string) => {
  const project = await projectData().project(slug);
  if (!project) notFound();
  const spot = await marketData()
    .spotPrice(project.mint)
    .catch(() => null);
  return { project, spot };
});

/** One thesis, read once per request however many parts of the page ask for it. */
export const thesisById = cache((id: string) => getThesis(db(), id));

/** Scores any thesis that has come due, then returns them all. */
export const scored = (theses: readonly Thesis[]) =>
  withScores(theses, { db: db(), market: marketData(), nowMs: Date.now() });

/**
 * Daily 00:00 UTC prices, the 01Resolved NAV/AS history and its forecast as chart points, plus the
 * live price as the last point, and the project's decision markets.
 */
export async function chartPoints(slug: string, mint: string, live: number | null): Promise<ChartData> {
  const [prices, nav] = await Promise.all([
    marketData().dailyPrices(mint),
    projectData()
      .navChart(slug)
      .catch(() => ({ history: [], projected: [], markets: [] })),
  ]);
  const points: ChartPoint[] = [
    ...prices.map((p) => ({ t: dayStartMs(p.day), price: p.usd })),
    ...nav.history.map((h) => ({
      t: Date.parse(h.at),
      nav: h.navAsUsd,
      treasury: h.treasuryUsd,
      adjSupply: h.adjSupply,
    })),
    ...nav.projected.map((p) => ({ t: Date.parse(p.at), projNav: p.navAsUsd })),
  ];
  if (live !== null) points.push({ t: Date.now(), price: live });
  return { points: points.sort((a, b) => a.t - b.t), markets: nav.markets };
}

/**
 * The project logo as a small PNG data URL, so the snapshot never fails on a slow or missing image.
 * next/og draws PNG and JPEG only, and project logos are often WebP or SVG.
 */
async function inlineImage(url: string | null): Promise<string | null> {
  if (!url) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(3000) });
    if (!res.ok || !(res.headers.get('content-type') ?? '').startsWith('image/')) return null;
    const png = await sharp(Buffer.from(await res.arrayBuffer()))
      .resize(96, 96, { fit: 'cover' })
      .png()
      .toBuffer();
    return `data:image/png;base64,${png.toString('base64')}`;
  } catch {
    return null;
  }
}

/** What a thesis snapshot shows, or null when the thesis is not on this project. Only today's price is live. */
export async function snapshotData(slug: string, id: string): Promise<SnapshotData | null> {
  const found = await getThesis(db(), id);
  if (!found || found.projectSlug !== slug) return null;
  const { project, spot } = await loadProject(slug);
  const [[t], prices, records, imageUrl] = await Promise.all([
    scored([found]),
    marketData().dailyPrices(found.mint),
    hitRecords(db(), [found.wallet]),
    inlineImage(project.imageUrl),
  ]);
  if (!t) return null;

  const goal = Number(t.targetUsd);
  const now = t.result ? t.result.priceAtCheck : (spot?.usd ?? null);
  const horizon = daysBetween(dayOf(Date.parse(t.postedAt)), t.checkDate);
  const replay = replayWindows(prices, t.condition, goal / t.priceAtPost, horizon);
  const record = records.get(t.wallet);
  // The chart shows twice the call's length before posting, two weeks at least, then the call to its check date.
  const postedMs = Date.parse(t.postedAt);
  const endMs = dayStartMs(t.checkDate);
  const nowMs = t.result ? endMs : Date.now();
  const chartFrom = dayStartMs(dayOf(postedMs)) - Math.max(14, 2 * horizon) * DAY_MS;
  return {
    projectName: project.name,
    symbol: t.symbol,
    imageUrl,
    title: t.title,
    status: t.result ? t.result.result : 'open',
    handle: t.handle,
    accuracy: record?.checked
      ? { share: share(record.hits / record.checked), tone: accuracyTone(record.hits, record.checked) }
      : null,
    call: `${t.symbol} ${conditionText(t.condition)}`,
    target: targetText(t.targetUsd),
    ends: date(t.checkDate),
    endsIn: t.result ? null : countdown(endMs, Date.now()),
    posted: date(t.postedAt),
    priceAtPost: usd(t.priceAtPost),
    nowLabel: t.result ? 'Scored at' : 'Today',
    now: now === null ? '—' : usd(now),
    fromTarget: t.result || now === null ? null : pct(requiredMove(now, goal), true),
    pastOdds: replay.windows === 0 ? '—' : share(replay.hits / replay.windows),
    chart: sparkline(
      [...prices.map((p) => ({ t: dayStartMs(p.day), usd: p.usd })), ...(now === null ? [] : [{ t: nowMs, usd: now }])],
      { from: chartFrom, to: Math.max(endMs, nowMs), startMs: postedMs, endMs },
      { target: goal, posted: t.priceAtPost },
      CHART
    ),
    chartFrom: date(new Date(chartFrom).toISOString()).replace(/, \d{4}$/, ''),
    chartPosted: date(t.postedAt).replace(/, \d{4}$/, ''),
    chartTo: date(new Date(Math.max(endMs, nowMs)).toISOString()).replace(/, \d{4}$/, ''),
    madeAt: stamp(new Date().toISOString()),
  };
}
