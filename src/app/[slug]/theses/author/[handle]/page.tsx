import { notFound } from 'next/navigation';
import { amount, conditionText, date, share, shortKey, signedUsd, target, usd } from '@/features/theses/format';
import { scored } from '@/features/theses/load';
import { Pnl, ResultBadge } from '@/features/theses/parts';
import {
  BackLink,
  Card,
  MetricCard,
  Muted,
  num,
  SectionTitle,
  Table,
  Td,
  TextLink,
  Th,
  Tr,
  toneOf,
  toneText,
} from '@/features/theses/ui';
import { addDays, dayOf } from '@/lib/days';
import { db } from '@/lib/db';
import { livePosition } from '@/lib/ledger';
import { marketData, projectData } from '@/lib/services';
import { listTheses, walletOf } from '@/lib/theses';

/** How far back to look for the last trade in a token. */
const LAST_TRADE_DAYS = 90;

export default async function AuthorPage({ params }: { params: Promise<{ slug: string; handle: string }> }) {
  const { slug, handle } = await params;
  const wallet = await walletOf(db(), handle);
  if (!wallet) notFound();
  const theses = await scored(await listTheses(db(), { wallet }));

  const tokens = [...new Map(theses.map((t) => [t.projectSlug, t])).values()];
  const since = addDays(dayOf(Date.now()), -LAST_TRADE_DAYS);
  const positions = await Promise.all(
    tokens.map(async (t) => {
      const [live, trades] = await Promise.all([
        livePosition({ market: marketData(), projects: projectData() }, wallet, t.projectSlug, t.mint).catch(
          () => null
        ),
        marketData()
          .walletTrades(wallet, t.mint, since)
          .catch(() => null),
      ]);
      return { slug: t.projectSlug, symbol: t.symbol, live, lastTrade: trades?.[0] ?? null, tradesLoaded: !!trades };
    })
  );

  const checked = theses.filter((t) => t.result);
  const hits = checked.filter((t) => t.result?.result === 'hit').length;
  const open = theses.length - checked.length;
  const whileHolding = theses.filter((t) => t.holdingAtPost > 0).length;
  const loaded = positions.flatMap((p) => (p.live ? [p.live] : []));
  const priced = loaded.filter((l) => l.position.unrealisedUsd !== null);
  const unrealised = priced.reduce((sum, l) => sum + (l.position.unrealisedUsd ?? 0), 0);
  const isHolder = loaded.some((l) => l.position.holding > 0);

  return (
    <div className='space-y-6 py-4 md:py-6'>
      <BackLink href={`/${slug}/theses`} />
      <div className='flex flex-wrap items-baseline gap-x-3 gap-y-1'>
        <SectionTitle>@{handle}</SectionTitle>
        <p className='font-open-sauce-one text-general-muted-foreground text-sm leading-normal'>
          {isHolder ? 'Holder, verified' : 'Wallet verified'} ·{' '}
          <a href={`https://solscan.io/account/${wallet}`} className='hover:underline'>
            {shortKey(wallet)}
          </a>
        </p>
      </div>

      <div className='grid grid-cols-2 gap-4 lg:grid-cols-4'>
        <MetricCard label='Checked calls' value={checked.length ? `${hits} of ${checked.length} hit` : '0'} />
        <MetricCard label='Open calls' value={open} />
        <MetricCard label='Posted while holding' value={`${whileHolding} of ${theses.length} calls`} />
        <MetricCard
          label='Unrealised PnL on called tokens'
          value={priced.length ? <span className={toneText[toneOf(unrealised)]}>{signedUsd(unrealised)}</span> : '—'}
        />
      </div>

      <section className='space-y-4'>
        <SectionTitle>Calls</SectionTitle>
        <Card>
          <Table>
            <thead>
              <tr>
                <Th>Token</Th>
                <Th>Call</Th>
                <Th>Posted</Th>
                <Th className='text-right'>At posting</Th>
                <Th className='text-right'>Position at posting</Th>
                <Th className='text-right'>At check</Th>
                <Th>Result</Th>
              </tr>
            </thead>
            <tbody className='[&_tr:last-child]:border-0'>
              {theses.map((t) => (
                <Tr key={t.id}>
                  <Td className='font-medium'>{t.symbol}</Td>
                  <Td>
                    <TextLink href={`/${t.projectSlug}/theses/${t.id}`}>
                      Price {conditionText(t.condition)} {target(t.targetUsd)} on {date(t.checkDate)}
                    </TextLink>
                  </Td>
                  <Td>{date(t.postedAt)}</Td>
                  <Td className={num}>{usd(t.priceAtPost)}</Td>
                  <Td className={num}>
                    {amount(t.holdingAtPost)} {t.symbol}
                    <span className='block font-open-sauce-one text-general-muted-foreground text-xs'>
                      {share(t.costKnownAtPost)} cost known
                    </span>
                  </Td>
                  <Td className={num}>
                    {t.result ? (
                      usd(t.result.priceAtCheck)
                    ) : (
                      <span className='text-general-muted-foreground'>{date(t.checkDate)}</span>
                    )}
                  </Td>
                  <Td>
                    <ResultBadge thesis={t} />
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </Card>
      </section>

      <section className='space-y-4'>
        <SectionTitle>Positions in called tokens</SectionTitle>
        <Card className='space-y-4'>
          <Table>
            <thead>
              <tr>
                <Th>Token</Th>
                <Th className='text-right'>Holds</Th>
                <Th className='text-right'>Value</Th>
                <Th className='text-right'>Average buy</Th>
                <Th className='text-right'>Cost known</Th>
                <Th className='text-right'>Trades</Th>
                <Th className='text-right'>Unrealised PnL</Th>
                <Th className='text-right'>Realised PnL</Th>
                <Th className='text-right'>Last trade</Th>
              </tr>
            </thead>
            <tbody className='[&_tr:last-child]:border-0'>
              {positions.map(({ slug: s, symbol, live, lastTrade, tradesLoaded }) =>
                live ? (
                  <Tr key={s}>
                    <Td className='font-medium'>{symbol}</Td>
                    <Td className={num}>{amount(live.position.holding)}</Td>
                    <Td className={num}>{usd(live.position.valueUsd)}</Td>
                    <Td className={num}>{live.position.avgBuyUsd === null ? '—' : usd(live.position.avgBuyUsd)}</Td>
                    <Td className={num}>{share(live.position.costKnown)}</Td>
                    <Td className={num}>{live.position.trades}</Td>
                    <Td className={num}>
                      <Pnl usd={live.position.unrealisedUsd} costKnown={live.position.costKnown} />
                    </Td>
                    <Td className={`${num} ${toneText[toneOf(live.position.realisedUsd)]}`}>
                      {live.position.realisedUsd === null ? '—' : signedUsd(live.position.realisedUsd)}
                    </Td>
                    <Td className={num}>
                      {lastTrade ? date(lastTrade.at) : tradesLoaded ? `None in ${LAST_TRADE_DAYS}d` : '—'}
                    </Td>
                  </Tr>
                ) : (
                  <Tr key={s}>
                    <Td className='font-medium'>{symbol}</Td>
                    <Td colSpan={8} className='text-general-muted-foreground'>
                      Position could not be loaded right now.
                    </Td>
                  </Tr>
                )
              )}
            </tbody>
          </Table>
          <Muted>
            Only tokens this author has called are shown. Balance from Solana, cost from CoinGecko trades signed by this
            wallet. Tokens that arrived by transfer have no known cost and are left out of PnL.
          </Muted>
        </Card>
      </section>
    </div>
  );
}
