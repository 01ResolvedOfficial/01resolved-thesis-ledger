// Serves an image a thesis cites. The bytes never change for a hash, so it caches forever,
// and the headers stop a browser treating it as anything but the image type it was checked as.
import { db } from '@/lib/db';
import { getImage } from '@/lib/theses';

export async function GET(_req: Request, { params }: { params: Promise<{ hash: string }> }) {
  const img = await getImage(db(), (await params).hash);
  if (!img) return new Response('Not found', { status: 404 });
  return new Response(new Uint8Array(img.bytes), {
    headers: {
      'content-type': img.mime,
      'cache-control': 'public, max-age=31536000, immutable',
      'x-content-type-options': 'nosniff',
      'content-security-policy': "default-src 'none'",
    },
  });
}
