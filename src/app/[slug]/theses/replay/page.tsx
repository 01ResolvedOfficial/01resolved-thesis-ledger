import { date, pct, share, usd } from '@/features/theses/format';
import { chartPoints, loadProject } from '@/features/theses/load';
import { OddsCount } from '@/features/theses/parts';
import { ReplayView } from '@/features/theses/ReplayView';
import { Muted, Rule, StatRow } from '@/features/theses/ui';
import { type Condition, requiredMove } from '@/lib/calls';
import { addDays, dayOf, daysBetween } from '@/lib/days';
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
  const [prices, chart] = await Promise.all([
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
      <ReplayView
        slug={slug}
        chart={chart}
        call={{ condition, target: Number.isNaN(target) ? '' : String(target), from, to }}
        firstDay={firstDay}
        lastDay={lastDay}
        todayMs={Date.now()}
      >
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
                {replay.result === 'hit' ? 'Validated' : 'Invalidated'}
              </span>
            </StatRow>
            <StatRow label='Price When Posted'>{usd(replay.priceAtPost)}</StatRow>
            <StatRow label='Price at Check'>{usd(replay.priceAtCheck)}</StatRow>
            <StatRow label='Needed'>
              {pct(move, true)} in {daysBetween(from, to)} days
            </StatRow>
            <StatRow label='Past Odds'>
              {replay.others.windows ? (
                <span className='inline-flex items-baseline gap-1.5'>
                  {share(replay.others.hits / replay.others.windows)}
                  <OddsCount
                    hits={replay.others.hits}
                    windows={replay.others.windows}
                    horizon={daysBetween(from, to)}
                  />
                </span>
              ) : (
                '—'
              )}
            </StatRow>
          </div>
        ) : (
          <Muted className='text-sm'>
            No 00:00 UTC price for one of these dates. {project.symbol} prices start on {date(firstDay)}.
          </Muted>
        )}
      </ReplayView>
    </div>
  );
}
