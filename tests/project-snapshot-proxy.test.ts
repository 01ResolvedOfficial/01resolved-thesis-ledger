import { afterEach, describe, expect, it, vi } from 'vitest';
import { GET } from '@/app/api/share/snapshot/route';

describe('project snapshot proxy', () => {
  afterEach(() => {
    delete process.env.RESOLVED_WEB_ORIGIN;
    vi.unstubAllGlobals();
  });

  it('keeps standalone image requests same-origin and forwards the public snapshot query', async () => {
    process.env.RESOLVED_WEB_ORIGIN = 'https://01resolved.com/';
    const calls: unknown[] = [];
    vi.stubGlobal('fetch', async (input: RequestInfo | URL) => {
      calls.push(input);
      return new Response('png', { headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=300' } });
    });

    const res = await GET(
      new Request('http://thesis.local/api/share/snapshot?type=dao-project&slug=umbra&theme=light')
    );

    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('image/png');
    expect(res.headers.get('cache-control')).toBe('public, max-age=300');
    const upstream = new URL(calls[0] as string);
    expect(upstream.origin).toBe('https://01resolved.com');
    expect(upstream.pathname).toBe('/api/share/snapshot');
    expect(upstream.searchParams.get('type')).toBe('dao-project');
    expect(upstream.searchParams.get('slug')).toBe('umbra');
    expect(upstream.searchParams.get('theme')).toBe('light');
  });

  it('falls back to the public web origin when the override is blank', async () => {
    process.env.RESOLVED_WEB_ORIGIN = '';
    const calls: unknown[] = [];
    vi.stubGlobal('fetch', async (input: RequestInfo | URL) => {
      calls.push(input);
      return new Response('png');
    });

    const res = await GET(new Request('http://thesis.local/api/share/snapshot?type=dao-project&slug=umbra'));

    expect(res.status).toBe(200);
    expect(new URL(calls[0] as string).origin).toBe('https://01resolved.com');
  });
});
