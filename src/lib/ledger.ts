// Publishing and scoring. Publishing verifies the wallet's ed25519 signature
// over a message the server rebuilds itself, then stores a position snapshot
// the server fetched, never one the client sent.

import type pg from 'pg';
import { z } from 'zod';
import type { MarketDataAdapter } from '@/adapters/market-data';
import type { ProjectDataAdapter } from '@/adapters/project-data';
import { isWalletAddress, verifyWalletSignature } from '@/adapters/solana';
import { canonicalMessage, isDue, latestCheckDate, normalizeUsd, type SignedCall, score } from '@/lib/calls';
import { dayOf } from '@/lib/days';
import { type FigureSnapshot, freezeFigures } from '@/lib/figures';
import { type Position, position } from '@/lib/pnl';
import { HandleTakenError, insertResult, insertThesis, type Thesis } from '@/lib/theses';
import { variableIds } from '@/lib/thesis-text';

export class PublishError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message);
  }
}

/** How far a signed `postedAt` may be from the server clock. */
export const MAX_CLOCK_SKEW_MS = 5 * 60_000;

export const publishRequest = z.object({
  projectSlug: z.string().regex(/^[a-z0-9.-]{1,64}$/),
  proposalKey: z.string().min(32).max(44).nullable(),
  condition: z.enum(['at_or_above', 'at_or_below']),
  targetUsd: z.string().max(32),
  checkDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  title: z
    .string()
    .trim()
    .min(1)
    .max(120)
    .regex(/^[^\n\r]*$/),
  body: z.string().trim().min(1).max(4000),
  handle: z.string().regex(/^[a-z0-9_]{2,20}$/),
  wallet: z.string().refine(isWalletAddress, 'not a Solana address'),
  postedAt: z.iso.datetime({ precision: 3 }),
  signature: z.string().min(80).max(100),
});

interface Deps {
  readonly db: pg.Pool;
  readonly market: MarketDataAdapter;
  readonly projects: ProjectDataAdapter;
  readonly nowMs: number;
}

export async function livePosition(
  deps: Pick<Deps, 'market' | 'projects'>,
  wallet: string,
  slug: string,
  mint: string
): Promise<{ position: Position; priceUsd: number }> {
  const [spot, holding, swaps, ico] = await Promise.all([
    deps.market.spotPrice(mint),
    deps.market.walletBalance(wallet, mint),
    deps.market.walletSwapTotals(wallet, mint),
    deps.projects.icoAllocation(wallet, slug),
  ]);
  return { priceUsd: spot.usd, position: position({ holding, priceUsd: spot.usd, swaps, ico }) };
}

export async function publish(input: unknown, deps: Deps): Promise<string> {
  const parsed = publishRequest.safeParse(input);
  if (!parsed.success) throw new PublishError(400, parsed.error.issues[0]?.message ?? 'invalid request');
  const req = parsed.data;

  let targetUsd: string;
  try {
    targetUsd = normalizeUsd(req.targetUsd);
  } catch (err) {
    throw new PublishError(400, (err as Error).message);
  }
  if (targetUsd !== req.targetUsd) throw new PublishError(400, 'target is not in canonical form');
  if (req.checkDate <= dayOf(deps.nowMs)) throw new PublishError(400, 'check date must be after today (UTC)');
  if (req.checkDate > latestCheckDate(dayOf(deps.nowMs))) {
    throw new PublishError(400, 'check date must be within a year of today (UTC)');
  }
  if (Math.abs(Date.parse(req.postedAt) - deps.nowMs) > MAX_CLOCK_SKEW_MS) {
    throw new PublishError(400, 'signature is too old or from the future, sign again');
  }

  const project = await deps.projects.project(req.projectSlug);
  if (!project) throw new PublishError(404, 'unknown project');
  let proposal: SignedCall['proposal'] = null;
  if (req.proposalKey) {
    const found = (await deps.projects.proposals(req.projectSlug)).find((p) => p.publicKey === req.proposalKey);
    if (!found) throw new PublishError(404, 'unknown proposal');
    proposal = { publicKey: found.publicKey, title: found.title };
  }

  const call: SignedCall = {
    projectSlug: project.slug,
    symbol: project.symbol,
    mint: project.mint,
    proposal,
    condition: req.condition,
    targetUsd,
    checkDate: req.checkDate,
    title: req.title,
    body: req.body,
    handle: req.handle,
    wallet: req.wallet,
    postedAt: req.postedAt,
  };
  const message = await canonicalMessage(call);
  if (!(await verifyWalletSignature(req.wallet, message, req.signature))) {
    throw new PublishError(401, 'signature does not match this call and wallet');
  }

  const [{ position: p, priceUsd }, figures] = await Promise.all([
    livePosition(deps, req.wallet, project.slug, project.mint),
    citedFigures(deps, req.body, project.slug, project.mint),
  ]);
  try {
    return await insertThesis(deps.db, {
      ...call,
      message,
      signature: req.signature,
      priceAtPost: priceUsd,
      holdingAtPost: p.holding,
      costKnownAtPost: p.costKnown,
      avgBuyAtPost: p.avgBuyUsd,
      figures,
    });
  } catch (err) {
    if (err instanceof HandleTakenError) throw new PublishError(409, err.message);
    if ((err as { code?: string }).code === '23505') throw new PublishError(409, 'this signature was already used');
    throw err;
  }
}

/** Fetches the figures the body cites now, so the stored values are the server's, never the author's. */
async function citedFigures(
  deps: Pick<Deps, 'projects' | 'nowMs'>,
  body: string,
  slug: string,
  mint: string
): Promise<FigureSnapshot | null> {
  if (variableIds(body).length === 0) return null;
  const frozen = freezeFigures(body, await deps.projects.figures(slug, mint, dayOf(deps.nowMs)));
  if ('missing' in frozen) {
    throw new PublishError(400, `these figures are not available right now: ${frozen.missing.join(', ')}`);
  }
  return { at: new Date(deps.nowMs).toISOString(), values: frozen.values };
}

/** Scores every thesis whose check date has passed and whose 00:00 UTC price is out. Stored once, then read back. */
export async function withScores(
  theses: readonly Thesis[],
  deps: Pick<Deps, 'db' | 'market' | 'nowMs'>
): Promise<Thesis[]> {
  return Promise.all(
    theses.map(async (t) => {
      if (t.result || !isDue(t.checkDate, deps.nowMs)) return t;
      const price = await deps.market.priceAtUtcMidnight(t.mint, t.checkDate);
      if (price === null) return t;
      const result = score(t.condition, Number(t.targetUsd), price);
      await insertResult(deps.db, t.id, price, result);
      return { ...t, result: { result, priceAtCheck: price, scoredAt: new Date(deps.nowMs).toISOString() } };
    })
  );
}
