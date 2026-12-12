import { chartPoints, loadProject } from '@/features/theses/load';
import { Wallets } from '@/features/theses/Wallets';
import { WriteThesis } from '@/features/theses/WriteThesis';
import { dayOf } from '@/lib/days';
import { marketData, projectData } from '@/lib/services';

export default async function NewThesisPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { project, spot } = await loadProject(slug);
  const [prices, points, proposals] = await Promise.all([
    marketData().dailyPrices(project.mint),
    chartPoints(slug, project.mint, spot?.usd ?? null),
    projectData()
      .proposals(slug)
      .catch(() => []),
  ]);
  const nowMs = Date.now();

  return (
    <div className='space-y-6 py-4 md:py-6'>
      <Wallets>
        <WriteThesis
          project={project}
          priceUsd={spot?.usd ?? null}
          prices={prices}
          points={points}
          proposals={proposals}
          today={dayOf(nowMs)}
          nowMs={nowMs}
        />
      </Wallets>
    </div>
  );
}
