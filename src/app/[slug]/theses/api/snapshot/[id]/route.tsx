// The shareable thesis image, also the page's link preview. It carries today's price, so it is cached
// for five minutes, as 01resolved.com caches its snapshots.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { snapshotData } from '@/features/theses/load';
import { SNAPSHOT_HEIGHT, SNAPSHOT_WIDTH, SnapshotImage } from '@/features/theses/SnapshotImage';
import { db } from '@/lib/db';
import { rateLimit, rateSubject } from '@/lib/rate-limit';
import { errorResponse } from '../../respond';

export const runtime = 'nodejs';

// next/og reads WOFF, not the WOFF2 the pages use: the same Open Sauce One weights.
const WEIGHTS = [400, 500, 600] as const;
let fonts: Promise<{ name: string; data: Buffer; weight: (typeof WEIGHTS)[number]; style: 'normal' }[]> | undefined;
const loadFonts = () => {
  fonts ??= Promise.all(
    WEIGHTS.map(async (weight) => ({
      name: 'Open Sauce One',
      data: await readFile(join(process.cwd(), 'src/assets/fonts', `open-sauce-one-latin-${weight}-normal.woff`)),
      weight,
      style: 'normal' as const,
    }))
  );
  return fonts;
};

export async function GET(req: Request, { params }: { params: Promise<{ slug: string; id: string }> }) {
  try {
    await rateLimit(db(), rateSubject(req), 'snapshot');
    const { slug, id } = await params;
    const theme = new URL(req.url).searchParams.get('theme') === 'light' ? 'light' : 'dark';
    const data = await snapshotData(slug, id);
    if (!data) return new Response('Not found', { status: 404 });
    return new ImageResponse(<SnapshotImage data={data} theme={theme} />, {
      width: SNAPSHOT_WIDTH,
      height: SNAPSHOT_HEIGHT,
      fonts: await loadFonts(),
      headers: { 'cache-control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=60' },
    });
  } catch (err) {
    return errorResponse(err);
  }
}
