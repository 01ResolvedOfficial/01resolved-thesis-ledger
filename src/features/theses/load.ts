// Server-side page data. One project load per request, shared by the layout and the page.

import { notFound } from 'next/navigation';
import { cache } from 'react';
import { dayStartMs } from '@/lib/days';
import { db } from '@/lib/db';
import { withScores } from '@/lib/ledger';
import { marketData, projectData } from '@/lib/services';
import type { Thesis } from '@/lib/theses';
import type { ChartData, ChartPoint } from './CallChart';

export const loadProject = cache(async (slug: string) => {
  const project = await projectData().project(slug);
  if (!project) notFound();
  const spot = await marketData()
    .spotPrice(project.mint)
    .catch(() => null);
  return { project, spot };
});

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
