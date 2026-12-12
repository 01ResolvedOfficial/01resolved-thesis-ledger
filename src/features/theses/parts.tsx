// Thesis-specific pieces shared by the list, thesis and author pages.
import { Check, Clock, ThumbsDown, ThumbsUp, X } from 'lucide-react';
import type { Thesis } from '@/lib/theses';
import { pct, signedUsd } from './format';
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
      Hit
    </Badge>
  ) : (
    <Badge tone='negative' icon={<X />}>
      Missed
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
