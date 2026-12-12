import { ChevronDown, Plus, ScrollText, SquareDashedMousePointer } from 'lucide-react';
import Link from 'next/link';
import { amount, conditionText, date, pct, share, target, usd } from '@/features/theses/format';
import { loadProject, scored } from '@/features/theses/load';
import { ResultBadge, StanceTag } from '@/features/theses/parts';
import {
  Blank,
  buttonClass,
  Card,
  cn,
  MetricCard,
  Muted,
  PillLink,
  PillTabs,
  toneOf,
  toneText,
} from '@/features/theses/ui';
import { requiredMove } from '@/lib/calls';
import { db } from '@/lib/db';
import { hitRecords, listTheses, type Thesis } from '@/lib/theses';

type Filter = 'all' | 'proposals' | 'token';
type Status = 'all' | 'open' | 'checked';
type Sort = 'check' | 'new';

const STATUSES: Record<Status, string> = { all: 'All', open: 'Open', checked: 'Checked' };
const SORTS: Record<Sort, string> = { check: 'Checked soon', new: 'Newest' };

/** A small menu of links, as the Sort and Status menus on the Paper list. */
function Menu({ label, value, options }: { label: string; value: string; options: { href: string; label: string }[] }) {
  return (
    <details className='group relative'>
      <summary className='flex cursor-pointer list-none items-center gap-1 font-open-sauce-one text-general-muted-foreground text-sm leading-normal [&::-webkit-details-marker]:hidden'>
        {label}: <span className='font-medium text-general-foreground'>{value}</span>
        <ChevronDown className='size-3.5 transition-transform group-open:rotate-180' />
      </summary>
      <ul className='absolute top-full right-0 z-50 mt-2 flex min-w-40 flex-col rounded-md border border-general-border bg-card-card p-2 shadow-xl'>
        {options.map((o) => (
          <li key={o.href}>
            <Link
              href={o.href}
              className={cn(
                'block w-full rounded-md px-2 py-1.5 font-open-sauce-one text-sm leading-normal hover:bg-general-unofficial-accent-2',
                o.label === value ? 'font-medium text-general-foreground' : 'text-general-muted-foreground'
              )}
            >
              {o.label}
            </Link>
          </li>
        ))}
      </ul>
    </details>
  );
}

const TEXT = 'font-open-sauce-one leading-normal';

/** The author's paper PnL when they posted; null when no cost is known. */
const pnlAtPost = (t: Thesis): number | null =>
  t.holdingAtPost > 0 && t.avgBuyAtPost && t.costKnownAtPost > 0 ? t.priceAtPost / t.avgBuyAtPost - 1 : null;

export default async function ThesesPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ on?: string; status?: string; sort?: string }>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const filter: Filter = query.on === 'proposals' || query.on === 'token' ? query.on : 'all';
  const status: Status = query.status === 'open' || query.status === 'checked' ? query.status : 'all';
  const sort: Sort = query.sort === 'new' ? 'new' : 'check';
  const href = (next: { on?: Filter; status?: Status; sort?: Sort }) => {
    const q = new URLSearchParams();
    const o = next.on ?? filter;
    const st = next.status ?? status;
    const so = next.sort ?? sort;
    if (o !== 'all') q.set('on', o);
    if (st !== 'all') q.set('status', st);
    if (so !== 'check') q.set('sort', so);
    const qs = q.toString();
    return `/${slug}/theses${qs ? `?${qs}` : ''}`;
  };
  const { project, spot } = await loadProject(slug);
  const theses = await scored(await listTheses(db(), { projectSlug: slug }));
  const records = await hitRecords(db(), [...new Set(theses.map((t) => t.wallet))]);

  const open = theses.filter((t) => !t.result);
  const checked = theses.filter((t) => t.result);
  const hits = checked.filter((t) => t.result?.result === 'hit').length;
  const nextCheck = open.map((t) => t.checkDate).sort()[0];
  const onProposals = theses.filter((t) => t.proposal !== null).length;

  // Checked soon: open calls first, soonest check first, then checked calls, latest first.
  // Newest: latest posted first.
  const shown = theses
    .filter((t) => filter === 'all' || (filter === 'proposals') === (t.proposal !== null))
    .filter((t) => status === 'all' || (status === 'checked') === (t.result !== null))
    .toSorted((a, b) => {
      if (sort === 'new') return b.postedAt.localeCompare(a.postedAt);
      if (!a.result !== !b.result) return a.result ? 1 : -1;
      return a.result ? b.checkDate.localeCompare(a.checkDate) : a.checkDate.localeCompare(b.checkDate);
    });
  const filters: { key: Filter; label: string; count: number }[] = [
    { key: 'all', label: 'All', count: theses.length },
    { key: 'proposals', label: 'On proposals', count: onProposals },
    { key: 'token', label: `On ${project.name}`, count: theses.length - onProposals },
  ];
  const write = (
    <Link href={`/${slug}/theses/new`} className={buttonClass()}>
      <Plus />
      Write a thesis
    </Link>
  );

  return (
    <div className='space-y-4 py-4 md:py-6'>
      <div className='flex flex-wrap items-center justify-between gap-4'>
        <div className='flex flex-wrap items-baseline gap-x-3 gap-y-1'>
          <h2 className={cn(TEXT, 'font-semibold text-base text-general-foreground md:text-xl')}>Theses</h2>
          <p className={cn(TEXT, 'text-general-muted-foreground text-sm')}>
            Price calls on {project.name}, scored on the CoinGecko price.
          </p>
        </div>
        {write}
      </div>

      <div className='grid grid-cols-2 gap-4 md:grid-cols-3'>
        <MetricCard label='Open calls' value={open.length} />
        <MetricCard label='Checked calls' value={checked.length ? `${hits} of ${checked.length} hit` : '0'} />
        <MetricCard label='Next check' value={nextCheck ? date(nextCheck) : '—'} />
      </div>

      <Card className='space-y-2'>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <PillTabs>
            {filters.map((f) => (
              <PillLink key={f.key} href={href({ on: f.key })} active={filter === f.key}>
                {f.label} {f.count}
              </PillLink>
            ))}
          </PillTabs>
          <div className='flex items-center gap-4'>
            <Menu
              label='Sort'
              value={SORTS[sort]}
              options={(Object.keys(SORTS) as Sort[]).map((k) => ({ href: href({ sort: k }), label: SORTS[k] }))}
            />
            <Menu
              label='Status'
              value={STATUSES[status]}
              options={(Object.keys(STATUSES) as Status[]).map((k) => ({
                href: href({ status: k }),
                label: STATUSES[k],
              }))}
            />
          </div>
        </div>

        {shown.length === 0 ? (
          <Blank
            icon={<SquareDashedMousePointer />}
            text={theses.length === 0 ? 'No theses yet' : 'No theses match'}
            subText={
              theses.length === 0
                ? `Make the first call on ${project.name}: a price, a check date and why. Your wallet signs it, and it stays as written.`
                : 'Try another filter.'
            }
            action={theses.length === 0 ? write : undefined}
          />
        ) : (
          <ul className='divide-y divide-general-border'>
            {shown.map((t) => {
              const record = records.get(t.wallet);
              const pnl = pnlAtPost(t);
              return (
                <li
                  key={t.id}
                  className='relative flex flex-col gap-3 py-4 md:flex-row md:items-start md:justify-between'
                >
                  <div className='flex min-w-0 flex-col gap-1.5'>
                    <div
                      className={cn(
                        TEXT,
                        'flex flex-wrap items-center gap-x-2 gap-y-1 text-general-muted-foreground text-xs'
                      )}
                    >
                      <StanceTag thesis={t} />
                      <Link
                        href={`/${slug}/theses/author/${t.handle}`}
                        className='relative z-10 font-medium text-general-foreground text-sm hover:underline'
                      >
                        @{t.handle}
                      </Link>
                      {record && record.checked > 0 && (
                        <span>
                          {record.hits} of {record.checked} hit
                        </span>
                      )}
                      <span>
                        {t.holdingAtPost > 0 ? `Holds ${amount(t.holdingAtPost)} ${t.symbol}` : `No ${t.symbol}`}
                        {pnl !== null && (
                          <>
                            , <span className={toneText[toneOf(pnl)]}>{pct(pnl, true, 2)}</span> on the{' '}
                            {share(t.costKnownAtPost)} with a known cost
                          </>
                        )}
                        {t.holdingAtPost > 0 &&
                          `, ${t.condition === 'at_or_above' ? 'gains' : 'loses'} if the call hits`}
                      </span>
                      <span>{date(t.postedAt)}</span>
                    </div>
                    <Link
                      href={`/${slug}/theses/${t.id}`}
                      className={cn(
                        TEXT,
                        'font-semibold text-base text-general-foreground after:absolute after:inset-0 hover:underline'
                      )}
                    >
                      {t.title}
                    </Link>
                    <p className={cn(TEXT, 'flex items-center gap-1.5 text-general-muted-foreground text-xs')}>
                      {t.proposal && <ScrollText className='size-3.5 shrink-0' />}
                      {t.proposal ? `On proposal: ${t.proposal.title}` : `On ${project.name}`}
                    </p>
                  </div>
                  <div className='flex shrink-0 flex-col gap-1 md:items-end md:text-right'>
                    <ResultBadge thesis={t} />
                    <p className={cn(TEXT, 'font-semibold text-general-foreground text-sm')}>
                      Price {conditionText(t.condition)} {target(t.targetUsd)} on {date(t.checkDate)}
                    </p>
                    <Muted>
                      {t.result
                        ? `Checked ${date(t.checkDate)}, was ${usd(t.result.priceAtCheck)}`
                        : spot
                          ? `Today ${usd(spot.usd)}, needs ${pct(requiredMove(spot.usd, Number(t.targetUsd)), true)}`
                          : 'Waiting for its check date'}
                    </Muted>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
