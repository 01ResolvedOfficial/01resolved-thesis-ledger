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
  usdCompact,
} from '@/features/theses/format';
import { chartPoints, loadProject, scored } from '@/features/theses/load';
import { HitRate, Pnl, ResultBadge, StanceTag } from '@/features/theses/parts';
import { ThesisText } from '@/features/theses/ThesisText';
import {
  BackLink,
  Card,
  CardLabel,
  cn,
  Muted,
  num,
  Rule,
  SectionTitle,
  StatRow,
  Table,
  Td,
  TextLink,
  Th,
  Tr,
  toneOf,
  toneText,
} from '@/features/theses/ui';
import { requiredMove } from '@/lib/calls';
import { addDays, dayOf, dayStartMs, daysBetween } from '@/lib/days';
import { db } from '@/lib/db';
import { exitCost } from '@/lib/exit';
import { livePosition } from '@/lib/ledger';
import { pnlAt } from '@/lib/pnl';
import { replayWindows } from '@/lib/replay';
import { marketData, projectData } from '@/lib/services';
import { getThesis, hitRecords } from '@/lib/theses';

const TRADE_ROWS = 4;
const TEXT = 'font-open-sauce-one leading-normal';

export default async function ThesisPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; id: string }>;
  searchParams: Promise<{ trades?: string }>;
}) {
  const { slug, id } = await params;
  const allTrades = (await searchParams).trades === 'all';
  const found = await getThesis(db(), id);
  if (!found || found.projectSlug !== slug) notFound();
  const { spot } = await loadProject(slug);
  const [[t], chart, prices, live, trades, records, pool] = await Promise.all([
    scored([found]),
    chartPoints(slug, found.mint, spot?.usd ?? null),
    marketData().dailyPrices(found.mint),
    livePosition({ market: marketData(), projects: projectData() }, found.wallet, slug, found.mint).catch(() => null),
    marketData()
      .walletTrades(found.wallet, found.mint, addDays(dayOf(Date.parse(found.postedAt)), -30))
      .catch(() => null),
    hitRecords(db(), [found.wallet]),
    marketData()
      .liquidity(found.mint)
      .catch(() => null),
  ]);
  if (!t) notFound();

  const target = Number(t.targetUsd);
  const postedMs = Date.parse(t.postedAt);
  const horizon = daysBetween(dayOf(postedMs), t.checkDate);
  const replay = replayWindows(prices, t.condition, target / t.priceAtPost, horizon);
  const ifHit = live ? pnlAt(live.position, target) : null;
  const record = records.get(t.wallet);
  const since = trades?.filter((tr) => Date.parse(tr.at) >= postedMs).length ?? 0;
  const rows = trades ? (allTrades ? trades : trades.slice(0, TRADE_ROWS)) : [];
  const move = requiredMove(spot?.usd ?? t.priceAtPost, target);
  const exit = pool && live ? exitCost(live.position.valueUsd, pool.reserveUsd, pool.volume24hUsd) : null;

  return (
    <div className='space-y-6 py-4 md:py-6'>
      <BackLink href={`/${slug}/theses`} />
      <div className='flex w-full flex-1 flex-col gap-3'>
        <div className='flex flex-wrap items-center gap-3'>
          <SectionTitle>{t.title}</SectionTitle>
          <ResultBadge thesis={t} />
          <StanceTag thesis={t} />
        </div>
        <div className={cn(TEXT, 'flex flex-wrap items-center gap-x-3 gap-y-1 text-general-muted-foreground text-xs')}>
          <TextLink href={`/${slug}/theses/author/${t.handle}`} className='font-medium text-general-foreground text-sm'>
            @{t.handle}
          </TextLink>
          {record && record.checked > 0 && (
            <span>
              {record.hits} of {record.checked} hit
            </span>
          )}
          <span>Posted {date(t.postedAt)}</span>
          {t.proposal && (
            <a
              href={`https://01resolved.com/${slug}/proposals/${t.proposal.publicKey}`}
              className='text-general-hyperlink underline-offset-2 hover:underline'
            >
              On proposal: {t.proposal.title}
            </a>
          )}
        </div>
      </div>

      <div className='grid grid-cols-1 gap-4 lg:grid-cols-10'>
        <div className='col-span-1 flex flex-col items-stretch justify-start gap-4 lg:col-span-7'>
          <Card>
            <CallChart
              chart={chart}
              targetUsd={target}
              startMs={postedMs}
              startLabel='Posted'
              checkMs={dayStartMs(t.checkDate)}
              todayMs={Date.now()}
            />
          </Card>

          <Card className='flex flex-col gap-2'>
            <CardLabel>Why</CardLabel>
            <ThesisText
              body={t.body}
              imageSrc={(h) => `/${slug}/theses/api/images/${h}`}
              vars={Object.fromEntries(
                (t.figures?.values ?? []).map((f) => [
                  f.id,
                  { label: f.label, value: figure(f), note: `${f.label} at posting: ${figure(f)}` },
                ])
              )}
            />
            {t.figures && <Muted>01Resolved figures as of posting, {stamp(t.figures.at)}</Muted>}
          </Card>

          <Card className='flex flex-col gap-4'>
            <div className='flex flex-wrap items-baseline justify-between gap-2'>
              <CardLabel>Author&apos;s trades in {t.symbol}</CardLabel>
              <Muted>
                {trades === null
                  ? 'Trades could not be loaded right now'
                  : since === 0
                    ? 'None since the thesis was posted'
                    : `${since} since the thesis was posted`}
              </Muted>
            </div>
            {trades !== null && trades.length === 0 && <Muted>No swaps in the 30 days before posting or since.</Muted>}
            {rows.length > 0 && (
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
              <TextLink href={`/${slug}/theses/${t.id}?trades=all`} className='w-fit font-medium text-sm'>
                Show all {trades.length} trades
              </TextLink>
            )}
          </Card>
        </div>

        <div className='col-span-1 flex flex-col items-stretch justify-start gap-4 lg:col-span-3'>
          <Card className='flex flex-col gap-3'>
            <CardLabel>Call</CardLabel>
            <p className={cn(TEXT, 'font-semibold text-base text-general-foreground')}>
              Price {conditionText(t.condition)} {targetText(t.targetUsd)} on {date(t.checkDate)}
            </p>
            <div className='flex flex-col gap-2'>
              <StatRow label='Posted at'>{usd(t.priceAtPost)}</StatRow>
              {t.result ? (
                <>
                  <StatRow label='Price at check'>{usd(t.result.priceAtCheck)}</StatRow>
                  <StatRow label='Result'>
                    <span className={toneText[t.result.result === 'hit' ? 'positive' : 'negative']}>
                      {t.result.result === 'hit' ? 'Hit' : 'Missed'}
                    </span>
                  </StatRow>
                </>
              ) : (
                <>
                  <StatRow label='Today'>{spot ? usd(spot.usd) : '—'}</StatRow>
                  <StatRow label='Needs'>
                    <span className={toneText[toneOf(move)]}>{pct(move, true)}</span>
                  </StatRow>
                </>
              )}
              <StatRow label='Scored on'>{date(t.checkDate)}, 00:00 UTC</StatRow>
              <StatRow label='Hit rate'>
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

          <Card className='flex flex-col gap-4'>
            <CardLabel>Author&apos;s position</CardLabel>
            {live ? (
              <div className='flex flex-col items-stretch justify-start gap-2'>
                <StatRow label='Amount'>
                  {amount(live.position.holding)} {t.symbol}
                </StatRow>
                <StatRow label='Value'>{usd(live.position.valueUsd)}</StatRow>
                <StatRow label='Cost known for'>{share(live.position.costKnown)} of holding</StatRow>
                <StatRow label='Avg. Price'>
                  {live.position.avgBuyUsd === null ? '—' : usd(live.position.avgBuyUsd)}
                </StatRow>
                <StatRow label='Unrealised PnL'>
                  <Pnl usd={live.position.unrealisedUsd} />
                </StatRow>
                <StatRow label='PnL at Target'>
                  <Pnl usd={ifHit?.usd ?? null} ofCost={ifHit?.pct} />
                </StatRow>
                <StatRow label='Last trade'>{trades?.[0] ? date(trades[0].at) : '—'}</StatRow>
              </div>
            ) : (
              <Muted>Position could not be loaded right now.</Muted>
            )}
            <div className='flex flex-col gap-2'>
              <StatRow label='Held at posting'>
                {amount(t.holdingAtPost)} {t.symbol}
              </StatRow>
              <StatRow label='Cost known at posting'>{share(t.costKnownAtPost)} of holding</StatRow>
            </div>
            <Rule />
            <Muted>Balance from Solana. Cost from CoinGecko trades signed by this wallet.</Muted>
          </Card>

          {pool && (
            <Card className='flex flex-col gap-4'>
              <CardLabel>Cost to exit</CardLabel>
              <div className='flex flex-col gap-2'>
                <StatRow label={`${pool.dex} pool depth`}>{usdCompact(pool.reserveUsd)}</StatRow>
                {exit && (
                  <>
                    <StatRow label='Proceeds if sold at once'>{usdCompact(exit.proceedsUsd)}</StatRow>
                    <StatRow label='Price impact'>
                      <span className={toneText[toneOf(exit.impactPct)]}>{pct(exit.impactPct, true, 2)}</span>
                    </StatRow>
                  </>
                )}
                <StatRow label='24h volume'>{usdCompact(pool.volume24hUsd)}</StatRow>
                {exit && (
                  <StatRow label='Position in days of volume'>
                    {exit.daysOfVolume === null ? '—' : exit.daysOfVolume.toFixed(1)}
                  </StatRow>
                )}
              </div>
              <Rule />
              <Muted>
                {exit
                  ? 'Estimate for a constant-product pool, from CoinGecko pool reserves.'
                  : `The author holds no ${t.symbol} to sell. Pool figures from CoinGecko.`}
              </Muted>
            </Card>
          )}

          <Card className='flex flex-col gap-3'>
            <CardLabel>Signature</CardLabel>
            <div className='flex flex-col items-stretch justify-start gap-2'>
              <StatRow label='Wallet'>
                <a href={`https://solscan.io/account/${t.wallet}`} className='hover:underline'>
                  {shortKey(t.wallet)}
                </a>
              </StatRow>
            </div>
            <details className='group'>
              <summary className={cn(TEXT, 'cursor-pointer text-general-hyperlink text-sm')}>Signed message</summary>
              <pre className='mt-2 overflow-x-auto whitespace-pre-wrap break-all rounded-md bg-general-background-alt p-3 font-open-sauce-one text-xs leading-normal'>
                {t.message}
              </pre>
            </details>
            <Muted>Verified against the wallet&apos;s signature. It cannot be edited or deleted.</Muted>
          </Card>
        </div>
      </div>
    </div>
  );
}
