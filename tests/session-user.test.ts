import { afterEach, describe, expect, it, vi } from 'vitest';
import { clearSessionUserCache, sessionAccessToken, verifySessionUser } from '@/lib/session-user';

const cookie = (state: object) =>
  `theme=dark; session-store=${encodeURIComponent(JSON.stringify({ state, version: 0 }))}`;

describe('sessionAccessToken', () => {
  it('reads the token out of the main app session cookie', () => {
    expect(sessionAccessToken(cookie({ accessToken: 'tok123' }))).toBe('tok123');
  });

  it('is null without a cookie or a token', () => {
    expect(sessionAccessToken('')).toBeNull();
    expect(sessionAccessToken(cookie({ accessToken: '' }))).toBeNull();
    expect(sessionAccessToken('session-store=not-json')).toBeNull();
  });
});

describe('verifySessionUser', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    clearSessionUserCache();
  });

  const profile = { data: { id: 7, username: 'kai', displayName: 'Kai', walletAddress: 'walletec' } };

  it('returns the account the main API verifies, sending token and key', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => profile });
    vi.stubGlobal('fetch', fetchMock);
    const user = await verifySessionUser('https://api.example.com/v1', 'key1', 'tok');
    expect(user).toEqual({ id: 7, username: 'kai', displayName: 'Kai', walletAddress: 'walletec' });
    const [url, init] = fetchMock.mock.calls[0] as [string, { headers: Record<string, string> }];
    expect(url).toBe('https://api.example.com/v1/user/profile');
    expect(init.headers.authorization).toBe('Bearer tok');
    expect(init.headers['x-api-key']).toBe('key1');
  });

  it('is null when the API rejects the token or is unreachable', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 401 }));
    expect(await verifySessionUser('https://api.example.com/v1', 'key1', 'bad')).toBeNull();
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('down')));
    expect(await verifySessionUser('https://api.example.com/v1', 'key1', 'bad2')).toBeNull();
  });

  it('caches the answer per token', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => profile });
    vi.stubGlobal('fetch', fetchMock);
    await verifySessionUser('https://api.example.com/v1', 'key1', 'tok-cache');
    await verifySessionUser('https://api.example.com/v1', 'key1', 'tok-cache');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
