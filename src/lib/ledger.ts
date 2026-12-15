// Publishing and scoring. Publishing verifies the wallet's ed25519 signature
// over a message the server rebuilds itself, then stores a position snapshot
// the server fetched, never one the client sent.

import type pg from 'pg';
import { z } from 'zod';
import type { MarketDataAdapter } from '@/adapters/market-data';
import type { Figure, ProjectDataAdapter } from '@/adapters/project-data';
import { isWalletAddress, verifyWalletSignature } from '@/adapters/solana';
import { canonicalMessage, isDue, latestCheckDate, normalizeUsd, type SignedCall, score } from '@/lib/calls';
import { dayOf } from '@/lib/days';
import { PublishError } from '@/lib/errors';
import {
  byGroup,
  callFigures,
  type FigureSnapshot,
  freezeFigures,
  premiumHistoryFigures,
  priceHistoryFigures,
} from '@/lib/figures';
import { MAX_IMAGE_BYTES, MAX_IMAGES, sha256HexBytes, sniffImage } from '@/lib/images';
import { type Position, position } from '@/lib/pnl';
import { hashSubject, rateLimit } from '@/lib/rate-limit';
import {
  HandleTakenError,
  insertResult,
  insertThesis,
  type StoredImage,
  signatureUsed,
  type Thesis,
} from '@/lib/theses';
import { imageHashes, variableIds } from '@/lib/thesis-text';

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
  /** Absent when the post is authorized by a verified 01Resolved sign-in instead of a wallet signature. */
  signature: z.string().min(80).max(100).optional(),
  /** Base64 bytes of the images the body cites. */
  images: z
    .array(z.string().max(Math.ceil((MAX_IMAGE_BYTES * 4) / 3) + 4))
    .max(MAX_IMAGES)
    .default([]),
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
  // Lifetime totals are exact until the wallet sells. After a sell, an all-time average would keep
  // tokens bought and sold long ago in a new buy's cost, so replay the swaps in order instead.
  const trades = swaps && swaps.soldAmount > 0 ? await allTrades(deps.market, wallet, mint).catch(() => null) : null;
  return { priceUsd: spot.usd, position: position({ holding, priceUsd: spot.usd, swaps, ico, trades }) };
}

/**
 * Every figure a thesis can cite: 01Resolved's metrics, plus figures from CoinGecko's daily price history
 * and 01Resolved's NAV history. A history that fails to load leaves its figures out, never guessed.
 */
export async function availableFigures(
  deps: Pick<Deps, 'market' | 'projects'>,
  slug: string,
  mint: string,
  today: string
): Promise<Figure[]> {
  const [metrics, prices, spot, nav] = await Promise.all([
    deps.projects.figures(slug, mint, today),
    deps.market.dailyPrices(mint).catch(() => []),
    deps.market.spotPrice(mint).catch(() => null),
    deps.projects.navChart(slug).catch(() => null),
  ]);
  return byGroup([
    ...metrics,
    ...priceHistoryFigures(prices, spot?.usd ?? null),
    ...premiumHistoryFigures(nav?.history ?? [], today),
  ]);
}

/** Every swap since the token's first CoinGecko price. */
async function allTrades(market: Pick<Deps, 'market'>['market'], wallet: string, mint: string) {
  const prices = await market.dailyPrices(mint);
  return market.walletTrades(wallet, mint, prices[0]?.day ?? dayOf(Date.now()));
}

/**
 * `account` is the 01Resolved user the server verified from the sign-in token, when there is one.
 * A post without a wallet signature is only accepted for that account's own linked wallet.
 */
export async function publish(input: unknown, deps: Deps, account?: { wallet: string } | null): Promise<string> {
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
  if (req.signature) {
    if (!(await verifyWalletSignature(req.wallet, message, req.signature))) {
      throw new PublishError(401, 'signature does not match this call and wallet');
    }
    // A copied public signature must not spend the wallet owner's publish allowance.
    if (await signatureUsed(deps.db, req.signature)) throw new PublishError(409, 'this signature was already used');
  } else if (!account || account.wallet !== req.wallet) {
    throw new PublishError(401, 'connect this wallet or sign in to the 01Resolved account it is linked to');
  }
  await rateLimit(deps.db, hashSubject(req.wallet), 'publishWallet', deps.nowMs);

  const images = await citedImages(req.body, req.images);
  const cites = variableIds(req.body).length > 0;
  const [{ position: p, priceUsd }, available] = await Promise.all([
    livePosition(deps, req.wallet, project.slug, project.mint),
    cites ? availableFigures(deps, project.slug, project.mint, dayOf(deps.nowMs)) : [],
  ]);
  const figures = cites ? citedFigures(deps.nowMs, req.body, [...callFigures(call, priceUsd), ...available]) : null;
  try {
    return await insertThesis(
      deps.db,
      {
        ...call,
        message,
        signature: req.signature ?? null,
        priceAtPost: priceUsd,
        holdingAtPost: p.holding,
        costKnownAtPost: p.costKnown,
        avgBuyAtPost: p.avgBuyUsd,
        figures,
      },
      images
    );
  } catch (err) {
    if (err instanceof HandleTakenError) throw new PublishError(409, err.message);
    if ((err as { code?: string }).code === '23505') throw new PublishError(409, 'this signature was already used');
    throw err;
  }
}

/** Checks each uploaded image by its bytes and keeps the ones the body cites; every cited one must be there. */
async function citedImages(body: string, uploads: readonly string[]): Promise<StoredImage[]> {
  const cited = imageHashes(body);
  if (cited.length > MAX_IMAGES) throw new PublishError(400, `a thesis can show up to ${MAX_IMAGES} images`);
  const byHash = new Map<string, StoredImage>();
  for (const b64 of uploads) {
    const bytes = new Uint8Array(Buffer.from(b64, 'base64'));
    const mime = sniffImage(bytes);
    if (!mime || bytes.length > MAX_IMAGE_BYTES) {
      throw new PublishError(400, 'images must be PNG, JPEG, WebP or GIF and at most 700 KB');
    }
    const hash = await sha256HexBytes(bytes);
    byHash.set(hash, { hash, mime, bytes });
  }
  return cited.map((hash) => {
    const img = byHash.get(hash);
    if (!img) throw new PublishError(400, 'an image in the thesis was not uploaded, attach it again');
    return img;
  });
}

/** The figures the body cites, from the server's own values and the signed call, never the author's. */
function citedFigures(nowMs: number, body: string, available: readonly Figure[]): FigureSnapshot {
  const frozen = freezeFigures(body, available);
  if ('missing' in frozen) {
    throw new PublishError(400, `these figures are not available right now: ${frozen.missing.join(', ')}`);
  }
  return { at: new Date(nowMs).toISOString(), values: frozen.values };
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
