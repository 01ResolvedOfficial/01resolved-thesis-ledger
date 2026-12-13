// Figures a thesis can cite, with today's values, for the drafting panel.
// Publishing fetches them again on the server; these are a preview only.
import { dayOf } from '@/lib/days';
import { projectData } from '@/lib/services';
import { errorResponse } from '../respond';

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const slug = (await params).slug;
    const project = await projectData().project(slug);
    if (!project) return Response.json({ error: 'unknown project' }, { status: 404 });
    return Response.json({ figures: await projectData().figures(slug, project.mint, dayOf(Date.now())) });
  } catch (err) {
    return errorResponse(err);
  }
}
