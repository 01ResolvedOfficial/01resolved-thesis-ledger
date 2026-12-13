// Runs against a real Postgres (TEST_DATABASE_URL), which it wipes. CI provides one.

import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { errorResponse } from '@/app/[slug]/theses/api/respond';
import { clientIpFromHeaders } from '@/lib/client-ip';
import { PublishError } from '@/lib/errors';
import { RATE_LIMITS, RateLimitError, rateLimit, readLimitedJson } from '@/lib/rate-limit';
import { migrate } from '../scripts/migrate';

const url = process.env.TEST_DATABASE_URL;
if (!url && process.env.CI) throw new Error('TEST_DATABASE_URL must be set in CI');

const NOW = Date.parse('2026-12-09T14:00:00.000Z');

describe.skipIf(!url)('rate limits on Postgres', () => {
  const pool = new pg.Pool({ connectionString: url });

  beforeAll(async () => {
    await pool.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public');
    await migrate(url ?? '');
  });
  afterAll(() => pool.end());

  it('counts fixed windows atomically and rejects requests over the limit', async () => {
    for (let i = 0; i < RATE_LIMITS.publish.limit; i += 1) {
      await rateLimit(pool, 'test:publish', 'publish', NOW + i);
    }
    await expect(rateLimit(pool, 'test:publish', 'publish', NOW + 1000)).rejects.toMatchObject({
      retryAfterSeconds: 3599,
    });
    await expect(rateLimit(pool, 'test:publish', 'publish', NOW + 1000)).rejects.toBeInstanceOf(RateLimitError);
  });

  it('keeps scopes and subjects separate and opens a new window on time', async () => {
    await rateLimit(pool, 'test:publish', 'position', NOW);
    await rateLimit(pool, 'test:other', 'publish', NOW);
    await rateLimit(pool, 'test:publish', 'publish', NOW + RATE_LIMITS.publish.windowMs);
  });

  it('counts concurrent requests atomically', async () => {
    await Promise.all(
      Array.from({ length: RATE_LIMITS.publish.limit }, (_, i) => rateLimit(pool, 'test:parallel', 'publish', NOW + i))
    );
    await expect(rateLimit(pool, 'test:parallel', 'publish', NOW + 1000)).rejects.toBeInstanceOf(RateLimitError);
  });
});

describe('request abuse guards', () => {
  it("uses CloudFront's unforgeable viewer address when present", () => {
    const headers = new Headers({ 'cloudfront-viewer-address': '203.0.113.20:443' });
    expect(clientIpFromHeaders(headers)).toBe('203.0.113.20');
  });

  it('uses the CloudFront peer from forwarded hops and ignores a forged Cloudflare visitor', () => {
    const direct = new Headers({
      'x-forwarded-for': '198.51.100.10, 203.0.113.20, 3.120.0.10',
      'cf-connecting-ip': '192.0.2.99',
    });
    expect(clientIpFromHeaders(direct)).toBe('203.0.113.20');
    expect(clientIpFromHeaders(new Headers())).toBe('unknown');
  });

  it('uses cf-connecting-ip only when the CloudFront peer is a Cloudflare edge', () => {
    const headers = new Headers({
      'x-forwarded-for': '198.51.100.10, 172.64.1.20, 3.120.0.10',
      'cf-connecting-ip': '192.0.2.99',
    });
    expect(clientIpFromHeaders(headers)).toBe('192.0.2.99');
  });

  it('parses a small JSON body and rejects invalid JSON as a client error', async () => {
    await expect(
      readLimitedJson(new Request('https://x.test', { method: 'POST', body: '{"ok":true}' }), 20)
    ).resolves.toEqual({
      ok: true,
    });
    await expect(
      readLimitedJson(new Request('https://x.test', { method: 'POST', body: '{' }), 20)
    ).rejects.toMatchObject({
      status: 400,
    });
  });

  it('rejects an oversized body before parsing it', async () => {
    const oversized = () => new Request('https://x.test', { method: 'POST', body: 'x'.repeat(11) });
    await expect(readLimitedJson(oversized(), 10)).rejects.toMatchObject({ status: 413 });
    await expect(readLimitedJson(oversized(), 10)).rejects.toBeInstanceOf(PublishError);
  });

  it('returns 429 with a retry-after header', () => {
    const res = errorResponse(new RateLimitError(17));
    expect(res.status).toBe(429);
    expect(res.headers.get('retry-after')).toBe('17');
  });
});
