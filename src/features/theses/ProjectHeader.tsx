// Project identity, market stats and tabs, laid out as 01resolved-web's ProjectOverview.
// Price and 24H come from CoinGecko; FDV, NAV/AS and Prem/Disc from 01Resolved.

import { ChartColumn, Diamond, Eye, FileText, Landmark, ScrollText, Target } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import type { Project } from '@/adapters/project-data';
import { pct, usd, usdCompact } from './format';
import { cn } from './ui';

const change = (n: number | null | undefined) =>
  cn(n != null && n > 0 && 'text-semantic-success-foreground', n != null && n < 0 && 'text-semantic-error-foreground');

function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <dl className='flex min-w-0 flex-col gap-0.5 rounded-[0.563rem] border border-general-border bg-general-background px-3.5 py-3 md:justify-between md:gap-1 md:rounded-none md:border-0 md:bg-transparent md:p-0'>
      <dt className='truncate text-general-muted-foreground text-sm'>{label}</dt>
      <dd className='min-w-0 font-semibold text-base text-general-foreground tabular-nums'>{children}</dd>
    </dl>
  );
}

const Divider = () => <div className='hidden w-px self-stretch bg-general-border md:block' />;

export function ProjectHeader({
  project,
  priceUsd,
  change24hPct,
}: {
  project: Project;
  priceUsd: number | null;
  change24hPct: number | null;
}) {
  const site = `https://01resolved.com/${project.slug}`;
  const tabs = [
    { label: 'Overview', href: `${site}/overview`, icon: <Eye className='size-4' /> },
    { label: 'Financials', href: `${site}/financials`, icon: <Diamond className='size-4' /> },
    { label: 'Proposals', href: `${site}/proposals`, icon: <ScrollText className='size-3.5' /> },
    { label: 'Rights', href: `${site}/rights`, icon: <Landmark className='size-3.5' /> },
    { label: 'Reports', href: `${site}/reports`, icon: <FileText className='size-3.5' /> },
    { label: 'Holders', href: `${site}/holders`, icon: <ChartColumn className='size-3.5' /> },
    { label: 'Theses', href: `/${project.slug}/theses`, icon: <Target className='size-4' />, active: true },
  ];

  return (
    <div className='border-b border-b-general-border bg-background'>
      <div className='container relative flex flex-col gap-2 overflow-hidden pt-5 md:gap-6 md:pt-8'>
        <div className='flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between xl:gap-8'>
          <div className='flex min-w-0 shrink-0 items-center gap-3 sm:gap-4'>
            {project.imageUrl && (
              // biome-ignore lint/performance/noImgElement: remote project logos, as on 01resolved.com
              <img
                src={project.imageUrl}
                alt={`${project.name} logo`}
                width={62}
                height={62}
                referrerPolicy='no-referrer'
                className='size-16 rounded-xl border border-general-border bg-general-background object-contain shadow-xs'
              />
            )}
            <div className='flex min-w-0 items-center gap-2'>
              <h1 className='truncate font-semibold text-2xl text-general-foreground'>{project.name}</h1>
              <span className='shrink-0 rounded-sm bg-general-background-alt px-2 py-0.5 font-medium text-general-muted-foreground text-xs leading-normal'>
                {project.symbol}
              </span>
            </div>
          </div>

          <div className='grid w-full min-w-0 grid-cols-2 gap-3 md:flex md:w-auto md:items-stretch md:gap-6'>
            <Stat label='Price (USD)'>
              <span className='flex flex-wrap items-baseline gap-x-1.5'>
                {priceUsd === null ? '—' : usd(priceUsd)}
                {change24hPct !== null && (
                  <span className='inline-flex items-baseline gap-1 font-medium text-xs'>
                    <span className={change(change24hPct)}>{pct(change24hPct / 100, true, 2)}</span>
                    <span className='font-normal text-general-muted-foreground'>24H</span>
                  </span>
                )}
              </span>
            </Stat>
            <Divider />
            <Stat label='FDV'>{project.fdvUsd === null ? '—' : usdCompact(project.fdvUsd)}</Stat>
            <Divider />
            <Stat label='NAV/AS'>{project.navAsUsd === null ? '—' : usd(project.navAsUsd)}</Stat>
            <Divider />
            <Stat label='Prem/Disc'>
              <span className={change(project.premiumPct)}>
                {project.premiumPct === null ? '—' : pct(project.premiumPct / 100, true, 2)}
              </span>
            </Stat>
          </div>
        </div>

        <nav className='md:-mt-3 flex md:h-12 md:items-end'>
          <div className='flex h-[2.813rem] flex-1 overflow-x-scroll p-0.25 [scrollbar-width:none] md:flex-none [&::-webkit-scrollbar]:hidden'>
            {tabs.map((tab) => (
              <Link
                key={tab.label}
                href={tab.href}
                aria-current={tab.active ? 'page' : undefined}
                className='relative z-0 flex flex-1 items-center justify-center rounded-lg px-4 py-3'
              >
                <span
                  className={cn(
                    'flex flex-nowrap items-center gap-2 font-medium text-sm leading-normal',
                    tab.active ? 'text-general-foreground' : 'text-general-muted-foreground'
                  )}
                >
                  {tab.icon}
                  {tab.label}
                </span>
                {tab.active && <span className='absolute bottom-0 z-[-1] h-px w-full bg-general-foreground' />}
              </Link>
            ))}
          </div>
        </nav>
      </div>
    </div>
  );
}
