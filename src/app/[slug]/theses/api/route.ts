import { scored } from '@/features/theses/load';
import { db } from '@/lib/db';
import { PublishError } from '@/lib/errors';
import { publish } from '@/lib/ledger';
import { MAX_PUBLISH_BODY_BYTES, rateLimit, rateSubject, readLimitedJson } from '@/lib/rate-limit';
import { marketData, projectData } from '@/lib/services';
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
    const id = await publish(body, { db: pool, market: marketData(), projects: projectData(), nowMs: Date.now() });
    return Response.json({ id }, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}

const refuse = refuseChange('GET, POST');
export const PUT = refuse;
export const PATCH = refuse;
export const DELETE = refuse;
