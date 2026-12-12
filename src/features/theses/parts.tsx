// Thesis-specific pieces shared by the list, thesis and author pages.
import { Check, Clock, ThumbsDown, ThumbsUp, X } from 'lucide-react';
import type { Thesis } from '@/lib/theses';
import { pct, share, signedUsd } from './format';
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
export function Pnl({
  usd,
  ofCost,
  costKnown,
  className,
}: {
  usd: number | null;
  ofCost?: number | null;
  costKnown: number;
  className?: string;
}) {
  // No cost known: say so plainly, as exchanges do, rather than a dash and 0% coverage.
  if (usd === null)
    return <span className={cn('font-medium text-semantic-error-foreground', className)}>Not available</span>;
  return (
    <span className={cn('inline-flex flex-col items-end tabular-nums', className)}>
      <span className={cn('font-medium', toneText[toneOf(usd)])}>
        {signedUsd(usd)}
        {ofCost != null && <span className='ml-1 text-xs'>{pct(ofCost, true)}</span>}
      </span>
      <span className='font-normal text-general-muted-foreground text-xs'>{share(costKnown)} cost known</span>
    </span>
  );
}
