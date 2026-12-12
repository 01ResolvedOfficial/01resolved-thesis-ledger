import { CallChart } from '@/features/theses/CallChart';
import { conditionText, date, pct, share, usd } from '@/features/theses/format';
import { chartPoints, loadProject } from '@/features/theses/load';
import { Badge, buttonClass, Card, inputClass, Row, SectionHeading, TextLink } from '@/features/theses/ui';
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

  const yesterday = addDays(dayOf(Date.now()), -1);
  const firstDay = prices[0]?.day ?? yesterday;
  const from = q.from && DAY.test(q.from) ? q.from : addDays(yesterday, -30);
  const to = q.to && DAY.test(q.to) ? q.to : yesterday;
  const condition: Condition = q.condition === 'at_or_below' ? 'at_or_below' : 'at_or_above';
  const startPrice = prices.find((p) => p.day === from)?.usd;
  const target = Number(q.target ?? (startPrice ? Number((startPrice * 1.2).toPrecision(4)) : Number.NaN));

  const error =
    from >= to
      ? 'The check date must be after the posting date.'
      : to > yesterday
        ? 'Replay only uses dates whose 00:00 UTC price is already out. Pick a check date up to yesterday.'
        : !(target > 0)
          ? 'Enter a target above zero.'
          : null;
  const replay = error ? null : replayCall(prices, condition, target, from, to);

  return (
    <div className='space-y-6 py-4 md:py-6'>
      <div className='space-y-2'>
        <TextLink href={`/${slug}/theses`} className='text-general-muted-foreground text-sm'>
          ← All theses
        </TextLink>
        <SectionHeading>Replay a call</SectionHeading>
        <p className='max-w-2xl text-general-muted-foreground text-sm'>
          Pick a past posting date, a level and a check date. The call is scored exactly like a live one, on the
          CoinGecko price at 00:00 UTC, then tried from every other start date with the same move and length.
        </p>
      </div>

      <Card>
        <form className='grid items-end gap-3 md:grid-cols-[auto_1fr_1fr_1fr_auto]'>
          <label className='space-y-1.5 text-sm'>
            <span className='text-general-muted-foreground'>Will be</span>
            <select name='condition' defaultValue={condition} className={inputClass}>
              <option value='at_or_above'>at or above</option>
              <option value='at_or_below'>at or below</option>
            </select>
          </label>
          <label className='space-y-1.5 text-sm'>
            <span className='text-general-muted-foreground'>Level (USD)</span>
            <input
              name='target'
              inputMode='decimal'
              defaultValue={Number.isNaN(target) ? '' : target}
              className={inputClass}
            />
          </label>
          <label className='space-y-1.5 text-sm'>
            <span className='text-general-muted-foreground'>Posted on</span>
            <input type='date' name='from' min={firstDay} max={yesterday} defaultValue={from} className={inputClass} />
          </label>
          <label className='space-y-1.5 text-sm'>
            <span className='text-general-muted-foreground'>Check date</span>
            <input type='date' name='to' min={firstDay} max={yesterday} defaultValue={to} className={inputClass} />
          </label>
          <button type='submit' className={buttonClass()}>
            Replay
          </button>
        </form>
      </Card>

      {error && <p className='text-[#FF6477] text-sm'>{error}</p>}
      {!error && !replay && (
        <p className='text-general-muted-foreground text-sm'>
          No 00:00 UTC price for one of these dates. {project.symbol} prices start on {date(firstDay)}.
        </p>
      )}

      {replay && (
        <div className='grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]'>
          <Card className='min-w-0'>
            <CallChart
              points={points}
              targetUsd={target}
              startMs={dayStartMs(from)}
              startLabel='Posted'
              checkMs={dayStartMs(to)}
              todayMs={Date.now()}
            />
          </Card>
          <Card className='space-y-2'>
            <SectionHeading>Result</SectionHeading>
            <dl className='divide-y divide-general-border'>
              <Row label='Posted on'>
                {date(from)} at {usd(replay.priceAtPost)}
              </Row>
              <Row label='Will be'>
                {conditionText(condition)} {usd(target)}
              </Row>
              <Row label='Move needed'>{pct(requiredMove(replay.priceAtPost, target), true)}</Row>
              <Row label='Check date'>{date(to)}, 00:00 UTC</Row>
              <Row label='Price at check'>{usd(replay.priceAtCheck)}</Row>
              <Row label='Result'>
                {replay.result === 'hit' ? <Badge tone='positive'>Hit</Badge> : <Badge tone='negative'>Missed</Badge>}
              </Row>
              <Row label='Other start dates'>
                {replay.others.windows
                  ? `${replay.others.hits} of ${replay.others.windows} hit (${share(replay.others.hits / replay.others.windows)})`
                  : '—'}
              </Row>
            </dl>
            <p className='text-general-muted-foreground text-xs leading-normal'>
              Other start dates: every day with a 00:00 UTC price, asking for the same{' '}
              {pct(requiredMove(replay.priceAtPost, target), true)} move over {daysBetween(from, to)} days.
            </p>
          </Card>
        </div>
      )}
    </div>
  );
}
