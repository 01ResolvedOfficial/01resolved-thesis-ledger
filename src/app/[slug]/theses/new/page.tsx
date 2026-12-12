import { chartPoints, loadProject } from '@/features/theses/load';
import { SectionHeading, TextLink } from '@/features/theses/ui';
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
      <div className='space-y-2'>
        <TextLink href={`/${slug}/theses`} className='text-general-muted-foreground text-sm'>
          ← All theses
        </TextLink>
        <SectionHeading>Write a thesis on {project.symbol}</SectionHeading>
        <p className='max-w-2xl text-general-muted-foreground text-sm'>
          Name a price and a date. On the check date the call is scored against the CoinGecko price at 00:00 UTC. Your
          wallet signs the call, and what you held when you posted is saved with it.
        </p>
      </div>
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
