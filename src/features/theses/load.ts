// Server-side page data. One project load per request, shared by the layout and the page.

import { notFound } from 'next/navigation';
import { cache } from 'react';
import { dayStartMs } from '@/lib/days';
import { db } from '@/lib/db';
import { withScores } from '@/lib/ledger';
import { marketData, projectData } from '@/lib/services';
import type { Thesis } from '@/lib/theses';
import type { ChartPoint } from './CallChart';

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

/** Daily 00:00 UTC prices and the 01Resolved NAV/AS history as chart points, plus the live price as the last point. */
export async function chartPoints(slug: string, mint: string, live: number | null): Promise<ChartPoint[]> {
  const [prices, history] = await Promise.all([
    marketData().dailyPrices(mint),
    projectData()
      .history(slug)
      .catch(() => []),
  ]);
  const points: ChartPoint[] = [
    ...prices.map((p) => ({ t: dayStartMs(p.day), price: p.usd })),
    ...history.map((h) => ({ t: Date.parse(h.at), nav: h.navAsUsd })),
  ];
  if (live !== null) points.push({ t: Date.now(), price: live });
  return points.sort((a, b) => a.t - b.t);
}
