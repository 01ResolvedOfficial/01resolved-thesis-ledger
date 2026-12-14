// Postgres access for theses. Insert and read only: the schema refuses updates
// and deletes, and this module offers neither.

import type pg from 'pg';
import type { Condition, Result, SignedCall } from '@/lib/calls';
import type { FigureSnapshot } from '@/lib/figures';
import type { ImageMime } from '@/lib/images';

/** An image a thesis cites, checked and hashed by the server. */
export interface StoredImage {
  readonly hash: string;
  readonly mime: ImageMime;
  readonly bytes: Uint8Array;
}

export interface Thesis extends SignedCall {
  readonly id: string;
  readonly message: string;
  readonly signature: string | null;
  readonly priceAtPost: number;
  readonly holdingAtPost: number;
  readonly costKnownAtPost: number;
  readonly avgBuyAtPost: number | null;
  /** Figures the body cites, frozen when it was published. */
  readonly figures: FigureSnapshot | null;
  readonly result: { readonly result: Result; readonly priceAtCheck: number; readonly scoredAt: string } | null;
}

export type NewThesis = Omit<Thesis, 'id' | 'result'>;

export class HandleTakenError extends Error {}

type Row = {
  id: string;
  wallet: string;
  handle: string;
  project_slug: string;
  mint: string;
  symbol: string;
  proposal_key: string | null;
  proposal_title: string | null;
  condition: Condition;
  target_usd: string;
  check_date: string;
  title: string;
  body: string;
  posted_at: Date;
  message: string;
  signature: string | null;
  price_at_post: string;
  holding_at_post: string;
  cost_known_at_post: string;
  avg_buy_at_post: string | null;
  figures: FigureSnapshot | null;
  result: Result | null;
  price_at_check: string | null;
  scored_at: Date | null;
};

const SELECT = `
  SELECT t.*, to_char(t.check_date, 'YYYY-MM-DD') AS check_date, t.target_usd::text AS target_usd,
         a.handle, r.result, r.price_at_check, r.scored_at
  FROM theses t
  JOIN authors a ON a.wallet = t.wallet
  LEFT JOIN results r ON r.thesis_id = t.id`;

const toThesis = (r: Row): Thesis => ({
  id: r.id,
  projectSlug: r.project_slug,
  symbol: r.symbol,
  mint: r.mint,
  proposal: r.proposal_key && r.proposal_title ? { publicKey: r.proposal_key, title: r.proposal_title } : null,
  condition: r.condition,
  targetUsd: r.target_usd,
  checkDate: r.check_date,
  title: r.title,
  body: r.body,
  handle: r.handle,
  wallet: r.wallet,
  postedAt: r.posted_at.toISOString(),
  message: r.message,
  signature: r.signature,
  priceAtPost: Number(r.price_at_post),
  holdingAtPost: Number(r.holding_at_post),
  costKnownAtPost: Number(r.cost_known_at_post),
  avgBuyAtPost: r.avg_buy_at_post === null ? null : Number(r.avg_buy_at_post),
  figures: r.figures,
  result:
    r.result && r.price_at_check && r.scored_at
      ? { result: r.result, priceAtCheck: Number(r.price_at_check), scoredAt: r.scored_at.toISOString() }
      : null,
});

export async function handleOf(pool: pg.Pool, wallet: string): Promise<string | null> {
  const { rows } = await pool.query<{ handle: string }>('SELECT handle FROM authors WHERE wallet = $1', [wallet]);
  return rows[0]?.handle ?? null;
}

export async function signatureUsed(pool: pg.Pool, signature: string): Promise<boolean> {
  const { rows } = await pool.query('SELECT 1 FROM theses WHERE signature = $1 LIMIT 1', [signature]);
  return rows.length > 0;
}

export async function walletOf(pool: pg.Pool, handle: string): Promise<string | null> {
  const { rows } = await pool.query<{ wallet: string }>('SELECT wallet FROM authors WHERE handle = $1', [handle]);
  return rows[0]?.wallet ?? null;
}

/** Inserts the author on first post. A wallet keeps the first handle it signed; a handle belongs to one wallet. */
export async function insertThesis(pool: pg.Pool, t: NewThesis, images: readonly StoredImage[] = []): Promise<string> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('INSERT INTO authors (wallet, handle) VALUES ($1, $2) ON CONFLICT DO NOTHING', [
      t.wallet,
      t.handle,
    ]);
    const { rows: owners } = await client.query<{ wallet: string; handle: string }>(
      'SELECT wallet, handle FROM authors WHERE wallet = $1 OR handle = $2',
      [t.wallet, t.handle]
    );
    if (owners.length !== 1 || owners[0]?.wallet !== t.wallet || owners[0].handle !== t.handle) {
      throw new HandleTakenError(`@${t.handle} does not belong to this wallet`);
    }
    const { rows } = await client.query<{ id: string }>(
      `INSERT INTO theses (wallet, project_slug, mint, symbol, proposal_key, proposal_title, condition, target_usd,
         check_date, title, body, posted_at, message, signature, price_at_post, holding_at_post, cost_known_at_post,
         avg_buy_at_post, figures)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)
       RETURNING id`,
      [
        t.wallet,
        t.projectSlug,
        t.mint,
        t.symbol,
        t.proposal?.publicKey ?? null,
        t.proposal?.title ?? null,
        t.condition,
        t.targetUsd,
        t.checkDate,
        t.title,
        t.body,
        t.postedAt,
        t.message,
        t.signature,
        t.priceAtPost,
        t.holdingAtPost,
        t.costKnownAtPost,
        t.avgBuyAtPost,
        t.figures === null ? null : JSON.stringify(t.figures),
      ]
    );
    for (const img of images) {
      // The same image cited again is the same row: content-addressed, never replaced.
      await client.query('INSERT INTO images (hash, mime, bytes) VALUES ($1, $2, $3) ON CONFLICT (hash) DO NOTHING', [
        img.hash,
        img.mime,
        Buffer.from(img.bytes),
      ]);
    }
    await client.query('COMMIT');
    const id = rows[0]?.id;
    if (!id) throw new Error('insert returned no id');
    return id;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function listTheses(pool: pg.Pool, by: { projectSlug: string } | { wallet: string }): Promise<Thesis[]> {
  const [column, value] = 'projectSlug' in by ? ['t.project_slug', by.projectSlug] : ['t.wallet', by.wallet];
  const { rows } = await pool.query<Row>(`${SELECT} WHERE ${column} = $1 ORDER BY t.posted_at DESC`, [value]);
  return rows.map(toThesis);
}

export async function getImage(pool: pg.Pool, hash: string): Promise<{ mime: string; bytes: Buffer } | null> {
  if (!/^[0-9a-f]{64}$/.test(hash)) return null;
  const { rows } = await pool.query<{ mime: string; bytes: Buffer }>('SELECT mime, bytes FROM images WHERE hash = $1', [
    hash,
  ]);
  return rows[0] ?? null;
}

export async function getThesis(pool: pg.Pool, id: string): Promise<Thesis | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { rows } = await pool.query<Row>(`${SELECT} WHERE t.id = $1`, [id]);
  return rows[0] ? toThesis(rows[0]) : null;
}

/** Records a score once. A second score for the same thesis is ignored, never overwritten. */
export async function insertResult(pool: pg.Pool, thesisId: string, priceAtCheck: number, result: Result) {
  await pool.query(
    'INSERT INTO results (thesis_id, price_at_check, result) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
    [thesisId, priceAtCheck, result]
  );
}

/** Posted calls, checked calls and hits per wallet, across every token. */
export async function hitRecords(
  pool: pg.Pool,
  wallets: readonly string[]
): Promise<Map<string, { readonly hits: number; readonly checked: number; readonly posted: number }>> {
  const { rows } = await pool.query<{ wallet: string; hits: number; checked: number; posted: number }>(
    `SELECT t.wallet, count(*) FILTER (WHERE r.result = 'hit')::int AS hits, count(r.result)::int AS checked,
            count(*)::int AS posted
     FROM theses t LEFT JOIN results r ON r.thesis_id = t.id
     WHERE t.wallet = ANY($1) GROUP BY t.wallet`,
    [wallets]
  );
  return new Map(rows.map((r) => [r.wallet, { hits: r.hits, checked: r.checked, posted: r.posted }]));
}
