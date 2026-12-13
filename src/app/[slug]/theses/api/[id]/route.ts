import { scored } from '@/features/theses/load';
import { db } from '@/lib/db';
import { getThesis } from '@/lib/theses';
import { errorResponse, refuseChange } from '../respond';

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string; id: string }> }) {
  try {
    const { slug, id } = await params;
    const thesis = await getThesis(db(), id);
    if (!thesis || thesis.projectSlug !== slug) return Response.json({ error: 'not found' }, { status: 404 });
    const [withResult] = await scored([thesis]);
    return Response.json({ thesis: withResult });
  } catch (err) {
    return errorResponse(err);
  }
}

const refuse = refuseChange('GET');
export const PUT = refuse;
export const PATCH = refuse;
export const DELETE = refuse;
