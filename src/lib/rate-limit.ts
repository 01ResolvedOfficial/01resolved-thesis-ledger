// App-level abuse protection shared across server instances through Postgres.

import { createHash } from 'node:crypto';
import type pg from 'pg';
import { clientIpFromHeaders } from '@/lib/client-ip';
import { PublishError } from '@/lib/errors';

/** Total JSON bytes accepted by publish: four maximum-size base64 images plus the signed text fields. */
export const MAX_PUBLISH_BODY_BYTES = 4 * 1024 * 1024;

export const RATE_LIMITS = {
  publish: { limit: 6, windowMs: 60 * 60_000 },
  publishWallet: { limit: 5, windowMs: 24 * 60 * 60_000 },
  position: { limit: 60, windowMs: 60 * 60_000 },
  signin: { limit: 20, windowMs: 60 * 60_000 },
  figures: { limit: 60, windowMs: 60 * 60_000 },
  snapshot: { limit: 120, windowMs: 60 * 60_000 },
} as const;

export type RateLimitScope = keyof typeof RATE_LIMITS;

export class RateLimitError extends Error {
  constructor(readonly retryAfterSeconds: number) {
    super('too many requests, try again later');
  }
}

export function hashSubject(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

export function rateSubject(req: Request): string {
  return hashSubject(clientIpFromHeaders(req.headers));
}

/** Counts this request in a fixed window and throws once it passes the scope's limit. */
export async function rateLimit(
  pool: pg.Pool,
  subject: string,
  scope: RateLimitScope,
  nowMs = Date.now()
): Promise<void> {
  const { limit, windowMs } = RATE_LIMITS[scope];
  const startedMs = Math.floor(nowMs / windowMs) * windowMs;
  const { rows } = await pool.query<{ count: number }>(
    `INSERT INTO rate_limit_windows (scope, subject, window_started_at, count)
     VALUES ($1, $2, $3, 1)
     ON CONFLICT (scope, subject, window_started_at)
     DO UPDATE SET count = rate_limit_windows.count + 1
     RETURNING count`,
    [scope, subject, new Date(startedMs).toISOString()]
  );
  const count = rows[0]?.count ?? 1;
  if (count === 1) {
    await pool.query("DELETE FROM rate_limit_windows WHERE window_started_at < now() - interval '7 days'");
  }
  if (count > limit) {
    throw new RateLimitError(Math.max(1, Math.ceil((startedMs + windowMs - nowMs) / 1000)));
  }
}

/** Parses JSON only after enforcing a byte cap, including chunked bodies with no content length. */
export async function readLimitedJson(req: Request, maxBytes: number): Promise<unknown> {
  const declared = Number(req.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > maxBytes) {
    throw new PublishError(413, 'request body is too large');
  }
  const reader = req.body?.getReader();
  if (!reader) throw new PublishError(400, 'request body is not valid JSON');
  const chunks: Buffer[] = [];
  let bytes = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > maxBytes) {
      await reader.cancel();
      throw new PublishError(413, 'request body is too large');
    }
    chunks.push(Buffer.from(value));
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown;
  } catch {
    throw new PublishError(400, 'request body is not valid JSON');
  }
}
