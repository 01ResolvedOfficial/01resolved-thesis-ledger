import { notFound } from 'next/navigation';
import { CallChart } from '@/features/theses/CallChart';
import { amount, conditionText, date, pct, share, shortKey, target as targetText, usd } from '@/features/theses/format';
import { chartPoints, loadProject, scored } from '@/features/theses/load';
import { Pnl, ResultBadge, StanceTag } from '@/features/theses/parts';
import { Card, num, Row, SectionHeading, Table, Td, TextLink, Th, Tr, toneText } from '@/features/theses/ui';
import { requiredMove } from '@/lib/calls';
import { addDays, dayOf, dayStartMs, daysBetween } from '@/lib/days';
import { db } from '@/lib/db';
import { livePosition } from '@/lib/ledger';
import { pnlAt } from '@/lib/pnl';
import { replayWindows } from '@/lib/replay';
import { marketData, projectData } from '@/lib/services';
import { getThesis } from '@/lib/theses';

const TRADE_ROWS = 50;

export default async function ThesisPage({ params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params;
  const found = await getThesis(db(), id);
  if (!found || found.projectSlug !== slug) notFound();
  const { spot } = await loadProject(slug);
  const [[t], points, prices, live, trades] = await Promise.all([
    scored([found]),
    chartPoints(slug, found.mint, spot?.usd ?? null),
    marketData().dailyPrices(found.mint),
    livePosition({ market: marketData(), projects: projectData() }, found.wallet, slug, found.mint).catch(() => null),
    marketData()
      .walletTrades(found.wallet, found.mint, addDays(dayOf(Date.parse(found.postedAt)), -30))
      .catch(() => null),
  ]);
  if (!t) notFound();

  const target = Number(t.targetUsd);
  const postedDay = dayOf(Date.parse(t.postedAt));
  const horizon = daysBetween(postedDay, t.checkDate);
  const replay = replayWindows(prices, t.condition, target / t.priceAtPost, horizon);
  const ifHit = live ? pnlAt(live.position, target) : null;

  return (
    <div className='space-y-6 py-4 md:py-6'>
      <div className='space-y-2'>
        <TextLink href={`/${slug}/theses`} className='text-general-muted-foreground text-sm'>
          ← All theses
        </TextLink>
        <div className='flex flex-wrap items-center gap-2'>
          <StanceTag thesis={t} />
          <ResultBadge thesis={t} />
        </div>
        <h2 className='font-semibold text-2xl text-general-foreground'>{t.title}</h2>
        <p className='text-general-muted-foreground text-sm'>
          By <TextLink href={`/${slug}/theses/author/${t.handle}`}>@{t.handle}</TextLink> · Posted {date(t.postedAt)}
          {t.proposal && (
            <>
              {' · On '}
              <a
                href={`https://01resolved.com/${slug}/proposals/${t.proposal.publicKey}`}
                className='text-general-foreground underline-offset-2 hover:underline'
              >
                {t.proposal.title}
              </a>
            </>
          )}
        </p>
      </div>

      <div className='grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]'>
        <div className='min-w-0 space-y-6'>
          <Card>
            <CallChart
              points={points}
              targetUsd={target}
              startMs={Date.parse(t.postedAt)}
              startLabel='Posted'
              checkMs={dayStartMs(t.checkDate)}
              todayMs={Date.now()}
            />
          </Card>

          <Card className='space-y-3'>
            <SectionHeading>Why</SectionHeading>
            <p className='whitespace-pre-wrap text-general-foreground text-sm leading-6'>{t.body}</p>
          </Card>

          <Card className='space-y-3'>
            <SectionHeading>
              @{t.handle}&apos;s trades in {t.symbol}
            </SectionHeading>
            <p className='text-general-muted-foreground text-xs'>
              Swaps from 30 days before posting until now, from CoinGecko on-chain data. Transfers are not trades and
              are not listed.
            </p>
            {trades === null ? (
              <p className='text-general-muted-foreground text-sm'>Trades could not be loaded right now.</p>
            ) : trades.length === 0 ? (
              <p className='text-general-muted-foreground text-sm'>No swaps in this period.</p>
            ) : (
              <Table>
                <thead>
                  <tr>
                    <Th>Date</Th>
                    <Th>Side</Th>
                    <Th className='text-right'>Amount</Th>
                    <Th className='text-right'>Price</Th>
                    <Th className='text-right'>Value</Th>
                    <Th>Venue</Th>
                    <Th>Tx</Th>
                  </tr>
                </thead>
                <tbody>
                  {trades.slice(0, TRADE_ROWS).map((tr) => (
                    <Tr key={tr.txHash}>
                      <Td>{date(tr.at)}</Td>
                      <Td className={toneText[tr.side === 'buy' ? 'positive' : 'negative']}>
                        {tr.side === 'buy' ? 'Buy' : 'Sell'}
                      </Td>
                      <Td className={num}>{amount(tr.amount)}</Td>
                      <Td className={num}>{usd(tr.priceUsd)}</Td>
                      <Td className={num}>{usd(tr.valueUsd)}</Td>
                      <Td>{tr.venue}</Td>
                      <Td>
                        <a
                          href={`https://solscan.io/tx/${tr.txHash}`}
                          className='font-mono text-general-muted-foreground text-xs hover:underline'
                        >
                          {shortKey(tr.txHash)}
                        </a>
                      </Td>
                    </Tr>
                  ))}
                </tbody>
              </Table>
            )}
            {trades && trades.length > TRADE_ROWS && (
              <p className='text-general-muted-foreground text-xs'>
                Showing the latest {TRADE_ROWS} of {trades.length} swaps.
              </p>
            )}
          </Card>
        </div>

        <div className='space-y-6'>
          <Card className='space-y-2'>
            <SectionHeading>Call</SectionHeading>
            <dl className='divide-y divide-general-border'>
              <Row label='Call'>
                {t.symbol} {conditionText(t.condition)} {targetText(t.targetUsd)}
              </Row>
              <Row label='Scored on'>{date(t.checkDate)}, 00:00 UTC</Row>
              <Row label='Price at posting'>{usd(t.priceAtPost)}</Row>
              <Row label='Move needed'>{pct(requiredMove(t.priceAtPost, target), true)}</Row>
              {t.result ? (
                <Row label='Price at check'>{usd(t.result.priceAtCheck)}</Row>
              ) : (
                <Row label='Price now'>{spot ? usd(spot.usd) : '—'}</Row>
              )}
              <Row label='Result'>
                <ResultBadge thesis={t} />
              </Row>
            </dl>
            <p className='text-general-muted-foreground text-xs leading-normal'>
              {replay.windows > 0
                ? `On past prices, the same move over ${horizon} days happened in ${replay.hits} of ${replay.windows} windows (${share(replay.hits / replay.windows)}).`
                : `Not enough price history to replay a ${horizon}-day call.`}
            </p>
          </Card>

          <Card className='space-y-2'>
            <SectionHeading>Author&apos;s position</SectionHeading>
            <p className='pt-1 font-medium text-general-muted-foreground text-xs'>When posted</p>
            <dl className='divide-y divide-general-border'>
              <Row label='Held'>
                {amount(t.holdingAtPost)} {t.symbol}
              </Row>
              <Row label='Average buy'>{t.avgBuyAtPost === null ? '—' : usd(t.avgBuyAtPost)}</Row>
              <Row label='Cost known'>{share(t.costKnownAtPost)}</Row>
            </dl>
            <p className='pt-2 font-medium text-general-muted-foreground text-xs'>Now</p>
            {live ? (
              <dl className='divide-y divide-general-border'>
                <Row label='Holds'>
                  {amount(live.position.holding)} {t.symbol}
                </Row>
                <Row label='Value'>{usd(live.position.valueUsd)}</Row>
                <Row label='Unrealised PnL'>
                  <Pnl usd={live.position.unrealisedUsd} costKnown={live.position.costKnown} />
                </Row>
                <Row label='PnL if the call hits'>
                  <Pnl usd={ifHit?.usd ?? null} ofCost={ifHit?.pct} costKnown={live.position.costKnown} />
                </Row>
              </dl>
            ) : (
              <p className='text-general-muted-foreground text-sm'>Position could not be loaded right now.</p>
            )}
            <p className='text-general-muted-foreground text-xs leading-normal'>
              Cost is known for tokens bought in swaps or the ICO. Tokens that arrived by transfer have no known cost
              and are left out of PnL.
            </p>
          </Card>

          <Card className='space-y-2'>
            <SectionHeading>Signature</SectionHeading>
            <dl className='divide-y divide-general-border'>
              <Row label='Wallet'>
                <a href={`https://solscan.io/account/${t.wallet}`} className='font-mono text-xs hover:underline'>
                  {shortKey(t.wallet)}
                </a>
              </Row>
              <Row label='Signature'>
                <span className='font-mono text-xs'>{shortKey(t.signature)}</span>
              </Row>
            </dl>
            <details className='text-sm'>
              <summary className='cursor-pointer text-general-muted-foreground'>Signed message</summary>
              <pre className='mt-2 overflow-x-auto whitespace-pre-wrap break-all rounded-md bg-general-background-alt p-3 text-xs leading-5'>
                {t.message}
              </pre>
              <p className='mt-2 text-general-muted-foreground text-xs leading-normal'>
                The server rebuilt this text and checked the wallet&apos;s ed25519 signature before saving it. Saved
                calls cannot be edited or deleted.
              </p>
            </details>
          </Card>
        </div>
      </div>
    </div>
  );
}
