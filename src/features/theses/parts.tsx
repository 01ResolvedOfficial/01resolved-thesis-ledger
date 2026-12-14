// Thesis-specific pieces shared by the list, thesis and author pages.
import { ThumbsDown, ThumbsUp } from 'lucide-react';
import Link from 'next/link';
import type { Condition } from '@/lib/calls';
import { addDays } from '@/lib/days';
import type { Thesis } from '@/lib/theses';
import { pct, share, signedUsd } from './format';
import { Check, Clock, X } from './icons';
import { Badge, cn, toneOf, toneText } from './ui';

/** Open calls read as Initiated proposals do; checked ones as Approved or Rejected. */
export function ResultBadge({ thesis }: { thesis: Pick<Thesis, 'result'> }) {
  if (!thesis.result)
    return (
      <Badge tone='pending' icon={<Clock />}>
        Open
      </Badge>
    );
  return thesis.result.result === 'hit' ? (
    <Badge tone='positive' icon={<Check />}>
      Validated
    </Badge>
  ) : (
    <Badge tone='negative' icon={<X />}>
      Invalidated
    </Badge>
  );
}

/** On a proposal, a call above is a vote of confidence (For), below is Against. */
export function StanceTag({ thesis }: { thesis: Pick<Thesis, 'proposal' | 'condition'> }) {
  if (!thesis.proposal) return null;
  const isFor = thesis.condition === 'at_or_above';
  return isFor ? (
    <Badge tone='positive' icon={<ThumbsUp />}>
      For
    </Badge>
  ) : (
    <Badge tone='negative' icon={<ThumbsDown />}>
      Against
    </Badge>
  );
}

/**
 * PnL always travels with its coverage: the share of the holding whose cost is known.
 * Null PnL (no known cost) shows as a dash, never as zero.
 */
/** Signed PnL. Every caller shows "Cost known for" beside it, so coverage is never hidden. */
export function Pnl({ usd, ofCost, className }: { usd: number | null; ofCost?: number | null; className?: string }) {
  // No cost known: say so plainly, as exchanges do.
  if (usd === null)
    return <span className={cn('font-medium text-semantic-error-foreground', className)}>Not available</span>;
  return (
    <span className={cn('font-medium tabular-nums', toneText[toneOf(usd)], className)}>
      {signedUsd(usd)}
      {ofCost != null && <span className='ml-1 text-xs'>{pct(ofCost, true)}</span>}
    </span>
  );
}

/** Replay of a call over the same horizon, ending on the last day whose 00:00 UTC price is settled. */
export function replayHref(
  slug: string,
  condition: Condition,
  targetUsd: string,
  horizon: number,
  today: string
): string {
  const to = addDays(today, -1);
  const q = new URLSearchParams({ condition, target: targetUsd, from: addDays(to, -horizon), to });
  return `/${slug}/theses/replay?${q}`;
}

/** Past odds: how often the same move happened before, linking to a Replay of the same call ending on the last settled day. Opens in a new tab so a draft is kept. */
export function HitRate({
  slug,
  condition,
  targetUsd,
  horizon,
  today,
  hits,
  windows,
}: {
  slug: string;
  condition: Condition;
  targetUsd: string;
  horizon: number;
  today: string;
  hits: number;
  windows: number;
}) {
  if (windows === 0) return <>—</>;
  return (
    <span className='inline-flex items-baseline gap-1.5'>
      <Link
        href={replayHref(slug, condition, targetUsd, horizon, today)}
        className='underline decoration-general-muted-foreground decoration-dotted underline-offset-4 hover:decoration-general-foreground'
      >
        {share(hits / windows)}
      </Link>
      <OddsCount hits={hits} windows={windows} horizon={horizon} />
    </span>
  );
}

/** How many past stretches of the same length hit, out of all of them, so a thin history shows as thin. */
export function OddsCount({ hits, windows, horizon }: { hits: number; windows: number; horizon: number }) {
  return (
    <span
      className='font-normal text-general-muted-foreground'
      title={`Started on each of ${windows} past days, the same ${horizon}-day call would have won ${hits} times`}
    >
      ({hits} of {windows} {windows === 1 ? 'day' : 'days'})
    </span>
  );
}
