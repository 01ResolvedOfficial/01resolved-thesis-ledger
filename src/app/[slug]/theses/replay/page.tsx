import { CallChart } from '@/features/theses/CallChart';
import { date, pct, share, usd } from '@/features/theses/format';
import { chartPoints, loadProject } from '@/features/theses/load';
import { ReplayForm } from '@/features/theses/ReplayForm';
import { Card, Muted, Rule, StatRow } from '@/features/theses/ui';
import { type Condition, requiredMove } from '@/lib/calls';
import { addDays, dayOf, dayStartMs, daysBetween } from '@/lib/days';
import { replayCall } from '@/lib/replay';
import { marketData } from '@/lib/services';

const DAY = /^\d{4}-\d{2}-\d{2}$/;

export default async function ReplayPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ condition?: string; target?: string; from?: string; to?: string }>;
}) {
  const { slug } = await params;
  const q = await searchParams;
  const { project, spot } = await loadProject(slug);
  const [prices, points] = await Promise.all([
    marketData().dailyPrices(project.mint),
    chartPoints(slug, project.mint, spot?.usd ?? null),
  ]);

  // The last day whose 00:00 UTC price is settled. Dates outside the price history are clamped, not refused.
  const lastDay = addDays(dayOf(Date.now()), -1);
  const firstDay = prices[0]?.day ?? lastDay;
  const clamp = (d: string | undefined, fallback: string) =>
    d && DAY.test(d) ? (d < firstDay ? firstDay : d > lastDay ? lastDay : d) : fallback;
  const to = clamp(q.to, lastDay);
  const from = clamp(q.from, addDays(to, -30));
  const condition: Condition = q.condition === 'at_or_below' ? 'at_or_below' : 'at_or_above';
  const startPrice = prices.find((p) => p.day === from)?.usd;
  const target = Number(q.target ?? (startPrice ? Number((startPrice * 1.2).toPrecision(4)) : Number.NaN));

  const error =
    from >= to
      ? 'Pick a check date after the posting date.'
      : !(target > 0)
        ? 'Enter a target price above zero.'
        : null;
  const replay = error ? null : replayCall(prices, condition, target, from, to);
  const move = replay ? requiredMove(replay.priceAtPost, target) : null;

  return (
    <div className='py-4 md:py-6'>
      <div className='grid grid-cols-1 gap-4 lg:grid-cols-10'>
        <div className='col-span-1 flex flex-col items-stretch justify-start gap-4 lg:col-span-7'>
          <Card className='flex flex-1 flex-col gap-4'>
            <CallChart
              points={points}
              targetUsd={target > 0 ? target : null}
              startMs={dayStartMs(from)}
              startLabel='Posted'
              checkMs={dayStartMs(to)}
              todayMs={Date.now()}
            />
          </Card>
        </div>

        <Card className='col-span-1 flex flex-col gap-4 lg:col-span-3'>
          <p className='font-open-sauce-one text-general-muted-foreground text-sm leading-normal'>
            See how a call would have done if it had been posted on an earlier date.
          </p>
          <ReplayForm
            condition={condition}
            target={Number.isNaN(target) ? '' : String(target)}
            from={from}
            to={to}
            firstDay={firstDay}
            lastDay={lastDay}
          />
          <Rule />
          {error ? (
            <p className='font-open-sauce-one text-semantic-error-foreground text-sm leading-normal'>{error}</p>
          ) : replay && move !== null ? (
            <div className='flex flex-col items-stretch justify-start gap-2'>
              <StatRow label='Result'>
                <span
                  className={
                    replay.result === 'hit' ? 'text-semantic-success-foreground' : 'text-semantic-error-foreground'
                  }
                >
                  {replay.result === 'hit' ? 'Hit' : 'Missed'}
                </span>
              </StatRow>
              <StatRow label='Price when posted'>{usd(replay.priceAtPost)}</StatRow>
              <StatRow label='Price at check'>{usd(replay.priceAtCheck)}</StatRow>
              <StatRow label='Needed'>
                {pct(move, true)} in {daysBetween(from, to)} days
              </StatRow>
              <StatRow label='Hit rate'>
                {replay.others.windows ? share(replay.others.hits / replay.others.windows) : '—'}
              </StatRow>
            </div>
          ) : (
            <Muted className='text-sm'>
              No 00:00 UTC price for one of these dates. {project.symbol} prices start on {date(firstDay)}.
            </Muted>
          )}
          <Muted>
            Scored on the CoinGecko price at 00:00 UTC. Hit rate is how often the same move happened from every other
            start date. A replay is never posted and never counts toward an author&apos;s record.
          </Muted>
        </Card>
      </div>
    </div>
  );
}
