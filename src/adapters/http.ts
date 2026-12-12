// JSON GET with an in-memory TTL cache, one shared request per key while it is
// in flight, and a single wait-and-retry on HTTP 429. Used by the adapters only.

export class UpstreamError extends Error {
  constructor(
    readonly source: string,
    readonly status: number
  ) {
    super(status === 429 ? `${source} is rate limiting requests, try again shortly` : `${source} returned ${status}`);
  }
}

const MAX_RETRY_WAIT_MS = 10_000;
const cache = new Map<string, { expires: number; value: Promise<unknown> }>();

export function cachedJson<T>(source: string, url: string, headers: Record<string, string>, ttlMs: number): Promise<T> {
  const hit = cache.get(url);
  if (hit && hit.expires > Date.now()) return hit.value as Promise<T>;
  const value = fetchJson(source, url, headers);
  cache.set(url, { expires: Date.now() + ttlMs, value });
  value.catch(() => cache.delete(url)); // never cache failures
  return value as Promise<T>;
}

async function fetchJson(source: string, url: string, headers: Record<string, string>): Promise<unknown> {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { headers: { accept: 'application/json', ...headers }, cache: 'no-store' });
    if (res.ok) return res.json();
    if (res.status === 429 && attempt === 0) {
      const waitMs = Math.min(Number(res.headers.get('retry-after') ?? 1) * 1000, MAX_RETRY_WAIT_MS);
      await new Promise((resolve) => setTimeout(resolve, waitMs));
      continue;
    }
    throw new UpstreamError(source, res.status);
  }
}
