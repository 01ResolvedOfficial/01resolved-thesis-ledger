import { Clock, Coins, Fingerprint, History, Receipt, Target, Wallet } from 'lucide-react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CallChart } from '@/features/theses/CallChart';
import {
  amount,
  conditionText,
  date,
  figure,
  pct,
  share,
  shortKey,
  stamp,
  target as targetText,
  usd,
} from '@/features/theses/format';
import { chartPoints, loadProject, scored } from '@/features/theses/load';
import { HitRate, Pnl, StanceTag } from '@/features/theses/parts';
import { SignedMessage } from '@/features/theses/SignedMessage';
import { Snapshot } from '@/features/theses/Snapshot';
import { ThesisText } from '@/features/theses/ThesisText';
import {
  BackLink,
  Card,
  CardLabel,
  cn,
  Muted,
  num,
  PillLink,
  PillTabs,
  Rule,
  StatRow,
  Table,
  Td,
  TextLink,
  Th,
  Tr,
  toneText,
} from '@/features/theses/ui';
import { progressToTarget, requiredMove, sha256Hex } from '@/lib/calls';
import { addDays, dayOf, dayStartMs, daysBetween } from '@/lib/days';
import { db } from '@/lib/db';
import { pnlAt } from '@/lib/pnl';
import { replayWindows } from '@/lib/replay';
import { marketData } from '@/lib/services';
import { getThesis, hitRecords } from '@/lib/theses';

const TRADE_ROWS = 4;
const TEXT = 'font-open-sauce-one leading-normal';

// A posted thesis is a signed record, frozen at posting. Only today's price is live: it moves
// the chart, the progress bar and Needs until the check date.
/** The link preview is the thesis snapshot, as 01resolved.com previews a proposal with its own. */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; id: string }>;
}): Promise<Metadata> {
  const { slug, id } = await params;
  const t = await getThesis(db(), id);
  if (!t || t.projectSlug !== slug) return {};
  const image = { url: `/${slug}/theses/api/snapshot/${id}?theme=dark`, width: 1200, height: 630, alt: t.title };
  const description = `${t.symbol} ${conditionText(t.condition)} ${targetText(t.targetUsd)} by ${date(t.checkDate)}. A wallet-signed call on 01Resolved.`;
  return {
    title: `${t.title} | Theses | 01Resolved`,
    description,
    openGraph: { title: t.title, description, images: [image] },
    twitter: { card: 'summary_large_image', title: t.title, description, images: [image] },
  };
}

export default async function ThesisPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; id: string }>;
  searchParams: Promise<{ tab?: string; trades?: string }>;
}) {
  const { slug, id } = await params;
  const query = await searchParams;
  const tab = query.tab === 'trades' ? 'trades' : 'thesis';
  const allTrades = query.trades === 'all';
  const found = await getThesis(db(), id);
  if (!found || found.projectSlug !== slug) notFound();
  const { spot } = await loadProject(slug);
  const [[t], chart, prices, trades, records] = await Promise.all([
    scored([found]),
    chartPoints(slug, found.mint, spot?.usd ?? null),
    marketData().dailyPrices(found.mint),
    marketData()
      .walletTrades(found.wallet, found.mint, addDays(dayOf(Date.parse(found.postedAt)), -30))
      .catch(() => null),
    hitRecords(db(), [found.wallet]),
  ]);
  if (!t) notFound();

  const target = Number(t.targetUsd);
  const postedMs = Date.parse(t.postedAt);
  const horizon = daysBetween(dayOf(postedMs), t.checkDate);
  const replay = replayWindows(prices, t.condition, target / t.priceAtPost, horizon);
  const record = records.get(t.wallet);
  // The same hash of the text the wallet signed, so anyone can check the body was not altered.
  const fingerprint = await sha256Hex(t.body);
  const since = trades?.filter((tr) => Date.parse(tr.at) >= postedMs).length ?? 0;
  const rows = trades ? (allTrades ? trades : trades.slice(0, TRADE_ROWS)) : [];

  // Where the price stands between posting and target: today's while open, the scored one after.
  const now = t.result ? t.result.priceAtCheck : (spot?.usd ?? null);
  const progress = now === null ? 0 : progressToTarget(t.priceAtPost, now, target);
  const tone = t.result ? (t.result.result === 'hit' ? 'positive' : 'negative') : 'pending';
  const verdict = t.result ? (t.result.result === 'hit' ? 'Hit' : 'Missed') : 'Open';

  // The holding frozen at posting, priced at posting, now (or at check) and at the target. Only the
  // part with a known cost is priced; the card shows that share beside it.
  const held = { avgBuyUsd: t.avgBuyAtPost, knownAmount: t.holdingAtPost * t.costKnownAtPost };
  const atPost = pnlAt(held, t.priceAtPost);
  const atNow = now === null ? null : pnlAt(held, now);
  const atTarget = pnlAt(held, target);

  return (
    <div className='space-y-6 py-4 md:py-6'>
      <BackLink href={`/${slug}/theses`} />

      <div className='flex flex-col gap-3'>
        <h2 className={cn(TEXT, 'font-medium text-general-foreground text-xl md:text-2xl')}>{t.title}</h2>
        <div className={cn(TEXT, 'flex flex-wrap items-center gap-x-4 gap-y-1 text-xs')}>
          <span className='text-general-muted-foreground'>
            By{' '}
            <TextLink href={`/${slug}/theses/author/${t.handle}`} className='font-medium text-general-foreground'>
              @{t.handle}
            </TextLink>
            {record && record.checked > 0 && `, ${record.hits} of ${record.checked} calls hit`}
          </span>
          <span className='text-general-muted-foreground'>
            Posted <span className='font-medium text-general-foreground'>{stamp(t.postedAt)}</span>
          </span>
          <span className='text-general-muted-foreground'>
            {t.result ? 'Ended' : 'Ends'}{' '}
            <span className='font-medium text-general-foreground'>{date(t.checkDate)}, 00:00 UTC</span>
          </span>
          <span className='ml-auto'>
            <Snapshot
              imagePath={`/${slug}/theses/api/snapshot/${t.id}`}
              shareText={`${t.title}: ${t.symbol} ${conditionText(t.condition)} ${targetText(t.targetUsd)} by ${date(t.checkDate)}`}
            />
          </span>
        </div>
        {t.proposal && (
          <div className='flex flex-wrap items-center gap-2'>
            <StanceTag thesis={t} />
            <a
              href={`https://01resolved.com/${slug}/proposals/${t.proposal.publicKey}`}
              className={cn(TEXT, 'text-general-hyperlink text-xs underline-offset-2 hover:underline')}
            >
              On proposal: {t.proposal.title}
            </a>
          </div>
        )}
      </div>

      <div className='grid grid-cols-1 gap-4 lg:grid-cols-10'>
        <div className='col-span-1 flex flex-col gap-4 lg:col-span-7'>
          {/* Grows to the height of the cards beside it. */}
          <Card className='flex flex-1 flex-col'>
            <CallChart
              chart={chart}
              targetUsd={target}
              startMs={postedMs}
              startLabel='Posted'
              checkMs={dayStartMs(t.checkDate)}
              todayMs={Date.now()}
            />
          </Card>
        </div>

        <div className='col-span-1 flex flex-col gap-4 lg:col-span-3'>
          <Card className='flex flex-col gap-4'>
            <div className='flex items-baseline justify-between gap-3'>
              <p className={cn(TEXT, 'font-medium text-lg', toneText[tone])}>{verdict}</p>
              <Muted>{t.result ? `Ended ${date(t.checkDate)}` : `Ends ${date(t.checkDate)}`}</Muted>
            </div>
            <p className={cn(TEXT, 'font-medium text-base text-general-foreground')}>
              {t.symbol} {conditionText(t.condition)} {targetText(t.targetUsd)}
            </p>
            <div className='flex flex-col gap-1.5'>
              <div className={cn(TEXT, 'flex justify-between text-general-muted-foreground text-xs')}>
                <span>Posted {usd(t.priceAtPost)}</span>
                <span>Target {targetText(t.targetUsd)}</span>
              </div>
              <div className='h-2 w-full overflow-hidden rounded-full bg-general-unofficial-accent-2'>
                <div
                  className={cn(
                    'h-full rounded-full',
                    tone === 'positive'
                      ? 'bg-semantic-success-foreground'
                      : tone === 'negative'
                        ? 'bg-semantic-error-foreground'
                        : 'bg-general-foreground'
                  )}
                  style={{ width: `${progress * 100}%` }}
                />
              </div>
              <p className={cn(TEXT, 'text-center text-general-muted-foreground text-xs')}>
                {t.result
                  ? `Scored at ${usd(t.result.priceAtCheck)}`
                  : now === null
                    ? 'Today’s price is not available'
                    : `${pct(requiredMove(now, target), true)} from target`}
              </p>
            </div>
            <Rule />
            <div className='flex flex-col gap-2.5'>
              <StatRow label='Past odds' icon={<History />}>
                <HitRate
                  slug={slug}
                  condition={t.condition}
                  targetUsd={t.targetUsd}
                  horizon={horizon}
                  today={dayOf(Date.now())}
                  hits={replay.hits}
                  windows={replay.windows}
                />
              </StatRow>
            </div>
          </Card>

          <Card className='flex flex-col gap-3'>
            <CardLabel>
              <TextLink href={`/${slug}/theses/author/${t.handle}`} className='text-general-foreground'>
                @{t.handle}
              </TextLink>
            </CardLabel>
            {/* The author's record across every token: the first thing to weigh before the call itself. */}
            <div className='flex items-end justify-between gap-3'>
              <div className='flex flex-col gap-0.5'>
                <Muted>Hit rate</Muted>
                <span className={cn(TEXT, 'font-medium text-2xl text-general-foreground tabular-nums')}>
                  {record && record.checked > 0 ? share(record.hits / record.checked) : '—'}
                </span>
              </div>
              <Muted className='text-right'>
                {record && record.checked > 0 ? (
                  <>
                    {record.hits} of {record.checked} checked calls hit
                    <br />
                    {record.posted - record.checked} still open
                  </>
                ) : (
                  'No calls checked yet'
                )}
              </Muted>
            </div>
            <Rule />
            <div className='flex flex-col gap-2.5'>
              <StatRow label='Wallet' icon={<Wallet />}>
                <a href={`https://solscan.io/account/${t.wallet}`} className='hover:underline'>
                  {shortKey(t.wallet)}
                </a>
              </StatRow>
              <StatRow label='Held at posting' icon={<Coins />}>
                {amount(t.holdingAtPost)} {t.symbol}
              </StatRow>
              {t.holdingAtPost > 0 && (
                <>
                  <StatRow label='Value at posting' icon={<Coins />}>
                    {usd(t.holdingAtPost * t.priceAtPost)}
                  </StatRow>
                  <StatRow label='Avg. buy price' icon={<Receipt />}>
                    {t.avgBuyAtPost === null ? '—' : usd(t.avgBuyAtPost)}
                  </StatRow>
                  <StatRow label='Cost known for' icon={<Receipt />}>
                    {share(t.costKnownAtPost)} of holding
                  </StatRow>
                  {atPost && (
                    <StatRow label='PnL at posting' icon={<Clock />}>
                      <Pnl usd={atPost.usd} ofCost={atPost.pct} />
                    </StatRow>
                  )}
                  {atNow && (
                    <StatRow label={t.result ? 'PnL at check' : 'PnL today'} icon={<Clock />}>
                      <Pnl usd={atNow.usd} ofCost={atNow.pct} />
                    </StatRow>
                  )}
                  {atTarget && (
                    <StatRow label='PnL if it hits' icon={<Target />}>
                      <Pnl usd={atTarget.usd} ofCost={atTarget.pct} />
                    </StatRow>
                  )}
                </>
              )}
              <StatRow label={`${t.symbol} trades since posting`} icon={<History />}>
                {trades === null ? '—' : since}
              </StatRow>
            </div>
            <Rule />
            <div className='flex flex-col gap-2.5'>
              <StatRow label='Signed' icon={<Clock />}>
                {stamp(t.postedAt)}
              </StatRow>
              <StatRow label='Fingerprint' icon={<Fingerprint />}>
                <span title={`SHA-256 of the thesis text: ${fingerprint}`}>
                  {fingerprint.slice(0, 6)}…{fingerprint.slice(-6)}
                </span>
              </StatRow>
            </div>
            <SignedMessage message={t.message} />
          </Card>
        </div>
      </div>

      {/* Full width under the chart and its cards, like a proposal's Analysis tabs. */}
      <div className='flex flex-col gap-4'>
        <PillTabs className='w-fit'>
          <PillLink href={`/${slug}/theses/${t.id}`} active={tab === 'thesis'}>
            Thesis
          </PillLink>
          <PillLink href={`/${slug}/theses/${t.id}?tab=trades`} active={tab === 'trades'}>
            Trades {trades?.length ? trades.length : ''}
          </PillLink>
        </PillTabs>
        <Card className='flex flex-col gap-4'>
          {tab === 'thesis' ? (
            <>
              <ThesisText
                body={t.body}
                imageSrc={(h) => `/${slug}/theses/api/images/${h}`}
                vars={Object.fromEntries(
                  (t.figures?.values ?? []).map((f) => [
                    f.id,
                    { label: f.label, value: figure(f), when: stamp(t.figures?.at ?? t.postedAt) },
                  ])
                )}
              />
              {t.figures && (
                <>
                  <Rule />
                  <Muted>01Resolved Data as of posting, {stamp(t.figures.at)}</Muted>
                </>
              )}
            </>
          ) : (
            <>
              <div className='flex flex-wrap items-baseline justify-between gap-2'>
                <CardLabel>
                  @{t.handle}&apos;s trades in {t.symbol}
                </CardLabel>
                <Muted>From 30 days before posting. {since} since posting.</Muted>
              </div>
              {trades === null ? (
                <Muted>Trades could not be loaded right now.</Muted>
              ) : rows.length === 0 ? (
                <Muted>No swaps in the 30 days before posting or since.</Muted>
              ) : (
                <Table>
                  <thead>
                    <tr>
                      <Th>Date</Th>
                      <Th>Side</Th>
                      <Th className='text-right'>Amount</Th>
                      <Th className='text-right'>Price</Th>
                      <Th className='text-right'>Value</Th>
                      <Th className='text-right'>Venue</Th>
                    </tr>
                  </thead>
                  <tbody className='[&_tr:last-child]:border-0'>
                    {rows.map((tr) => (
                      <Tr key={tr.txHash}>
                        <Td>
                          <a href={`https://solscan.io/tx/${tr.txHash}`} className='hover:underline'>
                            {date(tr.at)}
                          </a>
                        </Td>
                        <Td className={toneText[tr.side === 'buy' ? 'positive' : 'negative']}>
                          {tr.side === 'buy' ? 'Buy' : 'Sell'}
                        </Td>
                        <Td className={num}>
                          {amount(tr.amount)} {t.symbol}
                        </Td>
                        <Td className={num}>{usd(tr.priceUsd)}</Td>
                        <Td className={cn(num, 'font-medium')}>{usd(tr.valueUsd)}</Td>
                        <Td className='text-right'>{tr.venue}</Td>
                      </Tr>
                    ))}
                  </tbody>
                </Table>
              )}
              {trades && trades.length > TRADE_ROWS && !allTrades && (
                <TextLink href={`/${slug}/theses/${t.id}?tab=trades&trades=all`} className='w-fit font-medium text-sm'>
                  Show all {trades.length} trades
                </TextLink>
              )}
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
