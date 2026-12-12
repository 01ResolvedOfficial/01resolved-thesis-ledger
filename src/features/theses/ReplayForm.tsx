'use client';

// The Replay inputs, laid out like the Write form. Submitting reloads the page with the call in the URL.
import { usePathname, useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import type { Condition } from '@/lib/calls';
import { DatePicker } from './DatePicker';
import { buttonClass, cn, Field, inputClass, PillChoice } from './ui';

export function ReplayForm({
  condition: c0,
  target: t0,
  from: f0,
  to: to0,
  firstDay,
  lastDay,
}: {
  condition: Condition;
  target: string;
  from: string;
  to: string;
  firstDay: string;
  lastDay: string;
}) {
  const router = useRouter();
  const path = usePathname();
  const [pending, start] = useTransition();
  const [condition, setCondition] = useState(c0);
  const [target, setTarget] = useState(t0);
  const [from, setFrom] = useState(f0);
  const [to, setTo] = useState(to0);

  return (
    <form
      className='flex flex-col gap-4'
      onSubmit={(e) => {
        e.preventDefault();
        const q = new URLSearchParams({ condition, target, from, to });
        start(() => router.push(`${path}?${q}`, { scroll: false }));
      }}
    >
      <Field label='Price will be'>
        <PillChoice
          name='condition'
          value={condition}
          onChange={(v) => setCondition(v === 'at_or_below' ? 'at_or_below' : 'at_or_above')}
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
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            className={cn(inputClass, 'pl-6')}
          />
        </div>
      </Field>
      <div className='grid grid-cols-2 gap-4'>
        <Field label='Posted on'>
          <DatePicker label='Posted on' min={firstDay} max={lastDay} value={from} onChange={setFrom} />
        </Field>
        <Field label='Check date'>
          <DatePicker label='Check date' min={firstDay} max={lastDay} value={to} onChange={setTo} />
        </Field>
      </div>
      <button type='submit' disabled={pending} className={buttonClass('default', 'default', 'w-full')}>
        {pending ? 'Replaying…' : 'Replay'}
      </button>
    </form>
  );
}
