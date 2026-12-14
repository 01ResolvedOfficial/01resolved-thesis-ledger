// Runs against a real Postgres (TEST_DATABASE_URL), which it wipes. CI provides one.
// The market and project adapters are stand-ins: this tests the ledger, not CoinGecko.

import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { MarketDataAdapter } from '@/adapters/market-data';
import type { Figure, ProjectDataAdapter } from '@/adapters/project-data';
import { canonicalMessage, type SignedCall } from '@/lib/calls';
import { PublishError } from '@/lib/errors';
import { sha256HexBytes } from '@/lib/images';
import { publish, withScores } from '@/lib/ledger';
import { RateLimitError } from '@/lib/rate-limit';
import { getImage, getThesis, insertResult, listTheses } from '@/lib/theses';
import { imageRef } from '@/lib/thesis-text';
import { migrate } from '../scripts/migrate';
import { call, wallet } from './fixtures';

const url = process.env.TEST_DATABASE_URL;
if (!url && process.env.CI) throw new Error('TEST_DATABASE_URL must be set in CI');

const NOW = Date.parse('2026-12-09T14:32:00.000Z');

const market: MarketDataAdapter = {
  spotPrice: async () => ({ usd: 0.233, change24hPct: null }),
  dailyPrices: async () => [{ day: '2027-02-28', usd: 0.31 }],
  priceAtUtcMidnight: async (_mint, day) => (day === '2027-02-28' ? 0.31 : null),
  walletBalance: async () => 1000,
  walletSwapTotals: async () => ({
    boughtAmount: 400,
    boughtUsd: 100,
    soldAmount: 0,
    soldUsd: 0,
    buyCount: 3,
    sellCount: 0,
  }),
  walletTrades: async () => [],
};

const figuresNow: readonly Figure[] = [
  { id: 'nav_as', label: 'NAV/AS', group: 'Treasury', format: 'usd_price', value: 0.1719 },
  { id: 'runway_ex_lp', label: 'Runway excl. LP', group: 'Treasury', format: 'months', value: 8.6 },
];

const projects: ProjectDataAdapter = {
  projects: async () => [],
  project: async (slug) =>
    slug === 'umbra'
      ? {
          slug,
          name: 'Umbra',
          symbol: 'UMBRA',
          mint: call.mint,
          imageUrl: null,
          fdvUsd: null,
          navAsUsd: null,
          premiumPct: null,
          url: null,
          socials: [],
        }
      : null,
  navChart: async () => ({ history: [], projected: [], markets: [] }),
  proposals: async () => [],
  icoAllocation: async () => null,
  figures: async () => figuresNow,
};

describe.skipIf(!url)('ledger on Postgres', () => {
  const pool = new pg.Pool({ connectionString: url });
  const deps = { db: pool, market, projects, nowMs: NOW };

  async function signed(overrides: Partial<SignedCall> = {}, w?: Awaited<ReturnType<typeof wallet>>) {
    const signer = w ?? (await wallet());
    const c: SignedCall = { ...call, ...overrides, wallet: signer.address };
    const signature = await signer.sign(await canonicalMessage(c));
    return {
      projectSlug: c.projectSlug,
      proposalKey: null,
      condition: c.condition,
      targetUsd: c.targetUsd,
      checkDate: c.checkDate,
      title: c.title,
      body: c.body,
      handle: c.handle,
      wallet: c.wallet,
      postedAt: c.postedAt,
      signature,
    };
  }

  const status = (p: Promise<unknown>) =>
    p.then(
      () => 200,
      (e: unknown) => {
        if (e instanceof PublishError) return e.status;
        if (e instanceof RateLimitError) return 429;
        return Promise.reject(e);
      }
    );

  // Tables refuse DELETE and TRUNCATE by design, so each case uses its own handle instead of cleaning up.
  beforeAll(async () => {
    await pool.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public');
    await migrate(url ?? '');
  });
  afterAll(() => pool.end());

  it('publishes a correctly signed call with a server-side position snapshot', async () => {
    const id = await publish(await signed({ handle: 'kai' }), deps);
    const t = await getThesis(pool, id);
    expect(t).toMatchObject({
      handle: 'kai',
      symbol: 'UMBRA',
      targetUsd: '0.3',
      checkDate: '2027-02-28',
      priceAtPost: 0.233,
      holdingAtPost: 1000,
      costKnownAtPost: 0.4,
      avgBuyAtPost: 0.25,
      figures: null,
      result: null,
    });
    expect(t?.message).toBe(await canonicalMessage(t as SignedCall));
  });

  it('freezes the figures a body cites as the server fetched them and refuses unknown ones', async () => {
    const id = await publish(
      await signed({ handle: 'figs', body: 'Trades at {{nav_as}} with {{runway_ex_lp}}.' }),
      deps
    );
    expect((await getThesis(pool, id))?.figures).toEqual({ at: new Date(NOW).toISOString(), values: figuresNow });
    expect(await status(publish(await signed({ handle: 'figs2', body: 'Revenue {{made_up}}' }), deps))).toBe(400);
  });

  it('stores the images a body cites, checked by their bytes, and refuses anything else', async () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
    const hash = await sha256HexBytes(png);
    const b64 = Buffer.from(png).toString('base64');
    const body = `See the chart.\n${imageRef(hash)}`;
    expect(await status(publish({ ...(await signed({ handle: 'img', body })), images: [b64] }, deps))).toBe(200);
    expect((await getImage(pool, hash))?.mime).toBe('image/png');
    // Cited but not uploaded.
    expect(await status(publish(await signed({ handle: 'img2', body }), deps))).toBe(400);
    // Not an image at all.
    const svg = Buffer.from('<svg/>').toString('base64');
    expect(await status(publish({ ...(await signed({ handle: 'img3', body })), images: [svg] }, deps))).toBe(400);
  });

  it('rejects a signature over different terms than submitted', async () => {
    const body = await signed({ handle: 'tamper' });
    expect(await status(publish({ ...body, targetUsd: '0.4' }, deps))).toBe(401);
  });

  it('rejects reusing a signature without spending the wallet publish allowance', async () => {
    const signer = await wallet();
    const body = await signed({ handle: 'replay' }, signer);
    expect(await status(publish(body, deps))).toBe(200);
    for (let i = 0; i < 4; i += 1) expect(await status(publish(body, deps))).toBe(409);
    expect(await status(publish(await signed({ handle: 'replay', title: 'A distinct call' }, signer), deps))).toBe(200);
  });

  it('limits verified publishes per wallet per day', async () => {
    const signer = await wallet();
    for (let i = 0; i < 5; i += 1) {
      expect(await status(publish(await signed({ handle: 'limited', title: `Limited call ${i}` }, signer), deps))).toBe(
        200
      );
    }
    expect(await status(publish(await signed({ handle: 'limited', title: 'Limited call 6' }, signer), deps))).toBe(429);
  });

  it('keeps a handle with the wallet that claimed it first', async () => {
    expect(await status(publish(await signed({ handle: 'ana' }), deps))).toBe(200);
    expect(await status(publish(await signed({ handle: 'ana' }), deps))).toBe(409);
  });

  it('rejects stale timestamps, past or far-off check dates and non-canonical targets', async () => {
    expect(await status(publish(await signed({ handle: 'v1', postedAt: '2026-12-09T14:00:00.000Z' }), deps))).toBe(400);
    expect(await status(publish(await signed({ handle: 'v2', checkDate: '2026-12-09' }), deps))).toBe(400);
    expect(await status(publish(await signed({ handle: 'v3', targetUsd: '0.30' }), deps))).toBe(400);
    expect(await status(publish(await signed({ handle: 'v4', projectSlug: 'nope' }), deps))).toBe(404);
    expect(await status(publish(await signed({ handle: 'v5', checkDate: '2028-01-01' }), deps))).toBe(400);
  });

  it('refuses UPDATE, DELETE and TRUNCATE on published theses at the database', async () => {
    const id = await publish(await signed({ handle: 'immut' }), deps);
    await expect(pool.query('UPDATE theses SET target_usd = 99 WHERE id = $1', [id])).rejects.toThrow(/append-only/);
    await expect(pool.query('DELETE FROM theses WHERE id = $1', [id])).rejects.toThrow(/append-only/);
    await expect(pool.query('TRUNCATE theses CASCADE')).rejects.toThrow(/append-only/);
    await expect(pool.query("UPDATE authors SET handle = 'x' WHERE handle = 'immut'")).rejects.toThrow(/append-only/);
    expect((await getThesis(pool, id))?.targetUsd).toBe('0.3');
  });

  it('scores a due call once at its 00:00 UTC price and never rewrites it', async () => {
    const id = await publish(await signed({ handle: 'scored' }), deps);
    const before = await listTheses(pool, { wallet: (await getThesis(pool, id))?.wallet ?? '' });
    const notDue = await withScores(before, { ...deps, nowMs: Date.parse('2027-02-28T00:34:00Z') });
    expect(notDue[0]?.result).toBeNull();

    const due = await withScores(before, { ...deps, nowMs: Date.parse('2027-02-28T00:35:00Z') });
    expect(due[0]?.result).toMatchObject({ result: 'hit', priceAtCheck: 0.31 });

    await insertResult(pool, id, 0.1, 'missed');
    await expect(pool.query('UPDATE results SET result = $1 WHERE thesis_id = $2', ['missed', id])).rejects.toThrow(
      /append-only/
    );
    expect((await getThesis(pool, id))?.result).toMatchObject({ result: 'hit', priceAtCheck: 0.31 });
  });

  it('publishes an unsigned post for the verified sign-in account wallet, with a null signature', async () => {
    const signer = await wallet();
    const { signature: _dropped, ...unsigned } = await signed({ handle: 'acct' }, signer);
    const id = await publish(unsigned, deps, { wallet: signer.address });
    const t = await getThesis(pool, id);
    expect(t?.handle).toBe('acct');
    expect(t?.signature).toBeNull();
    expect(t?.message).toBe(await canonicalMessage(t as SignedCall));
  });

  it('rejects an unsigned post without a verified account for that wallet', async () => {
    const signer = await wallet();
    const { signature: _dropped, ...unsigned } = await signed({ handle: 'noacct' }, signer);
    expect(await status(publish(unsigned, deps))).toBe(401);
    expect(await status(publish(unsigned, deps, null))).toBe(401);
    // A verified account for a different wallet does not authorize it either.
    expect(await status(publish(unsigned, deps, { wallet: (await wallet()).address }))).toBe(401);
  });
});
