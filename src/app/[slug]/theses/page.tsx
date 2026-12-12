import { PenLine } from 'lucide-react';
import Link from 'next/link';
import { amount, conditionText, date, target } from '@/features/theses/format';
import { loadProject, scored } from '@/features/theses/load';
import { ResultBadge, StanceTag } from '@/features/theses/parts';
import { buttonClass, Card, cn, MetricCard, SectionHeading } from '@/features/theses/ui';
import { dayOf, daysBetween } from '@/lib/days';
import { db } from '@/lib/db';
import { hitRecords, listTheses } from '@/lib/theses';

type Filter = 'all' | 'proposals' | 'token';

export default async function ThesesPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ on?: string }>;
}) {
  const { slug } = await params;
  const on = (await searchParams).on;
  const filter: Filter = on === 'proposals' || on === 'token' ? on : 'all';
  const { project } = await loadProject(slug);
  const theses = await scored(await listTheses(db(), { projectSlug: slug }));
  const records = await hitRecords(db(), [...new Set(theses.map((t) => t.wallet))]);

  const open = theses.filter((t) => !t.result);
  const checked = theses.filter((t) => t.result);
  const hits = checked.filter((t) => t.result?.result === 'hit').length;
  const nextCheck = open.map((t) => t.checkDate).sort()[0];
  const today = dayOf(Date.now());

  const counts: Record<Filter, number> = {
    all: theses.length,
    proposals: theses.filter((t) => t.proposal).length,
    token: theses.filter((t) => !t.proposal).length,
  };
  const shown = theses.filter((t) => filter === 'all' || (filter === 'proposals') === (t.proposal !== null));
  const filters: { key: Filter; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'proposals', label: 'On proposals' },
    { key: 'token', label: `On ${project.symbol}` },
  ];

  return (
    <div className='space-y-10 py-4 md:py-6'>
      <div className='space-y-4'>
        <SectionHeading
          action={
            <div className='flex gap-2'>
              <Link href={`/${slug}/theses/replay`} className={buttonClass('outline')}>
                Replay a call
              </Link>
              <Link href={`/${slug}/theses/new`} className={buttonClass()}>
                <PenLine />
                Write a thesis
              </Link>
            </div>
          }
        >
          Theses
        </SectionHeading>
        <p className='max-w-2xl text-general-muted-foreground text-sm'>
          Price calls on {project.symbol}, signed by the author&apos;s wallet and scored on the CoinGecko price at 00:00
          UTC on the check date. Each call shows what the author held when they posted it.
        </p>
      </div>

      <div className='grid gap-3 md:grid-cols-3'>
        <MetricCard label='Open calls' value={open.length} note='Waiting for their check date' />
        <MetricCard
          label='Checked calls'
          value={checked.length}
          note={checked.length ? `${hits} hit, ${checked.length - hits} missed` : 'None checked yet'}
        />
        <MetricCard
          label='Next check'
          value={nextCheck ? date(nextCheck) : '—'}
          note={nextCheck ? `In ${daysBetween(today, nextCheck)} days, at 00:00 UTC` : 'No open calls'}
        />
      </div>

      <div className='space-y-4'>
        <nav className='flex gap-1'>
          {filters.map((f) => (
            <Link
              key={f.key}
              href={f.key === 'all' ? `/${slug}/theses` : `/${slug}/theses?on=${f.key}`}
              aria-current={filter === f.key ? 'page' : undefined}
              className={cn(
                'rounded-md px-3 py-1.5 font-medium text-sm',
                filter === f.key
                  ? 'bg-general-background text-general-foreground shadow-xs'
                  : 'text-general-muted-foreground hover:text-general-foreground'
              )}
            >
              {f.label} <span className='text-general-muted-foreground tabular-nums'>{counts[f.key]}</span>
            </Link>
          ))}
        </nav>

        {shown.length === 0 ? (
          <Card className='flex flex-col items-center gap-3 py-12 text-center'>
            <p className='font-medium text-general-foreground'>No theses here yet</p>
            <p className='max-w-sm text-general-muted-foreground text-sm'>
              Make the first call on {project.symbol}: a price, a check date and why. Your wallet signs it, and it stays
              as written.
            </p>
            <Link href={`/${slug}/theses/new`} className={buttonClass()}>
              Write a thesis
            </Link>
          </Card>
        ) : (
          <Card className='p-0'>
            <ul>
              {shown.map((t) => {
                const record = records.get(t.wallet);
                return (
                  <li key={t.id} className='border-b border-b-general-border last:border-0'>
                    <Link
                      href={`/${slug}/theses/${t.id}`}
                      className='flex flex-col gap-3 p-4 transition-colors hover:bg-muted md:flex-row md:items-center md:justify-between'
                    >
                      <div className='min-w-0 space-y-1.5'>
                        <div className='flex flex-wrap items-center gap-2'>
                          <StanceTag thesis={t} />
                          <span className='font-medium text-general-foreground'>{t.title}</span>
                        </div>
                        {t.proposal && (
                          <p className='truncate text-general-muted-foreground text-xs'>On: {t.proposal.title}</p>
                        )}
                        <p className='text-general-muted-foreground text-xs'>
                          <span className='font-medium text-general-foreground'>@{t.handle}</span>
                          {record && record.checked > 0 && ` · ${record.hits} of ${record.checked} hit`}
                          {' · '}
                          {t.holdingAtPost > 0
                            ? `Held ${amount(t.holdingAtPost)} ${t.symbol} when posted`
                            : `Held no ${t.symbol} when posted`}
                          {' · '}
                          {date(t.postedAt)}
                        </p>
                      </div>
                      <div className='flex shrink-0 items-center gap-4'>
                        <span className='text-sm tabular-nums'>
                          {conditionText(t.condition)} {target(t.targetUsd)} on {date(t.checkDate)}
                        </span>
                        <ResultBadge thesis={t} />
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Card>
        )}
      </div>
    </div>
  );
}
