import { Fingerprint, History, Sprout, Tag, Trophy } from 'lucide-react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import type { Trade } from '@/adapters/market-data';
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
import { InfoTip } from '@/features/theses/InfoTip';
import { Clock, Coins, Lock, SquareArrowOutUpRight, TrendingDown, TrendingUp, Wallet } from '@/features/theses/icons';
import { chartPoints, loadProject, scored, thesisById } from '@/features/theses/load';
import { Pagination } from '@/features/theses/Pagination';
import { HitRate, Pnl, StanceTag } from '@/features/theses/parts';
import { SignedMessage } from '@/features/theses/SignedMessage';
import { Snapshot } from '@/features/theses/Snapshot';
import { ThesisText } from '@/features/theses/ThesisText';
import {
  accuracyTone,
  BackLink,
  Badge,
  Card,
  CardLabel,
  cn,
  MetricCard,
  Muted,
  num,
  PAGE_SIZES,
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
import { dayOf, dayStartMs, daysBetween } from '@/lib/days';
import { db } from '@/lib/db';
import { pnlAt, tradePnl } from '@/lib/pnl';
import { replayWindows } from '@/lib/replay';
import { marketData } from '@/lib/services';
import { siteHref } from '@/lib/site';
import { hitRecords } from '@/lib/theses';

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
  const t = await thesisById(id);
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
  searchParams: Promise<{ tab?: string; page?: string; size?: string }>;
}) {
  const { slug, id } = await params;
  const query = await searchParams;
  const tab = query.tab === 'trades' ? 'trades' : 'thesis';
  const size = PAGE_SIZES.find((s) => String(s) === query.size) ?? PAGE_SIZES[0];
  // Two separate round trips, run side by side.
  const [found, { spot }] = await Promise.all([thesisById(id), loadProject(slug)]);
  if (!found || found.projectSlug !== slug) notFound();
  // Every swap since the token's first CoinGecko price, so the table matches the all-time cost basis.
  // Fetched only on the Trades tab, and streamed in: the rest of the page never waits for it.
  const trades =
    tab === 'trades'
      ? marketData()
          .dailyPrices(found.mint)
          .then((p) =>
            marketData().walletTrades(found.wallet, found.mint, p[0]?.day ?? dayOf(Date.parse(found.postedAt)))
          )
          .catch(() => null)
      : null;
  const [[t], chart, prices, records] = await Promise.all([
    scored([found]),
    chartPoints(slug, found.mint, spot?.usd ?? null),
    marketData().dailyPrices(found.mint),
    hitRecords(db(), [found.wallet]),
  ]);
  if (!t) notFound();

  const target = Number(t.targetUsd);
  const postedMs = Date.parse(t.postedAt);
  const horizon = daysBetween(dayOf(postedMs), t.checkDate);
  const replay = replayWindows(prices, t.condition, target / t.priceAtPost, horizon);
  const record = records.get(t.wallet);
  const accuracy = record?.checked ? accuracyTone(record.hits, record.checked) : 'neutral';
  // The same hash of the text the wallet signed, so anyone can check the body was not altered.
  const fingerprint = await sha256Hex(t.body);
  const page = Math.max(1, Math.floor(Number(query.page)) || 1);

  // Where the price stands between posting and target: today's while open, the scored one after.
  const now = t.result ? t.result.priceAtCheck : (spot?.usd ?? null);
  const progress = now === null ? 0 : progressToTarget(t.priceAtPost, now, target);
  const tone = t.result ? (t.result.result === 'hit' ? 'positive' : 'negative') : 'pending';
  const verdict = t.result ? (t.result.result === 'hit' ? 'Won' : 'Lost') : 'Open';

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
          </span>
          {record?.checked ? (
            <span
              className='text-general-muted-foreground'
              title={`${record.hits} of ${record.checked} checked calls won`}
            >
              Win Rate{' '}
              <span className={cn('font-medium', toneText[accuracy])}>{share(record.hits / record.checked)}</span>
            </span>
          ) : (
            <NewCaller />
          )}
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
              href={siteHref(`/${slug}/proposals/${t.proposal.publicKey}`)}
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
              {/* 01resolved.com's proposal bar: a tinted fill with a solid edge in a bordered track. */}
              <div className='relative h-3 overflow-hidden rounded-full border border-general-border bg-general-background-alt'>
                <div
                  className={cn(
                    'absolute h-full border-r-2',
                    tone === 'negative' ? 'border-data-red bg-data-red/25' : 'border-data-green bg-data-green/25'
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
              <StatRow label='Past Odds' icon={<History />}>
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
            {/* The author's record across every token. */}
            <div className='flex items-baseline justify-between gap-3'>
              <CardLabel>
                <TextLink href={`/${slug}/theses/author/${t.handle}`} className='text-general-foreground'>
                  @{t.handle}
                </TextLink>
              </CardLabel>
              {record && record.checked > 0 ? (
                <span
                  className='flex items-baseline gap-1.5'
                  title={`${record.hits} of ${record.checked} checked calls won`}
                >
                  <span className='text-general-muted-foreground text-xs'>Win Rate</span>
                  <span className={cn(TEXT, 'font-medium text-base tabular-nums', toneText[accuracy])}>
                    {share(record.hits / record.checked)}
                  </span>
                </span>
              ) : (
                <NewCaller />
              )}
            </div>
            <Rule />
            {/* The author's record across every token. */}
            <div className='flex flex-col gap-2.5'>
              <StatRow label='Wallet' icon={<Wallet />}>
                <a href={`https://solscan.io/account/${t.wallet}`} className='hover:underline'>
                  {shortKey(t.wallet)}
                </a>
              </StatRow>
              <StatRow label='Record' icon={<Trophy />}>
                {record ? (
                  <span className='inline-flex gap-3'>
                    <span className='text-data-green'>{record.hits} Won</span>
                    <span className='text-data-red'>{record.checked - record.hits} Lost</span>
                    <span className='text-general-muted-foreground'>{record.posted - record.checked} Open</span>
                  </span>
                ) : (
                  '—'
                )}
              </StatRow>
            </div>
            <Rule />
            {/* This call's position in the token, as it stood at posting. */}
            <div className='flex flex-col gap-2.5'>
              <StatRow label='Amount' icon={<Coins />}>
                <TextLink href={`/${slug}/theses/${t.id}?tab=trades`}>
                  {amount(t.holdingAtPost)} {t.symbol}
                </TextLink>
              </StatRow>
              {t.holdingAtPost > 0 && (
                <>
                  {/* Cost is only known for tokens bought by swap or in the ICO. Below 100% the basis says so. */}
                  <StatRow label='Cost Basis' icon={<Tag />}>
                    <span title={`Cost known for ${share(t.costKnownAtPost)} of the holding`}>
                      {t.avgBuyAtPost === null ? '—' : usd(t.avgBuyAtPost)}
                      {share(t.costKnownAtPost) !== '100%' && (
                        <span className='ml-1.5 text-general-muted-foreground text-xs'>
                          for {share(t.costKnownAtPost)}
                        </span>
                      )}
                    </span>
                  </StatRow>
                  {atNow && (
                    <StatRow label={t.result ? 'PNL at Close' : 'PNL Today'} icon={<Clock />}>
                      <Pnl usd={atNow.usd} ofCost={atNow.pct} />
                    </StatRow>
                  )}
                </>
              )}
            </div>
            <Rule />
            <div className='flex flex-col gap-2.5'>
              <StatRow label={t.signature ? 'Signed' : 'Posted'} icon={<Clock />}>
                {stamp(t.postedAt)}
              </StatRow>
              <StatRow label='Fingerprint' icon={<Fingerprint />}>
                <span title={`SHA-256 of the thesis text: ${fingerprint}`}>
                  {fingerprint.slice(0, 6)}…{fingerprint.slice(-6)}
                </span>
              </StatRow>
            </div>
            <SignedMessage message={t.message} signed={t.signature !== null} />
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
            Trades
          </PillLink>
        </PillTabs>
        {tab === 'thesis' ? (
          <Card className='flex flex-col gap-4'>
            {/* Opens like an article, since the page header is out of view down here. */}
            <div className='flex flex-col gap-1'>
              <h3 className={cn(TEXT, 'font-medium text-general-foreground text-lg')}>{t.title}</h3>
              <p className={cn(TEXT, 'text-general-muted-foreground text-sm')}>
                By{' '}
                <TextLink href={`/${slug}/theses/author/${t.handle}`} className='font-medium text-general-foreground'>
                  @{t.handle}
                </TextLink>
                , {stamp(t.postedAt)}
              </p>
            </div>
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
                <Muted className='flex items-center gap-1.5'>
                  <Lock className='size-3.5 shrink-0' />
                  01Resolved Data. Published and locked.
                </Muted>
              </>
            )}
          </Card>
        ) : (
          <>
            {t.holdingAtPost > 0 && (
              <div className='grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6'>
                <MetricCard label='Amount at Call' value={`${amount(t.holdingAtPost)} ${t.symbol}`} />
                <MetricCard label='Avg. Buy Price' value={t.avgBuyAtPost === null ? '—' : usd(t.avgBuyAtPost)} />
                <MetricCard label='Cost Known' value={share(t.costKnownAtPost)} />
                {(
                  [
                    ['PNL at Call', atPost],
                    [t.result ? 'PNL at Close' : 'PNL Today', atNow],
                  ] as const
                ).map(([label, p]) => (
                  <MetricCard key={label} label={label} value={<Pnl usd={p?.usd ?? null} ofCost={p?.pct} />} />
                ))}
                <MetricCard
                  label='PNL at Target'
                  value={
                    // A missed call never saw its target price, so there is no PNL there to show.
                    t.result?.result === 'missed' ? (
                      <span className='font-medium text-data-red'>Lost</span>
                    ) : (
                      <Pnl usd={atTarget?.usd ?? null} ofCost={atTarget?.pct} />
                    )
                  }
                />
              </div>
            )}
            <Card className='flex flex-col gap-4'>
              <div className='flex items-center gap-2'>
                <CardLabel>Trades</CardLabel>
                <InfoTip
                  title='Trade PNL'
                  summary={`Buys are valued at ${t.result ? 'the price at close' : "today's price"}. Sells are measured against the average buy price at posting.`}
                  sections={[
                    {
                      title: 'Which Trades',
                      body: `Every ${t.symbol} swap by this wallet since ${t.symbol} was listed.`,
                    },
                    {
                      title: 'Cost Known',
                      body: 'Only tokens with a known cost, from swaps or the ICO, are priced. The rest are never priced at zero.',
                    },
                  ]}
                />
              </div>
              {trades && (
                <Suspense fallback={<Muted>Loading trades…</Muted>}>
                  <TradesTable
                    trades={trades}
                    page={page}
                    size={size}
                    symbol={t.symbol}
                    priceUsd={now}
                    avgBuyUsd={t.avgBuyAtPost}
                    postedMs={postedMs}
                  />
                </Suspense>
              )}
            </Card>
          </>
        )}
      </div>
    </div>
  );
}

/** Shown where an accuracy would be until one of the author's calls is checked. */
function NewCaller() {
  return (
    <Badge tone='positive' icon={<Sprout />}>
      New caller
    </Badge>
  );
}

/** The Trades table, streamed in after the rest of the page. */
async function TradesTable({
  trades: pending,
  page,
  size,
  symbol,
  priceUsd,
  avgBuyUsd,
  postedMs,
}: {
  trades: Promise<readonly Trade[] | null>;
  page: number;
  size: number;
  symbol: string;
  priceUsd: number | null;
  avgBuyUsd: number | null;
  postedMs: number;
}) {
  const trades = await pending;
  if (trades === null) return <Muted>Trades could not be loaded right now.</Muted>;
  const shown = Math.min(page, Math.max(1, Math.ceil(trades.length / size)));
  const rows = trades.slice((shown - 1) * size, shown * size);
  return (
    <>
      {rows.length === 0 ? (
        <Muted>No {symbol} swaps by this wallet.</Muted>
      ) : (
        <Table>
          <thead>
            <tr>
              <Th>Timestamp</Th>
              <Th>Direction</Th>
              <Th>Timing</Th>
              <Th className='text-right'>Amount</Th>
              <Th className='text-right'>Price</Th>
              <Th className='text-right'>Value (USD)</Th>
              <Th className='text-right'>PNL</Th>
              <Th className='text-right'>Transaction Hash</Th>
            </tr>
          </thead>
          <tbody className='[&_tr:last-child]:border-0'>
            {rows.map((tr) => {
              const pnl = tradePnl(tr, priceUsd, avgBuyUsd);
              return (
                <Tr key={tr.txHash}>
                  <Td>{stamp(tr.at)}</Td>
                  <Td>
                    <Badge
                      compact
                      tone={tr.side === 'buy' ? 'positive' : 'negative'}
                      icon={tr.side === 'buy' ? <TrendingUp /> : <TrendingDown />}
                    >
                      {tr.side === 'buy' ? 'Buy' : 'Sell'}
                    </Badge>
                  </Td>
                  <Td>
                    <Badge compact tone='neutral'>
                      {Date.parse(tr.at) >= postedMs ? 'After' : 'Before'}
                    </Badge>
                  </Td>
                  <Td className={num}>{amount(tr.amount)}</Td>
                  <Td className={num}>{usd(tr.priceUsd)}</Td>
                  <Td className={num}>{usd(tr.valueUsd)}</Td>
                  <Td className={num}>{pnl === null ? '—' : <Pnl usd={pnl} />}</Td>
                  <Td className='text-right'>
                    <a
                      href={`https://solscan.io/tx/${tr.txHash}`}
                      className='inline-flex items-center gap-2 hover:underline'
                    >
                      {shortKey(tr.txHash)}
                      <SquareArrowOutUpRight className='size-3.5 text-general-muted-foreground' />
                    </a>
                  </Td>
                </Tr>
              );
            })}
          </tbody>
        </Table>
      )}
      {rows.length > 0 && <Pagination page={shown} size={size} total={trades.length} noun='trade' />}
    </>
  );
}
