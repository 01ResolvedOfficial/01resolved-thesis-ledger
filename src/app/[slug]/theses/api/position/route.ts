// Live position preview for the connected wallet before it signs.
import { isWalletAddress } from '@/adapters/solana';
import { db } from '@/lib/db';
import { livePosition } from '@/lib/ledger';
import { rateLimit, rateSubject } from '@/lib/rate-limit';
import { marketData, projectData } from '@/lib/services';
import { handleOf } from '@/lib/theses';
import { errorResponse } from '../respond';

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    await rateLimit(db(), rateSubject(req), 'position');
    const wallet = new URL(req.url).searchParams.get('wallet') ?? '';
    if (!isWalletAddress(wallet)) return Response.json({ error: 'invalid wallet' }, { status: 400 });
    const slug = (await params).slug;
    const project = await projectData().project(slug);
    if (!project) return Response.json({ error: 'unknown project' }, { status: 404 });
    const [live, handle] = await Promise.all([
      livePosition({ market: marketData(), projects: projectData() }, wallet, slug, project.mint),
      handleOf(db(), wallet),
    ]);
    return Response.json({ ...live, handle });
  } catch (err) {
    return errorResponse(err);
  }
}
