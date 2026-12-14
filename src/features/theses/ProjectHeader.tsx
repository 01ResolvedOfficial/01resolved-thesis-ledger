// Project identity, market stats and tabs, with the markup 01resolved.com renders for its project header.
// Price and 24H come from CoinGecko; FDV, NAV/AS and Prem/Disc from 01Resolved.

import { Landmark, MessageSquare } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Project, ProjectSocialType } from '@/adapters/project-data';
import { siteHref } from '@/lib/site';
import { pct, usd, usdCompact } from './format';
import {
  ChartColumn,
  Discord,
  Eye,
  FileText,
  Gem,
  Github,
  Globe,
  Info,
  Proposals,
  SquareArrowOutUpRight,
  Telegram,
  TrendingUp,
  Twitter,
  Youtube,
} from './icons';
import { Snapshot } from './Snapshot';
import { StickyHeader } from './StickyHeader';
import { buttonClass, cn } from './ui';

const TEXT = 'selection:bg-[#004386] selection:text-white font-open-sauce-one';

const change = (n: number | null | undefined) =>
  n != null && n > 0 ? 'text-semantic-success-foreground' : n != null && n < 0 ? 'text-semantic-error-foreground' : '';

function Stat({ label, tooltip, children }: { label: string; tooltip: string; children: ReactNode }) {
  return (
    <dl className='flex min-w-0 flex-col gap-0.5 rounded-[0.563rem] border border-general-border bg-general-background px-3.5 py-3 md:justify-between md:gap-1 md:rounded-none md:border-0 md:bg-transparent md:p-0'>
      <dt className='flex min-w-0 items-center gap-1.5 max-md:justify-between'>
        <p className={cn(TEXT, 'truncate text-general-muted-foreground text-sm leading-normal')}>{label}</p>
        <span title={tooltip} className='flex shrink-0 text-general-muted-foreground'>
          <Info className='size-4' />
        </span>
      </dt>
      <dd className='min-w-0'>{children}</dd>
    </dl>
  );
}

const Value = ({ className, children }: { className?: string; children: ReactNode }) => (
  <p className={cn('text-general-foreground', TEXT, 'font-semibold text-base', className)}>{children}</p>
);

const Compact = ({ label, className, children }: { label: string; className?: string; children: ReactNode }) => (
  <div className='flex items-baseline gap-1.5 whitespace-nowrap'>
    <p className={cn(TEXT, 'text-general-muted-foreground text-sm leading-normal')}>{label}</p>
    <p className={cn('text-general-foreground', TEXT, 'font-semibold text-sm leading-normal', className)}>{children}</p>
  </div>
);

const Divider = () => <div className='hidden w-px self-stretch bg-general-border md:block' />;

const socialIcon = (type: ProjectSocialType) => {
  switch (type) {
    case 'x':
      return <Twitter />;
    case 'youtube':
      return <Youtube />;
    case 'discord':
      return <Discord />;
    case 'github':
      return <Github />;
    case 'telegram':
      return <Telegram />;
    case 'docs':
      return <FileText />;
    case 'fundraise_page':
      return <TrendingUp />;
    case 'website':
      return <Globe />;
  }
};

const SOCIAL_ORDER: readonly ProjectSocialType[] = [
  'x',
  'youtube',
  'discord',
  'github',
  'telegram',
  'docs',
  'fundraise_page',
];

export function ProjectHeader({
  project,
  priceUsd,
  change24hPct,
}: {
  project: Project;
  priceUsd: number | null;
  change24hPct: number | null;
}) {
  const tabs = [
    { label: 'Overview', href: siteHref(`/${project.slug}/overview`), icon: <Eye className='size-4' /> },
    { label: 'Financials', href: siteHref(`/${project.slug}/financials`), icon: <Gem className='size-4' /> },
    { label: 'Proposals', href: siteHref(`/${project.slug}/proposals`), icon: <Proposals className='size-3.5' /> },
    { label: 'Rights', href: siteHref(`/${project.slug}/rights`), icon: <Landmark className='size-3.5' /> },
    { label: 'Reports', href: siteHref(`/${project.slug}/reports`), icon: <FileText className='size-3.5' /> },
    { label: 'Holders', href: siteHref(`/${project.slug}/holders`), icon: <ChartColumn className='size-3.5' /> },
    { label: 'Theses', href: `/${project.slug}/theses`, icon: <MessageSquare className='size-3.5' />, active: true },
  ];
  const socials = [
    ...(project.url ? [{ type: 'website' as const, value: project.url }] : []),
    ...SOCIAL_ORDER.flatMap((type) => project.socials.filter((s) => s.type === type)),
  ];

  return (
    <StickyHeader>
      <div className='container relative flex flex-col items-stretch justify-start gap-2 overflow-hidden pt-5 md:gap-6 md:pt-8'>
        <div className='flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between xl:gap-8'>
          <div className='flex min-w-0 shrink-0 items-center gap-3 sm:gap-4'>
            {project.imageUrl && (
              <div className='flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-general-border bg-general-background shadow-xs'>
                {/* biome-ignore lint/performance/noImgElement: remote project logos, as on 01resolved.com */}
                <img
                  src={project.imageUrl}
                  alt={`${project.name} logo`}
                  width={62}
                  height={62}
                  referrerPolicy='no-referrer'
                  className='object-contain'
                />
              </div>
            )}
            <div className='min-w-0 flex-1 space-y-2'>
              <div className='flex min-w-0 items-center gap-2'>
                <h1 className='min-w-0'>
                  <p
                    className={cn(
                      'text-general-foreground',
                      TEXT,
                      'truncate font-semibold text-2xl md:font-semibold md:text-2xl'
                    )}
                  >
                    {project.name}
                  </p>
                </h1>
                <p
                  className={cn(
                    TEXT,
                    'shrink-0 rounded-sm bg-general-background-alt px-2 py-0.5 font-medium text-general-muted-foreground text-xs leading-normal'
                  )}
                >
                  {project.symbol}
                </p>
              </div>
              {socials.length > 0 && (
                <div className='flex flex-wrap items-center gap-3'>
                  {socials.map((social) => (
                    <a
                      key={`${social.type}:${social.value}`}
                      href={social.value}
                      target='_blank'
                      rel='noopener noreferrer'
                      aria-label={`${project.name} ${social.type}`}
                      className='flex size-4 items-center justify-center text-general-muted-foreground transition-opacity duration-100 ease-linear hover:opacity-60 [&_svg]:size-3.5'
                    >
                      {socialIcon(social.type)}
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className='flex min-w-0'>
            <div className='grid w-full min-w-0 grid-cols-2 gap-3 md:flex md:w-auto md:items-stretch md:gap-6'>
              <Stat label='Price (USD)' tooltip='Current token price and its 24-hour change'>
                <div className='flex flex-wrap items-baseline gap-x-1.5'>
                  <Value>{priceUsd === null ? '—' : usd(priceUsd)}</Value>
                  {change24hPct !== null && (
                    <div className='inline-flex items-baseline gap-1'>
                      <p className={cn(TEXT, 'font-medium text-xs leading-normal', change(change24hPct))}>
                        {pct(change24hPct / 100, true, 2)}
                      </p>
                      <p className={cn(TEXT, 'text-general-muted-foreground text-xs leading-normal')}>24H</p>
                    </div>
                  )}
                </div>
              </Stat>
              <Divider />
              <Stat label='FDV' tooltip='Fully diluted valuation'>
                <Value>{project.fdvUsd === null ? '—' : usdCompact(project.fdvUsd)}</Value>
              </Stat>
              <Divider />
              <Stat label='NAV/AS' tooltip='Net asset value per adjusted share'>
                <Value>{project.navAsUsd === null ? '—' : usd(project.navAsUsd)}</Value>
              </Stat>
              <Divider />
              <Stat label='Prem/Disc' tooltip='Market price premium or discount to NAV/AS'>
                <Value className={change(project.premiumPct)}>
                  {project.premiumPct === null ? '—' : pct(project.premiumPct / 100, true, 2)}
                </Value>
              </Stat>
            </div>
          </div>
        </div>

        <div className='md:-mt-3 flex flex-col gap-3 md:h-12 md:flex-row md:items-end md:justify-between md:gap-6 group-data-[stuck=true]:md:items-center'>
          <div className='order-2 hidden min-w-0 items-center gap-2.5 md:order-1 group-data-[stuck=true]:md:flex'>
            {project.imageUrl && (
              <div className='flex size-7 shrink-0 items-center justify-center overflow-hidden rounded-md border border-general-border bg-general-background'>
                {/* biome-ignore lint/performance/noImgElement: remote project logos, as on 01resolved.com */}
                <img
                  src={project.imageUrl}
                  alt={`${project.name} logo`}
                  width={28}
                  height={28}
                  referrerPolicy='no-referrer'
                  className='object-contain'
                />
              </div>
            )}
            <p className={cn('text-general-foreground', TEXT, 'truncate font-semibold text-base')}>{project.name}</p>
            <p
              className={cn(
                TEXT,
                'shrink-0 rounded-sm bg-general-background-alt px-2 py-0.5 font-medium text-general-muted-foreground text-xs leading-normal'
              )}
            >
              {project.symbol}
            </p>
          </div>
          <div className='order-3 hidden min-w-0 flex-1 justify-end group-data-[stuck=true]:xl:flex'>
            <div className='flex items-center gap-4'>
              <Compact label='Price (USD)'>{priceUsd === null ? '—' : usd(priceUsd)}</Compact>
              <div className='h-4 w-px bg-general-border' />
              <Compact label='NAV/AS'>{project.navAsUsd === null ? '—' : usd(project.navAsUsd)}</Compact>
              <div className='h-4 w-px bg-general-border' />
              <Compact label='Prem/Disc' className={change(project.premiumPct)}>
                {project.premiumPct === null ? '—' : pct(project.premiumPct / 100, true, 2)}
              </Compact>
            </div>
          </div>
          <nav className='order-2 min-w-0 overflow-x-auto [scrollbar-width:none] md:order-1 group-data-[stuck=true]:md:hidden'>
            {/* These leave this Next app behind the proxy, so they need document navigation. */}
            <div className='flex'>
              <div className='flex h-[2.813rem] flex-1 overflow-x-scroll p-0.25 shadow-[0rem_0rem_1.25rem_.125rem_rgba(185_185_185_0.25)] [scrollbar-width:none] md:flex-none [&::-webkit-scrollbar]:hidden'>
                {tabs.map((tab) => (
                  <a
                    key={tab.label}
                    href={tab.href}
                    aria-current={tab.active ? 'page' : undefined}
                    className='relative z-0 flex flex-1 cursor-pointer items-center justify-center rounded-lg px-4 py-3 shadow-[0px_0px_20px_2px_rgba(185_185_185_0.25)] transition-all'
                  >
                    <div
                      className={cn(
                        'flex flex-nowrap items-center justify-start gap-2',
                        tab.active ? 'text-general-foreground' : 'text-general-muted-foreground'
                      )}
                    >
                      {tab.icon}
                      <p
                        className={cn(
                          TEXT,
                          'text-nowrap font-medium text-sm leading-normal',
                          tab.active ? 'text-general-foreground' : 'text-general-muted-foreground'
                        )}
                      >
                        {tab.label}
                      </p>
                    </div>
                    {tab.active && (
                      <div className='absolute bottom-0 z-[-1] h-px w-full rounded-none bg-general-foreground' />
                    )}
                  </a>
                ))}
              </div>
            </div>
          </nav>
          <div className='order-1 flex shrink-0 items-center gap-2 md:order-4 md:pb-2.5 group-data-[stuck=true]:md:pb-0'>
            {/* Rendered by the main app's BFF, relative behind the proxy and explicit-origin in standalone mode. */}
            <Snapshot
              imagePath={`/api/share/snapshot?type=dao-project&slug=${encodeURIComponent(project.slug)}`}
              shareText=''
              sharePath={siteHref(`/${project.slug}/overview`)}
              linkLabel='Link to project overview'
              title={`Share ${project.name} Snapshot`}
              imageAlt={`${project.name} snapshot`}
              downloadName={`${project.slug}-snapshot.png`}
              buttonSize='default'
              className='flex-1 md:flex-none'
            />
            <a
              href={`https://jup.ag/tokens/${project.mint}`}
              target='_blank'
              rel='noopener noreferrer'
              className={buttonClass('default', 'default', 'flex-1 md:flex-none')}
            >
              <p className={cn(TEXT, 'font-semibold text-general-primary-foreground text-sm leading-normal')}>
                Buy {project.symbol}
              </p>
              <SquareArrowOutUpRight />
            </a>
          </div>
        </div>
      </div>
    </StickyHeader>
  );
}
