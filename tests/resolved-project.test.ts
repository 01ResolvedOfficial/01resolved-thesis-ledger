import { afterEach, describe, expect, it, vi } from 'vitest';
import { ResolvedAdapter } from '@/adapters/resolved';

const launch = {
  organizationSlug: 'umbra',
  organizationName: 'Umbra',
  organizationImageUrl: null,
  tokenSymbol: 'UMBRA',
  fdv: null,
  navPerAdjustedShareUsd: null,
  premiumDiscountPct: null,
};

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify({ data }), { status, headers: { 'content-type': 'application/json' } });

const mockApi = (handler: (path: string) => Response) => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => handler(String(input)))
  );
};

afterEach(() => vi.unstubAllGlobals());

describe('ResolvedAdapter project', () => {
  it('uses dao overview social links and rejects unsafe values', async () => {
    mockApi((path) => {
      if (path.includes('/global-dashboard/projects-launch')) return json([launch]);
      if (path.includes('/dao/overview')) {
        return json({
          baseMint: 'mint',
          url: 'umbra.network',
          socials: [
            { type: 'x', value: 'x.com/UmbraPrivacy' },
            { type: 'github', value: 'javascript:alert(1)' },
            { type: 'unknown', value: 'https://example.com' },
          ],
        });
      }
      throw new Error(`unexpected ${path}`);
    });

    const project = await new ResolvedAdapter('http://socials.test', 'key').project('umbra');

    expect(project?.mint).toBe('mint');
    expect(project?.url).toBe('https://umbra.network/');
    expect(project?.socials).toEqual([{ type: 'x', value: 'https://x.com/UmbraPrivacy' }]);
  });

  it('falls back to market metrics for projects without dao overview', async () => {
    mockApi((path) => {
      if (path.includes('/global-dashboard/projects-launch')) return json([launch]);
      if (path.includes('/dao/overview')) return json({ message: 'missing' }, 404);
      if (path.includes('/project-overview/market-metrics')) return json({ baseMint: 'fallback-mint' });
      throw new Error(`unexpected ${path}`);
    });

    const project = await new ResolvedAdapter('http://fallback.test', 'key').project('umbra');

    expect(project?.mint).toBe('fallback-mint');
    expect(project?.socials).toEqual([]);
  });
});
