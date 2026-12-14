import { scored } from '@/features/theses/load';
import { db } from '@/lib/db';
import { PublishError } from '@/lib/errors';
import { publish } from '@/lib/ledger';
import { MAX_PUBLISH_BODY_BYTES, rateLimit, rateSubject, readLimitedJson } from '@/lib/rate-limit';
import { marketData, projectData, resolvedApi } from '@/lib/services';
import { sessionAccessToken, verifySessionUser } from '@/lib/session-user';
import { listTheses } from '@/lib/theses';
import { errorResponse, refuseChange } from './respond';

type Params = { params: Promise<{ slug: string }> };

export async function GET(_req: Request, { params }: Params) {
  try {
    return Response.json({ theses: await scored(await listTheses(db(), { projectSlug: (await params).slug })) });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(req: Request, { params }: Params) {
  try {
    const pool = db();
    await rateLimit(pool, rateSubject(req), 'publish');
    const body: unknown = await readLimitedJson(req, MAX_PUBLISH_BODY_BYTES);
    const slug = (await params).slug;
    if (typeof body !== 'object' || body === null || (body as { projectSlug?: unknown }).projectSlug !== slug) {
      throw new PublishError(400, 'projectSlug does not match the URL');
    }
    // A signed-in 01Resolved user may post from their linked wallet without a wallet signature:
    // the access token in the main app's session cookie is verified against the main API itself.
    const token = sessionAccessToken(req.headers.get('cookie') ?? '');
    const { base, key } = resolvedApi();
    const user = token ? await verifySessionUser(base, key, token) : null;
    const account = user?.walletAddress ? { wallet: user.walletAddress } : null;
    const id = await publish(
      body,
      { db: pool, market: marketData(), projects: projectData(), nowMs: Date.now() },
      account
    );
    return Response.json({ id }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}

const refuse = refuseChange('GET, POST');
export const PUT = refuse;
export const PATCH = refuse;
export const DELETE = refuse;
