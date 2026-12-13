import Link from 'next/link';
import { amount, conditionText, date, pct, target, usd } from '@/features/theses/format';
import { InfoTip } from '@/features/theses/InfoTip';
import { ChevronDown, Plus, SquareDashedMousePointer } from '@/features/theses/icons';
import { loadProject, scored } from '@/features/theses/load';
import { ResultBadge, StanceTag } from '@/features/theses/parts';
import { Blank, buttonClass, Card, cn, num, PillLink, PillTabs, Table, Td, Th, Tr } from '@/features/theses/ui';
import { requiredMove } from '@/lib/calls';
import { db } from '@/lib/db';
import { hitRecords, listTheses } from '@/lib/theses';

type Filter = 'all' | 'proposals' | 'token';
type Status = 'all' | 'open' | 'checked';

const STATUSES: Record<Status, string> = { all: 'All', open: 'Open', checked: 'Checked' };

/** A small menu of links, as the Sort and Status menus on the Paper list. */
function Menu({ label, value, options }: { label: string; value: string; options: { href: string; label: string }[] }) {
  return (
    <details className='group relative'>
      <summary className='flex cursor-pointer list-none items-center gap-1 font-open-sauce-one text-general-muted-foreground text-sm leading-normal [&::-webkit-details-marker]:hidden'>
        {label}: <span className='font-medium text-general-foreground'>{value}</span>
        <ChevronDown className='size-3.5 transition-transform group-open:rotate-180' />
      </summary>
      <ul className='absolute top-full left-0 z-50 mt-2 sm:right-0 sm:left-auto flex min-w-40 flex-col rounded-md border border-general-border bg-card-card p-2 shadow-xl'>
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
const CELL = cn(TEXT, 'text-general-foreground text-sm');
const MUTED_CELL = cn(TEXT, 'text-general-muted-foreground text-sm');

export default async function ThesesPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ on?: string; status?: string }>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const filter: Filter = query.on === 'proposals' || query.on === 'token' ? query.on : 'all';
  const status: Status = query.status === 'open' || query.status === 'checked' ? query.status : 'all';
  const href = (next: { on?: Filter; status?: Status }) => {
    const q = new URLSearchParams();
    const o = next.on ?? filter;
    const st = next.status ?? status;
    if (o !== 'all') q.set('on', o);
    if (st !== 'all') q.set('status', st);
    const qs = q.toString();
    return `/${slug}/theses${qs ? `?${qs}` : ''}`;
  };
  const { project, spot } = await loadProject(slug);
  const theses = await scored(await listTheses(db(), { projectSlug: slug }));
  const records = await hitRecords(db(), [...new Set(theses.map((t) => t.wallet))]);

  const onProposals = theses.filter((t) => t.proposal !== null).length;

  // Open calls first, soonest check first, then checked calls, latest first.
  const shown = theses
    .filter((t) => filter === 'all' || (filter === 'proposals') === (t.proposal !== null))
    .filter((t) => status === 'all' || (status === 'checked') === (t.result !== null))
    .toSorted((a, b) => {
      if (!a.result !== !b.result) return a.result ? 1 : -1;
      return a.result ? b.checkDate.localeCompare(a.checkDate) : a.checkDate.localeCompare(b.checkDate);
    });
  const filters: { key: Filter; label: string; count: number }[] = [
    { key: 'all', label: 'All', count: theses.length },
    { key: 'proposals', label: 'Proposals', count: onProposals },
    { key: 'token', label: project.symbol, count: theses.length - onProposals },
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
        <div className='flex items-center gap-2'>
          <h2 className={cn(TEXT, 'font-semibold text-base text-general-foreground md:text-xl')}>Theses</h2>
          <InfoTip
            title='Theses'
            summary={`Price calls on ${project.name}, each with a check date and the reasoning behind it.`}
            sections={[
              {
                title: 'How a call is scored',
                body: 'On the CoinGecko price at 00:00 UTC on the check date. At or above the target is a hit for a call above; at or below for a call below.',
              },
              {
                title: 'Signed and permanent',
                body: "The author's wallet signs each thesis. Once posted it cannot be edited or deleted, so every call stays on the record.",
              },
              {
                title: 'Holdings',
                body: `What the author held when they posted, read from their wallet, so you can see if they gain when the call hits.`,
              },
            ]}
          />
        </div>
        {write}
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
          {/* Keyed by the choice, so the menu closes once a choice loads. */}
          <Menu
            key={status}
            label='Status'
            value={STATUSES[status]}
            options={(Object.keys(STATUSES) as Status[]).map((k) => ({
              href: href({ status: k }),
              label: STATUSES[k],
            }))}
          />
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
          <Table>
            <thead>
              <tr>
                <Th>Thesis</Th>
                <Th>Author</Th>
                <Th>On</Th>
                <Th>Call</Th>
                <Th>Check Date</Th>
                <Th className={num}>Price</Th>
                <Th className={num}>Needs</Th>
                <Th className={num}>Holds</Th>
                <Th>Posted</Th>
                <Th>Status</Th>
              </tr>
            </thead>
            <tbody>
              {shown.map((t) => {
                const record = records.get(t.wallet);
                // Open: today's price and the move still needed. Checked: the price it was scored on.
                const price = t.result ? t.result.priceAtCheck : (spot?.usd ?? null);
                const needs = !t.result && spot ? requiredMove(spot.usd, Number(t.targetUsd)) : null;
                return (
                  <Tr key={t.id}>
                    <Td className='max-w-72'>
                      <Link
                        href={`/${slug}/theses/${t.id}`}
                        className={cn(
                          TEXT,
                          'block truncate font-medium text-general-foreground text-sm hover:underline'
                        )}
                        title={t.title}
                      >
                        {t.title}
                      </Link>
                    </Td>
                    <Td>
                      <Link
                        href={`/${slug}/theses/author/${t.handle}`}
                        className={cn(CELL, 'hover:underline')}
                        title={record && record.checked > 0 ? `${record.hits} of ${record.checked} hit` : undefined}
                      >
                        @{t.handle}
                      </Link>
                    </Td>
                    <Td className='max-w-56'>
                      {t.proposal ? (
                        <span className='flex items-center gap-2'>
                          <StanceTag thesis={t} />
                          <span className={cn(MUTED_CELL, 'truncate')} title={t.proposal.title}>
                            {t.proposal.title}
                          </span>
                        </span>
                      ) : (
                        <span className={MUTED_CELL}>{project.symbol}</span>
                      )}
                    </Td>
                    <Td className={CELL}>
                      {conditionText(t.condition).replace(/^./, (c) => c.toUpperCase())} {target(t.targetUsd)}
                    </Td>
                    <Td className={CELL}>{date(t.checkDate)}</Td>
                    <Td className={cn(CELL, num)}>{price === null ? '—' : usd(price)}</Td>
                    <Td className={cn(CELL, num)}>{needs === null ? '—' : pct(needs, true)}</Td>
                    <Td className={cn(MUTED_CELL, num)}>
                      {t.holdingAtPost > 0 ? `${amount(t.holdingAtPost)} ${t.symbol}` : 'None'}
                    </Td>
                    <Td className={MUTED_CELL}>{date(t.postedAt)}</Td>
                    <Td>
                      <ResultBadge thesis={t} />
                    </Td>
                  </Tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  );
}
