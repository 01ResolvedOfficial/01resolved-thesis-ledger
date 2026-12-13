// Figures a thesis can cite, with today's values, for the drafting panel.
// Publishing fetches them again on the server; these are a preview only.
import { dayOf } from '@/lib/days';
import { db } from '@/lib/db';
import { rateLimit, rateSubject } from '@/lib/rate-limit';
import { projectData } from '@/lib/services';
import { errorResponse } from '../respond';

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    await rateLimit(db(), rateSubject(req), 'figures');
    const slug = (await params).slug;
    const project = await projectData().project(slug);
    if (!project) return Response.json({ error: 'unknown project' }, { status: 404 });
    return Response.json({ figures: await projectData().figures(slug, project.mint, dayOf(Date.now())) });
  } catch (err) {
    return errorResponse(err);
  }
}
