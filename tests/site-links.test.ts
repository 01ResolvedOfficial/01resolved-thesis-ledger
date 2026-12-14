import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { ProjectHeader } from '@/features/theses/ProjectHeader';
import { SiteFooter, SiteHeader } from '@/features/theses/SiteHeader';
import { siteHref } from '@/lib/site';

const project = {
  slug: 'umbra',
  name: 'Umbra',
  symbol: 'UMBRA',
  imageUrl: null,
  mint: 'PRVT6TB7uss3FrUd2D9xs2zqDBsa3GbMJMwCQsgmeta',
  fdvUsd: null,
  navAsUsd: null,
  premiumPct: null,
  url: 'https://umbra.network',
  socials: [
    { type: 'x' as const, value: 'https://x.com/UmbraPrivacy' },
    { type: 'github' as const, value: 'https://github.com/umbraprivacy' },
  ],
};

describe('same-site links', () => {
  afterEach(() => {
    delete process.env.RESOLVED_WEB_ORIGIN;
  });

  it('stays relative by default so the proxy keeps staging on staging', () => {
    expect(siteHref('/ownership-coins')).toBe('/ownership-coins');
  });

  it('uses an explicit web origin only when configured', () => {
    process.env.RESOLVED_WEB_ORIGIN = 'https://01resolved.com/';
    expect(siteHref('/ownership-coins')).toBe('https://01resolved.com/ownership-coins');
  });

  it('uses relative paths in the site header and footer', () => {
    const html = `${renderToStaticMarkup(createElement(SiteHeader))}${renderToStaticMarkup(createElement(SiteFooter))}`;

    expect(html).not.toContain('https://01resolved.com');
    expect(html).toContain('aria-label="Open navigation menu"');
    for (const path of [
      '/ownership-coins',
      '/decision-markets',
      '/research/',
      '/about',
      '/pricing',
      '/docs',
      '/privacy-policy',
      '/terms-of-service',
    ]) {
      expect(html).toContain(`href="${path}"`);
    }
  });

  it('uses 01resolved-web project tab paths', () => {
    const html = renderToStaticMarkup(createElement(ProjectHeader, { project, priceUsd: null, change24hPct: null }));

    expect(html).not.toContain('https://01resolved.com');
    for (const path of [
      '/umbra/overview',
      '/umbra/financials',
      '/umbra/proposals',
      '/umbra/rights',
      '/umbra/reports',
      '/umbra/holders',
      '/umbra/theses',
    ]) {
      expect(html).toContain(`href="${path}"`);
    }
    expect(html).toContain('Snapshot');
    expect(html).toContain('lucide-message-square');
    for (const href of ['https://umbra.network', 'https://x.com/UmbraPrivacy', 'https://github.com/umbraprivacy']) {
      expect(html).toContain(`href="${href}"`);
    }
  });
});
