'use client';

// Replay: the chart and the inputs share one call. Drag its ends on the chart or edit the
// fields, then Replay (or let go of a handle) to reload the result with the call in the URL.
import { ArrowLeft } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { type ReactNode, useRef, useState, useTransition } from 'react';
import type { Condition } from '@/lib/calls';
import { dayStartMs } from '@/lib/days';
import { CallChart, type ChartData } from './CallChart';
import { DatePicker } from './DatePicker';
import { InfoTip } from './InfoTip';
import { buttonClass, Card, cn, Field, inputClass, PillChoice, SectionTitle } from './ui';

interface Call {
  readonly condition: Condition;
  readonly target: string;
  readonly from: string;
  readonly to: string;
}

export function ReplayView({
  slug,
  chart,
  call: initial,
  firstDay,
  lastDay,
  todayMs,
  children,
}: {
  slug: string;
  chart: ChartData;
  call: Call;
  firstDay: string;
  lastDay: string;
  todayMs: number;
  /** The result for the call in the URL. */
  children: ReactNode;
}) {
  const router = useRouter();
  const path = usePathname();
  const [pending, start] = useTransition();

  const [call, setCall] = useState(initial);
  // Read by a drag's last pointerup, which can come before React re-renders.
  const latest = useRef(call);
  // A new URL starts from the call in it. Chart layers stay as they are.
  const [shownFor, setShownFor] = useState(initial);
  if (JSON.stringify(shownFor) !== JSON.stringify(initial)) {
    setShownFor(initial);
    setCall(initial);
    latest.current = initial;
  }
  const set = (patch: Partial<Call>) => {
    latest.current = { ...latest.current, ...patch };
    setCall(latest.current);
  };
  const replay = () => {
    const q = new URLSearchParams({ ...latest.current });
    // Replaced, not pushed, so Back leaves Replay in one step.
    start(() => router.replace(`${path}?${q}`, { scroll: false }));
  };
  const targetNum = Number(call.target);

  return (
    <div className='flex flex-col gap-4'>
      <button
        type='button'
        onClick={() => (window.history.length > 1 ? router.back() : router.push(`/${slug}/theses`))}
        className={buttonClass('ghost', 'default', '-ml-4 self-start')}
      >
        <ArrowLeft className='h-3.5 w-3.5' />
        Back
      </button>
      <div className='grid grid-cols-1 gap-4 lg:grid-cols-10'>
        <div className='col-span-1 flex flex-col items-stretch justify-start gap-4 lg:col-span-7'>
          <Card className='flex flex-1 flex-col gap-4'>
            <CallChart
              chart={chart}
              targetUsd={targetNum > 0 ? targetNum : null}
              startMs={dayStartMs(call.from)}
              startLabel='Posted'
              checkMs={dayStartMs(call.to)}
              todayMs={todayMs}
              drag={{
                minMs: dayStartMs(firstDay),
                maxMs: dayStartMs(lastDay),
                onStart: (from) => set({ from }),
                onEnd: (to, usd, rising) =>
                  set({ to, target: String(usd), condition: rising ? 'at_or_above' : 'at_or_below' }),
                onDone: replay,
              }}
            />
          </Card>
        </div>

        <Card className='col-span-1 flex flex-col gap-4 lg:col-span-3'>
          <div className='flex items-center gap-2'>
            <SectionTitle>Backtest a Call</SectionTitle>
            <InfoTip
              title='Backtest a Call'
              side='bottom'
              summary='Tests a call as if it had been posted on an earlier date.'
              sections={[
                {
                  title: 'How to use it',
                  body: 'Drag either end of the call on the chart, or edit the fields, then Backtest.',
                },
                {
                  title: 'How it is scored',
                  body: 'On the CoinGecko price at 00:00 UTC on the check date, the same rule as a posted thesis.',
                },
                {
                  title: 'Past odds',
                  body: 'How often the same move, over the same number of days, happened from every other start date in the price history.',
                },
                {
                  title: 'Is it posted?',
                  body: "No. A backtest is never posted and never counts toward an author's record.",
                },
              ]}
            />
          </div>
          <form
            className='flex flex-col gap-4'
            onSubmit={(e) => {
              e.preventDefault();
              replay();
            }}
          >
            <Field label='Price will be'>
              <PillChoice
                name='condition'
                value={call.condition}
                onChange={(v) => set({ condition: v === 'at_or_below' ? 'at_or_below' : 'at_or_above' })}
                options={[
                  { value: 'at_or_above', label: 'At or Above' },
                  { value: 'at_or_below', label: 'At or Below' },
                ]}
              />
            </Field>
            <Field label='Target price'>
              <div className='relative'>
                <span className='-translate-y-1/2 pointer-events-none absolute top-1/2 left-3 text-general-muted-foreground text-sm'>
                  $
                </span>
                <input
                  aria-label='Target price in USD'
                  inputMode='decimal'
                  value={call.target}
                  onChange={(e) => set({ target: e.target.value })}
                  className={cn(inputClass, 'pl-6')}
                />
              </div>
            </Field>
            <div className='grid grid-cols-2 gap-4'>
              <Field label='Posted on'>
                <DatePicker
                  label='Posted on'
                  min={firstDay}
                  max={lastDay}
                  value={call.from}
                  onChange={(from) => set({ from })}
                />
              </Field>
              <Field label='Check date'>
                <DatePicker
                  label='Check date'
                  min={firstDay}
                  max={lastDay}
                  value={call.to}
                  onChange={(to) => set({ to })}
                />
              </Field>
            </div>
            <button type='submit' disabled={pending} className={buttonClass('default', 'default', 'w-full')}>
              {pending ? 'Testing…' : 'Backtest'}
            </button>
          </form>
          {children}
        </Card>
      </div>
    </div>
  );
}
