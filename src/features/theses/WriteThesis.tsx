'use client';

import { useWallet } from '@solana/wallet-adapter-react';
import bs58 from 'bs58';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
// Write, preview and sign a thesis. The page sends what the wallet signed; the
// server rebuilds the same message, verifies it and takes its own position snapshot.
import type { DailyPrice } from '@/adapters/market-data';
import type { Project, Proposal } from '@/adapters/project-data';
import { type Condition, canonicalMessage, normalizeUsd, requiredMove, type SignedCall } from '@/lib/calls';
import { addDays, dayStartMs, daysBetween } from '@/lib/days';
import { type Position, pnlAt } from '@/lib/pnl';
import { replayWindows } from '@/lib/replay';
import { CallChart, type ChartPoint } from './CallChart';
import { amount, conditionText, date, pct, share, shortKey, target as targetText, usd } from './format';
import { Pnl } from './parts';
import { Badge, buttonClass, Card, inputClass, Row, SectionHeading } from './ui';
import { Modal, WalletPicker } from './Wallets';

interface Live {
  readonly position: Position;
  readonly priceUsd: number;
  readonly handle: string | null;
}

const HANDLE = /^[a-z0-9_]{2,20}$/;

function canonicalTarget(input: string): string | null {
  try {
    return normalizeUsd(input);
  } catch {
    return null;
  }
}

export function WriteThesis({
  project,
  priceUsd,
  prices,
  points,
  proposals,
  today,
  nowMs,
}: {
  project: Project;
  priceUsd: number | null;
  prices: readonly DailyPrice[];
  points: readonly ChartPoint[];
  proposals: readonly Proposal[];
  today: string;
  nowMs: number;
}) {
  const router = useRouter();
  const { publicKey, signMessage, disconnect, connecting } = useWallet();
  const wallet = publicKey?.toBase58() ?? null;

  const [proposalKey, setProposalKey] = useState('');
  const [condition, setCondition] = useState<Condition>('at_or_above');
  const [target, setTarget] = useState('');
  const [checkDate, setCheckDate] = useState(addDays(today, 30));
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [handleInput, setHandleInput] = useState('');
  const [live, setLive] = useState<Live | null>(null);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLive(null);
    setLiveError(null);
    if (!wallet) return;
    let stale = false;
    fetch(`/${project.slug}/theses/api/position?wallet=${wallet}`)
      .then(async (res) => {
        const json = (await res.json()) as Live & { error?: string };
        if (stale) return;
        if (res.ok) setLive(json);
        else setLiveError(json.error ?? 'Position could not be loaded');
      })
      .catch(() => !stale && setLiveError('Position could not be loaded'));
    return () => {
      stale = true;
    };
  }, [wallet, project.slug]);

  const targetUsd = canonicalTarget(target);
  const targetNum = targetUsd ? Number(targetUsd) : null;
  const tomorrow = addDays(today, 1);
  const dateOk = /^\d{4}-\d{2}-\d{2}$/.test(checkDate) && checkDate >= tomorrow;
  const horizon = dateOk ? daysBetween(today, checkDate) : null;
  const move = targetNum !== null && priceUsd ? requiredMove(priceUsd, targetNum) : null;
  const replay = useMemo(
    () =>
      targetNum !== null && priceUsd && horizon !== null
        ? replayWindows(prices, condition, targetNum / priceUsd, horizon)
        : null,
    [prices, condition, targetNum, priceUsd, horizon]
  );
  const ifHit = live && targetNum !== null ? pnlAt(live.position, targetNum) : null;
  const handle = live?.handle ?? handleInput.trim().toLowerCase();
  const proposal = proposals.find((p) => p.publicKey === proposalKey) ?? null;

  const problems = [
    !targetUsd && 'Enter a target price, like 0.25',
    !dateOk && `Pick a check date from ${date(tomorrow)}`,
    !title.trim() && 'Add a title',
    !body.trim() && 'Say why',
    wallet && live && !HANDLE.test(handle) && 'Pick a handle: 2 to 20 lowercase letters, digits or _',
  ].filter((p): p is string => typeof p === 'string');

  async function signAndPublish() {
    if (!wallet || !signMessage || !targetUsd) return;
    setBusy(true);
    setError(null);
    try {
      const call: SignedCall = {
        projectSlug: project.slug,
        symbol: project.symbol,
        mint: project.mint,
        proposal: proposal ? { publicKey: proposal.publicKey, title: proposal.title } : null,
        condition,
        targetUsd,
        checkDate,
        title: title.trim(),
        body: body.trim(),
        handle,
        wallet,
        postedAt: new Date().toISOString(),
      };
      const signature = await signMessage(new TextEncoder().encode(await canonicalMessage(call)));
      const res = await fetch(`/${project.slug}/theses/api`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          projectSlug: call.projectSlug,
          proposalKey: call.proposal?.publicKey ?? null,
          condition: call.condition,
          targetUsd: call.targetUsd,
          checkDate: call.checkDate,
          title: call.title,
          body: call.body,
          handle: call.handle,
          wallet: call.wallet,
          postedAt: call.postedAt,
          signature: bs58.encode(signature),
        }),
      });
      const json = (await res.json()) as { id?: string; error?: string };
      if (!res.ok || !json.id) throw new Error(json.error ?? 'Publishing failed');
      router.push(`/${project.slug}/theses/${json.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Signing was cancelled');
      setBusy(false);
    }
  }

  return (
    <div className='grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]'>
      <div className='min-w-0 space-y-6'>
        <Card>
          <CallChart
            points={points}
            targetUsd={targetNum}
            startMs={nowMs}
            startLabel='Today'
            checkMs={dateOk ? dayStartMs(checkDate) : null}
            todayMs={nowMs}
          />
        </Card>

        <Card className='space-y-4'>
          <label className='block space-y-1.5 text-sm'>
            <span className='text-general-muted-foreground'>About</span>
            <select value={proposalKey} onChange={(e) => setProposalKey(e.target.value)} className={inputClass}>
              <option value=''>{project.symbol} price</option>
              {proposals.map((p) => (
                <option key={p.publicKey} value={p.publicKey}>
                  Proposal: {p.title}
                </option>
              ))}
            </select>
            {proposal && (
              <span className='block text-general-muted-foreground text-xs'>
                On a proposal, a call at or above reads as For, at or below as Against.
              </span>
            )}
          </label>
          <label className='block space-y-1.5 text-sm'>
            <span className='text-general-muted-foreground'>Title</span>
            <input
              value={title}
              maxLength={120}
              onChange={(e) => setTitle(e.target.value.replace(/[\r\n]/g, ' '))}
              placeholder={`Why ${project.symbol} gets there`}
              className={inputClass}
            />
          </label>
          <label className='block space-y-1.5 text-sm'>
            <span className='text-general-muted-foreground'>Why</span>
            <textarea
              value={body}
              maxLength={4000}
              rows={8}
              onChange={(e) => setBody(e.target.value)}
              placeholder='Your reasoning. It is hashed into the signed message, so it cannot change later.'
              className={`${inputClass} h-auto resize-y leading-6`}
            />
            <span className='block text-right text-general-muted-foreground text-xs tabular-nums'>
              {body.length} / 4000
            </span>
          </label>
        </Card>
      </div>

      <div className='space-y-6'>
        <Card className='space-y-3'>
          <SectionHeading>Call</SectionHeading>
          <div className='grid grid-cols-[auto_1fr] gap-2'>
            <select
              aria-label='Condition'
              value={condition}
              onChange={(e) => setCondition(e.target.value === 'at_or_below' ? 'at_or_below' : 'at_or_above')}
              className={inputClass}
            >
              <option value='at_or_above'>at or above</option>
              <option value='at_or_below'>at or below</option>
            </select>
            <input
              aria-label='Target price in USD'
              inputMode='decimal'
              value={target}
              onChange={(e) => setTarget(e.target.value.replace(/[$,\s]/g, ''))}
              placeholder={priceUsd ? `$ e.g. ${Number((priceUsd * 1.2).toPrecision(3))}` : '$'}
              className={inputClass}
            />
          </div>
          <label className='block space-y-1.5 text-sm'>
            <span className='text-general-muted-foreground'>Check date, scored at 00:00 UTC</span>
            <input
              type='date'
              min={tomorrow}
              value={checkDate}
              onChange={(e) => setCheckDate(e.target.value)}
              className={inputClass}
            />
          </label>
          <dl className='divide-y divide-general-border'>
            <Row label='Price now'>{priceUsd ? usd(priceUsd) : '—'}</Row>
            <Row label='Move needed'>{move === null ? '—' : pct(move, true)}</Row>
            <Row label='Historical replay'>
              {replay && replay.windows > 0
                ? `${replay.hits} of ${replay.windows} (${share(replay.hits / replay.windows)})`
                : '—'}
            </Row>
          </dl>
          {replay && horizon !== null && move !== null && replay.windows > 0 && (
            <p className='text-general-muted-foreground text-xs leading-normal'>
              In {replay.hits} of {replay.windows} past {horizon}-day windows, {project.symbol} ended{' '}
              {conditionText(condition)} {(1 + move).toFixed(3)}× its starting price, on 00:00 UTC prices.
            </p>
          )}
        </Card>

        <Card className='space-y-3'>
          <SectionHeading>Your position</SectionHeading>
          {!wallet ? (
            <>
              <p className='text-general-muted-foreground text-sm'>
                Connect the wallet you trade with. Your holding is saved with the call when you publish.
              </p>
              <button type='button' className={`${buttonClass('outline')} w-full`} onClick={() => setPicking(true)}>
                {connecting ? 'Connecting…' : 'Connect wallet'}
              </button>
            </>
          ) : liveError ? (
            <p className='text-[#FF6477] text-sm'>{liveError}</p>
          ) : !live ? (
            <p className='text-general-muted-foreground text-sm'>Loading {shortKey(wallet)}…</p>
          ) : (
            <dl className='divide-y divide-general-border'>
              <Row label='Holding'>
                {amount(live.position.holding)} {project.symbol}
              </Row>
              <Row label='Cost known'>{share(live.position.costKnown)}</Row>
              <Row label='Unrealised PnL'>
                <Pnl usd={live.position.unrealisedUsd} costKnown={live.position.costKnown} />
              </Row>
              <Row label='If the call hits'>
                <Pnl usd={ifHit?.usd ?? null} ofCost={ifHit?.pct} costKnown={live.position.costKnown} />
              </Row>
            </dl>
          )}
        </Card>

        <Card className='space-y-3'>
          {wallet && live && (
            <div className='flex flex-wrap items-center gap-2 text-sm'>
              {live.handle ? (
                <>
                  <span className='text-general-muted-foreground'>Posting as</span>
                  <span className='font-medium'>@{live.handle}</span>
                </>
              ) : (
                <label className='flex w-full items-center gap-2'>
                  <span className='shrink-0 text-general-muted-foreground'>Posting as @</span>
                  <input
                    value={handleInput}
                    maxLength={20}
                    onChange={(e) => setHandleInput(e.target.value.toLowerCase())}
                    placeholder='handle'
                    className={inputClass}
                  />
                </label>
              )}
              <Badge tone={live.position.holding > 0 ? 'positive' : 'neutral'}>
                {live.position.holding > 0 ? 'Holder, verified' : 'Not holding'}
              </Badge>
            </div>
          )}
          {problems.length > 0 && (
            <ul className='list-disc space-y-0.5 pl-4 text-general-muted-foreground text-xs'>
              {problems.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          )}
          <button
            type='button'
            disabled={!!wallet && (problems.length > 0 || !live)}
            className={`${buttonClass()} w-full`}
            onClick={() => (wallet ? setConfirming(true) : setPicking(true))}
          >
            {wallet ? 'Sign to publish' : 'Connect wallet to publish'}
          </button>
          {wallet && (
            <button
              type='button'
              className='w-full text-general-muted-foreground text-xs hover:underline'
              onClick={() => disconnect()}
            >
              Disconnect {shortKey(wallet)}
            </button>
          )}
        </Card>
      </div>

      {picking && <WalletPicker onClose={() => setPicking(false)} />}
      {confirming && wallet && targetUsd && (
        <Modal title='Sign to publish' onClose={() => !busy && setConfirming(false)}>
          <dl className='divide-y divide-general-border'>
            <Row label='Token'>{project.symbol}</Row>
            <Row label='Call'>
              {conditionText(condition)} {targetText(targetUsd)}
            </Row>
            <Row label='Scored on'>{date(checkDate)}, 00:00 UTC</Row>
            <Row label='Price now'>{priceUsd ? usd(priceUsd) : '—'}</Row>
            <Row label='Posted'>Now, when you sign</Row>
            <Row label='Wallet'>
              <span className='font-mono text-xs'>{shortKey(wallet)}</span>
            </Row>
          </dl>
          <p className='rounded-md bg-general-background-alt p-3 text-general-foreground text-sm'>
            A published call cannot be edited or deleted.
          </p>
          {error && <p className='text-[#FF6477] text-sm'>{error}</p>}
          <div className='flex justify-end gap-2'>
            <button
              type='button'
              disabled={busy}
              className={buttonClass('outline')}
              onClick={() => setConfirming(false)}
            >
              Cancel
            </button>
            <button type='button' disabled={busy || !signMessage} className={buttonClass()} onClick={signAndPublish}>
              {busy ? 'Waiting for wallet…' : 'Sign and publish'}
            </button>
          </div>
          {!signMessage && <p className='text-[#FF6477] text-xs'>This wallet cannot sign messages.</p>}
        </Modal>
      )}
    </div>
  );
}
