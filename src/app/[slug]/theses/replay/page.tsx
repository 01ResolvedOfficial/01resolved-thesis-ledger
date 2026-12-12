import type { ReactNode } from 'react';
import { CallChart } from '@/features/theses/CallChart';
import { conditionText, date, pct, share, usd } from '@/features/theses/format';
import { chartPoints, loadProject } from '@/features/theses/load';
import {
  buttonClass,
  Card,
  CardLabel,
  cn,
  inputClass,
  labelClass,
  Muted,
  PillChoice,
  Rule,
  StatRow,
} from '@/features/theses/ui';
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

  const move = replay ? requiredMove(replay.priceAtPost, target) : null;

  return (
    <div className='space-y-6 py-4 md:py-6'>
      <div className='grid grid-cols-1 gap-4 lg:grid-cols-10'>
        <div className='col-span-1 flex flex-col items-stretch justify-start gap-4 lg:col-span-7'>
          <Card>
            <CallChart
              points={points}
              targetUsd={target > 0 ? target : null}
              startMs={dayStartMs(from)}
              startLabel='Posted'
              checkMs={dayStartMs(to)}
              todayMs={Date.now()}
            />
          </Card>

          <Card className='flex flex-col gap-4'>
            <CardLabel>Call to replay</CardLabel>
            <form className='grid items-end gap-4 md:grid-cols-[1fr_1fr_1fr_1fr_auto]'>
              <Field label='Posted on'>
                <input
                  type='date'
                  name='from'
                  min={firstDay}
                  max={yesterday}
                  defaultValue={from}
                  className={inputClass}
                />
              </Field>
              <Field label='Price will be'>
                <PillChoice
                  name='condition'
                  defaultValue={condition}
                  options={[
                    { value: 'at_or_above', label: 'At or above' },
                    { value: 'at_or_below', label: 'At or below' },
                  ]}
                />
              </Field>
              <Field label='Level'>
                <div className='relative'>
                  <span className='-translate-y-1/2 pointer-events-none absolute top-1/2 left-3 text-general-muted-foreground text-sm'>
                    $
                  </span>
                  <input
                    name='target'
                    inputMode='decimal'
                    defaultValue={Number.isNaN(target) ? '' : target}
                    className={cn(inputClass, 'pl-6')}
                  />
                </div>
              </Field>
              <Field label='Check date'>
                <input type='date' name='to' min={firstDay} max={yesterday} defaultValue={to} className={inputClass} />
              </Field>
              <button type='submit' className={buttonClass()}>
                Replay
              </button>
            </form>
            {error && <p className='font-open-sauce-one text-data-red text-sm'>{error}</p>}
            {!error && !replay && (
              <Muted>
                No 00:00 UTC price for one of these dates. {project.symbol} prices start on {date(firstDay)}.
              </Muted>
            )}
          </Card>
        </div>

        <div className='col-span-1 flex flex-col items-stretch justify-start gap-4 lg:col-span-3'>
          <Card className='flex flex-col gap-1'>
            <CardLabel>Replay a call</CardLabel>
            <p className='font-open-sauce-one font-semibold text-base text-general-foreground'>
              Price {conditionText(condition)} {target > 0 ? usd(target) : '—'} on {date(to)}
            </p>
            <Muted>Scored on the CoinGecko price at 00:00 UTC on {date(to)}.</Muted>
          </Card>

          {replay && move !== null && (
            <Card className='flex flex-col gap-4'>
              <CardLabel>Result</CardLabel>
              <div className='flex flex-col items-stretch justify-start gap-2'>
                <StatRow label='Price when posted'>{usd(replay.priceAtPost)}</StatRow>
                <StatRow label='Needed'>
                  {pct(move, true)} in {daysBetween(from, to)} days
                </StatRow>
                <StatRow label='Price at check'>{usd(replay.priceAtCheck)}</StatRow>
                <StatRow label='Result'>
                  <span className={replay.result === 'hit' ? 'text-data-green' : 'text-data-red'}>
                    {replay.result === 'hit' ? 'Hit' : 'Missed'}
                  </span>
                </StatRow>
                <StatRow label='Other start dates'>
                  {replay.others.windows
                    ? `${replay.others.hits} of ${replay.others.windows} hit (${share(replay.others.hits / replay.others.windows)})`
                    : '—'}
                </StatRow>
              </div>
              <Rule />
              <Muted>A replay is not a posted call and never counts toward an author&apos;s record.</Muted>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: the control is passed in as children
    <label className='flex flex-col gap-2'>
      <span className={labelClass}>{label}</span>
      {children}
    </label>
  );
}
