import type { ReactNode } from 'react';
import { loadProject } from '@/features/theses/load';
import { ProjectHeader } from '@/features/theses/ProjectHeader';

export const dynamic = 'force-dynamic';

export default async function ProjectLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { project, spot } = await loadProject((await params).slug);
  return (
    <div className='flex min-h-[calc(100vh-9.875rem)] flex-col'>
      <ProjectHeader project={project} priceUsd={spot?.usd ?? null} change24hPct={spot?.change24hPct ?? null} />
      <div className='flex-1 bg-general-background-alt'>
        <div className='container'>{children}</div>
      </div>
    </div>
  );
}
