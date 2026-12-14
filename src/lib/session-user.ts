// 01Resolved sign-in bridge: the main app's session cookie travels with proxied
// requests, and the access token in it is verified against the main API's own
// profile endpoint. The ledger never trusts what the browser claims; only the
// API's answer decides which wallet a signed-in user posts from.

/** The access token inside the main app's persisted session cookie, if any. */
export function sessionAccessToken(cookieHeader: string): string | null {
  try {
    const cookie = cookieHeader.split('; ').find((c) => c.startsWith('session-store='));
    const raw = cookie?.slice('session-store='.length);
    if (!raw) return null;
    const session = JSON.parse(decodeURIComponent(raw)) as { state?: { accessToken?: unknown } };
    const token = session.state?.accessToken;
    return typeof token === 'string' && token ? token : null;
  } catch {
    return null;
  }
}

export interface SessionUser {
  readonly id: number;
  readonly username: string;
  readonly displayName: string;
  readonly walletAddress: string | null;
}

const CACHE_MS = 5 * 60_000;
const cache = new Map<string, { user: SessionUser | null; at: number }>();

/** The 01Resolved account behind an access token, or null when the token is rejected. Answers cached for 5 minutes. */
export async function verifySessionUser(base: string, apiKey: string, token: string): Promise<SessionUser | null> {
  const hit = cache.get(token);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.user;
  let user: SessionUser | null = null;
  try {
    const res = await fetch(`${base.replace(/\/+$/, '')}/user/profile`, {
      headers: { authorization: `Bearer ${token}`, 'x-api-key': apiKey },
      signal: AbortSignal.timeout(5000),
    });
    if (res.ok) {
      const json = (await res.json()) as { data?: Partial<SessionUser> };
      const d = json.data;
      if (d && typeof d.id === 'number' && typeof d.username === 'string') {
        user = {
          id: d.id,
          username: d.username,
          displayName: typeof d.displayName === 'string' ? d.displayName : d.username,
          walletAddress: typeof d.walletAddress === 'string' ? d.walletAddress : null,
        };
      }
    }
  } catch {
    user = null;
  }
  cache.set(token, { user, at: Date.now() });
  return user;
}

/** Test hook: drops the verification cache. */
export function clearSessionUserCache(): void {
  cache.clear();
}
