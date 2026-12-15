'use client';

import { useWallet } from '@solana/wallet-adapter-react';
import bs58 from 'bs58';
import { Maximize2, Pencil, Play } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type ReactNode, useEffect, useMemo, useState } from 'react';
// Write, preview and sign a thesis. The page sends what the wallet signed; the
// server rebuilds the same message, verifies it and takes its own position snapshot.
import type { DailyPrice } from '@/adapters/market-data';
import type { Figure, Project, Proposal } from '@/adapters/project-data';
import { isWalletAddress } from '@/adapters/solana';
import {
  type Condition,
  canonicalMessage,
  latestCheckDate,
  normalizeUsd,
  requiredMove,
  type SignedCall,
} from '@/lib/calls';
import { addDays, dayStartMs, daysBetween } from '@/lib/days';
import { callFigures } from '@/lib/figures';
import { type Position, pnlAt } from '@/lib/pnl';
import { replayWindows } from '@/lib/replay';
import { readSessionCookie } from '@/lib/session-cookie';
import { imageHashes } from '@/lib/thesis-text';
import { AboutPicker } from './AboutPicker';
import { CallChart, type ChartData } from './CallChart';
import { DatePicker } from './DatePicker';
import { amount, date, figure, pct, share, shortKey, target as targetText, usd } from './format';
import { Lock, Wallet as WalletIcon } from './icons';
import { Modal } from './Modal';
import { HitRate, Pnl, replayHref } from './parts';
import { BODY_MAX, ThesisEditor, type VariableOption } from './ThesisEditor';
import {
  buttonClass,
  Card,
  cn,
  Field,
  inputClass,
  Muted,
  num,
  PillChoice,
  Rule,
  SectionTitle,
  StatRow,
  Table,
  Td,
  Th,
  Tr,
  textareaClass,
} from './ui';
import { WalletPicker } from './Wallets';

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

const CALL_FIGURES = [
  ['target_price', 'Target Price'],
  ['target_date', 'Target Date'],
  ['move_to_target', 'Move to Target'],
] as const;

export function WriteThesis({
  project,
  priceUsd,
  prices,
  chart,
  proposals,
  today,
  nowMs,
}: {
  project: Project;
  priceUsd: number | null;
  prices: readonly DailyPrice[];
  chart: ChartData;
  proposals: readonly Proposal[];
  today: string;
  nowMs: number;
}) {
  const router = useRouter();
  const { publicKey, signMessage, disconnect, connecting } = useWallet();
  const connectedWallet = publicKey?.toBase58() ?? null;

  // The 01Resolved sign-in behind the site proxy: its linked wallet posts without connecting or signing.
  const [account, setAccount] = useState<{ wallet: string; username: string | null } | null>(null);
  // An explicitly connected wallet wins; the account wallet is the default when nothing is connected.
  const wallet = connectedWallet ?? account?.wallet ?? null;
  // Posts from the account wallet are authorized by the verified sign-in, no signature needed.
  const signInAuth = !!account && wallet === account.wallet;

  const [proposalKey, setProposalKey] = useState('');
  const [condition, setCondition] = useState<Condition>('at_or_above');
  // A target above today's price is a call that it rises, one below a call that it falls.
  const setLevel = (text: string) => {
    setTarget(text);
    const v = Number(text);
    if (priceUsd && text !== '' && Number.isFinite(v) && v > 0) {
      setCondition(v >= priceUsd ? 'at_or_above' : 'at_or_below');
    }
  };
  const [target, setTarget] = useState('');
  const [checkDate, setCheckDate] = useState(addDays(today, 30));
  const [dateSet, setDateSet] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [handleInput, setHandleInput] = useState('');
  const [live, setLive] = useState<Live | null>(null);
  const [liveError, setLiveError] = useState<string | null>(null);
  // Bumped to fetch the position again after a failure.
  const [attempt, setAttempt] = useState(0);
  const [picking, setPicking] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [drafting, setDrafting] = useState(false);
  // Attached images by SHA-256, as data URLs, until they are uploaded with the thesis.
  const [images, setImages] = useState<Readonly<Record<string, string>>>({});

  useEffect(() => {
    const session = readSessionCookie(document.cookie);
    if (session?.walletAddress && isWalletAddress(session.walletAddress)) {
      setAccount({ wallet: session.walletAddress, username: session.username });
      // The account's username is the natural handle; anything already signed under this wallet still wins.
      const username = session.username;
      if (username && HANDLE.test(username)) setHandleInput((h) => h || username);
    }
  }, []);

  // The draft survives leaving the page (Replay, Past odds) and reloads, for this tab only.
  const draftKey = `thesis-draft:${project.slug}`;
  const [restored, setRestored] = useState(false);
  useEffect(() => {
    try {
      const d: unknown = JSON.parse(sessionStorage.getItem(draftKey) ?? 'null');
      if (d && typeof d === 'object') {
        const text = (k: string) => {
          const v = (d as Record<string, unknown>)[k];
          return typeof v === 'string' ? v : null;
        };
        setProposalKey(text('proposalKey') ?? '');
        setCondition(text('condition') === 'at_or_below' ? 'at_or_below' : 'at_or_above');
        setTarget(text('target') ?? '');
        const day = text('checkDate');
        if (day && day > today) {
          setCheckDate(day);
          setDateSet((d as { dateSet?: unknown }).dateSet === true);
        }
        setTitle(text('title') ?? '');
        setBody(text('body') ?? '');
      }
      const saved: unknown = JSON.parse(sessionStorage.getItem(`${draftKey}:images`) ?? 'null');
      if (saved && typeof saved === 'object') {
        setImages(
          Object.fromEntries(
            Object.entries(saved).filter(
              (e): e is [string, string] => /^[0-9a-f]{64}$/.test(e[0]) && typeof e[1] === 'string'
            )
          )
        );
      }
    } catch {
      // A broken draft is dropped, never shown half-read.
    }
    setRestored(true);
  }, [draftKey, today]);
  useEffect(() => {
    if (!restored) return;
    sessionStorage.setItem(
      draftKey,
      JSON.stringify({ proposalKey, condition, target, checkDate, dateSet, title, body })
    );
  }, [restored, draftKey, proposalKey, condition, target, checkDate, dateSet, title, body]);
  useEffect(() => {
    if (!restored) return;
    // Only the images the text still shows. Too big for the tab's storage: they stay in memory only.
    const kept = Object.fromEntries(imageHashes(body).flatMap((h) => (images[h] ? [[h, images[h]]] : [])));
    try {
      sessionStorage.setItem(`${draftKey}:images`, JSON.stringify(kept));
    } catch {
      sessionStorage.removeItem(`${draftKey}:images`);
    }
  }, [restored, draftKey, images, body]);
  const [figures, setFigures] = useState<readonly VariableOption[]>([]);

  useEffect(() => {
    let cancelled = false;
    fetch(`/${project.slug}/theses/api/figures`)
      .then((r) => (r.ok ? (r.json() as Promise<{ figures: Figure[] }>) : { figures: [] }))
      .then(({ figures: fs }) => {
        if (cancelled) return;
        setFigures(
          fs.map((f) => {
            const value = figure(f);
            return {
              id: f.id,
              label: f.label,
              group: f.group,
              family: f.family,
              value,
              when: 'Now',
            };
          })
        );
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [project.slug]);

  useEffect(() => {
    setLive(null);
    setLiveError(null);
    if (!wallet) return;
    let stale = false;
    let retry: ReturnType<typeof setTimeout> | undefined;
    fetch(`/${project.slug}/theses/api/position?wallet=${wallet}`)
      .then(async (res) => {
        const json = (await res.json().catch(() => ({}))) as Partial<Live> & { error?: string };
        if (stale) return;
        if (res.ok && json.position) setLive(json as Live);
        else setLiveError(json.error ? `Position could not be loaded: ${json.error}` : 'Position could not be loaded');
      })
      .catch(() => {
        if (stale) return;
        setLiveError('Could not reach the server');
        // A dropped request is usually brief: try once more on our own.
        if (attempt === 0) retry = setTimeout(() => setAttempt(1), 2000);
      });
    return () => {
      stale = true;
      clearTimeout(retry);
    };
  }, [wallet, project.slug, attempt]);

  const targetUsd = canonicalTarget(target);
  const targetNum = targetUsd ? Number(targetUsd) : null;
  const tomorrow = addDays(today, 1);
  const latest = latestCheckDate(today);
  const dateOk = /^\d{4}-\d{2}-\d{2}$/.test(checkDate) && checkDate >= tomorrow && checkDate <= latest;
  const horizon = dateOk ? daysBetween(today, checkDate) : null;
  const move = targetNum !== null && priceUsd ? requiredMove(priceUsd, targetNum) : null;
  // The call's own target, date and move, citable like any figure. The server recomputes them at posting.
  // Listed before they are set, so the author can find them; the server refuses a post without a target and date.
  const set = callFigures({ targetUsd: targetUsd || null, checkDate: dateOk ? checkDate : null }, priceUsd ?? null);
  const callOptions: VariableOption[] = CALL_FIGURES.map(([id, label]) => {
    const f = set.find((x) => x.id === id);
    return { id, label, group: 'Call', value: f ? figure(f) : 'Not set', when: 'Now' };
  });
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

  const ready = !!targetUsd && dateOk && !!title.trim() && !!body.trim() && !!live && HANDLE.test(handle);

  async function signAndPublish() {
    if (!wallet || !targetUsd) return;
    if (!signInAuth && !signMessage) return;
    setBusy(true);
    setError(null);
    try {
      // Base64 bytes of each image the text shows, checked before the wallet is asked to sign.
      const uploads = imageHashes(body).map((h) => {
        const url = images[h];
        if (!url) throw new Error('An image in your thesis is no longer attached. Remove it and attach it again.');
        return url.slice(url.indexOf(',') + 1);
      });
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
      // The account wallet is authorized by the verified 01Resolved sign-in; anything else signs.
      if (!signInAuth && !signMessage) throw new Error('This wallet cannot sign messages');
      const signature = signInAuth
        ? null
        : bs58.encode(
            await (signMessage as NonNullable<typeof signMessage>)(
              new TextEncoder().encode(await canonicalMessage(call))
            )
          );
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
          ...(signature ? { signature } : {}),
          images: uploads,
        }),
      });
      const json = (await res.json()) as { id?: string; error?: string };
      if (!res.ok || !json.id) throw new Error(json.error ?? 'Publishing failed');
      sessionStorage.removeItem(draftKey);
      sessionStorage.removeItem(`${draftKey}:images`);
      router.push(`/${project.slug}/theses/${json.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Signing was cancelled');
      setBusy(false);
    }
  }

  return (
    <div className='flex flex-col gap-4'>
      <div className='grid grid-cols-1 gap-4 lg:grid-cols-10'>
        <div className='col-span-1 flex flex-col items-stretch justify-start gap-4 lg:col-span-7'>
          {/* A set height: the form beside it grows as it fills in, and the chart should not grow with it. */}
          <Card className='flex flex-col gap-4 lg:h-150'>
            <CallChart
              chart={chart}
              targetUsd={targetNum}
              startMs={nowMs}
              startLabel='Today'
              checkMs={dateOk ? dayStartMs(checkDate) : null}
              todayMs={nowMs}
              pick={{
                step: !targetUsd ? 'level' : dateSet ? 'done' : 'date',
                onLevel: (v) => setLevel(v.toFixed(4)),
                onDate: (day) => {
                  setCheckDate(day);
                  setDateSet(true);
                },
              }}
              action={
                <Link
                  href={
                    targetUsd && horizon !== null
                      ? replayHref(project.slug, condition, targetUsd, horizon, today)
                      : `/${project.slug}/theses/replay`
                  }
                  title='See how this call would have done if it had been posted earlier'
                  className={buttonClass('outline', 'sm')}
                >
                  <Play />
                  Backtest
                </Link>
              }
            />
          </Card>
          <section className='flex flex-col gap-4'>
            <SectionTitle>Your position</SectionTitle>
            {!wallet ? (
              <div className='flex flex-col items-start gap-3 rounded-md border border-general-border p-4 md:flex-row md:items-center md:justify-between'>
                <div className='flex items-center gap-3'>
                  <Lock className='size-4 shrink-0 text-general-muted-foreground' aria-hidden='true' />
                  <p className='font-open-sauce-one text-general-muted-foreground text-sm leading-normal'>
                    Connect a wallet to see your {project.symbol} position and post a call.
                  </p>
                </div>
                <button
                  type='button'
                  className={buttonClass('outline', 'sm', 'shrink-0')}
                  onClick={() => setPicking(true)}
                >
                  <WalletIcon />
                  Connect Wallet
                </button>
              </div>
            ) : liveError ? (
              <div className='flex items-center justify-between gap-3'>
                <p className='font-open-sauce-one text-data-red text-sm leading-normal'>{liveError}</p>
                <button type='button' className={buttonClass('outline', 'sm')} onClick={() => setAttempt((a) => a + 1)}>
                  Try again
                </button>
              </div>
            ) : !live ? (
              <Muted className='text-sm'>Loading {shortKey(wallet)}…</Muted>
            ) : (
              <PositionTable
                symbol={project.symbol}
                cells={[
                  amount(live.position.holding),
                  usd(live.position.valueUsd),
                  live.position.avgBuyUsd === null ? '—' : usd(live.position.avgBuyUsd),
                  share(live.position.costKnown),
                  <Pnl key='u' usd={live.position.unrealisedUsd} />,
                  targetNum === null ? '—' : <Pnl key='t' usd={ifHit?.usd ?? null} ofCost={ifHit?.pct} />,
                ]}
              />
            )}
          </section>
        </div>

        <Card className='col-span-1 flex flex-col gap-4 lg:col-span-3'>
          <AboutPicker project={project} proposals={proposals} value={proposalKey} onChange={setProposalKey} />
          <div className='flex flex-col gap-4'>
            <Field label='Price will be'>
              <PillChoice
                name='condition'
                options={[
                  { value: 'at_or_above', label: 'At or Above' },
                  { value: 'at_or_below', label: 'At or Below' },
                ]}
                value={condition}
                onChange={(v) => setCondition(v === 'at_or_below' ? 'at_or_below' : 'at_or_above')}
              />
            </Field>
            <div className='grid grid-cols-2 gap-4'>
              <Field label='Target Price'>
                <div className='relative'>
                  <span className='-translate-y-1/2 pointer-events-none absolute top-1/2 left-3 text-general-muted-foreground text-sm'>
                    $
                  </span>
                  <input
                    aria-label='Target price in USD'
                    inputMode='decimal'
                    value={target}
                    onChange={(e) => setLevel(e.target.value.replace(/[$,\s]/g, ''))}
                    placeholder={priceUsd ? (priceUsd * 1.2).toFixed(4) : '0.0000'}
                    className={cn(inputClass, 'pl-6')}
                  />
                </div>
              </Field>
              <Field label='Target Date'>
                <DatePicker
                  label='Target Date'
                  min={tomorrow}
                  max={latest}
                  value={checkDate}
                  onChange={(day) => {
                    setCheckDate(day);
                    setDateSet(true);
                  }}
                />
              </Field>
            </div>
            <div className='flex flex-col items-stretch justify-start gap-2'>
              <StatRow label='Today'>{priceUsd ? usd(priceUsd) : '—'}</StatRow>
              <StatRow label='Needs'>
                {/* A distance to the target, not a gain: left uncoloured. */}
                {move !== null ? pct(move, true) : '—'}
              </StatRow>
              <StatRow label='Past Odds'>
                {replay && targetUsd && horizon !== null ? (
                  <HitRate
                    slug={project.slug}
                    condition={condition}
                    targetUsd={targetUsd}
                    horizon={horizon}
                    today={today}
                    hits={replay.hits}
                    windows={replay.windows}
                  />
                ) : (
                  '—'
                )}
              </StatRow>
            </div>

            <Rule />
            <Field label='Title'>
              <input
                value={title}
                maxLength={120}
                onChange={(e) => setTitle(e.target.value.replace(/[\r\n]/g, ' '))}
                placeholder={`Why ${project.symbol} gets there`}
                className={inputClass}
              />
            </Field>
            <Field label='Why'>
              <div className='relative'>
                <textarea
                  value={body}
                  maxLength={BODY_MAX}
                  rows={4}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder='Your reasoning'
                  className={cn(textareaClass, 'h-24 max-h-96 min-h-24 resize-y overflow-y-auto pr-10')}
                />
                <button
                  type='button'
                  aria-label='Open the editor'
                  title='Open the editor to format and add 01Resolved Data'
                  onClick={() => setDrafting(true)}
                  className={buttonClass('ghost', 'icon', 'absolute top-0.5 right-0.5')}
                >
                  <Maximize2 />
                </button>
              </div>
              <div className='flex items-center justify-between gap-3'>
                <button
                  type='button'
                  onClick={() => setDrafting(true)}
                  className='flex cursor-pointer items-center gap-1.5 font-open-sauce-one text-general-muted-foreground text-xs hover:text-general-foreground'
                >
                  <Pencil className='size-3.5' />
                  Open Editor
                </button>
                <Muted className='tabular-nums'>
                  {body.length} / {BODY_MAX}
                </Muted>
              </div>
            </Field>
            {drafting && (
              <ThesisEditor
                value={body}
                onChange={setBody}
                variables={[...callOptions, ...figures]}
                images={images}
                onImage={(hash, url) => setImages((m) => ({ ...m, [hash]: url }))}
                onClose={() => setDrafting(false)}
              />
            )}
          </div>

          {wallet && live && !live.handle && (
            <Field label='Handle'>
              <div className='relative'>
                <span className='-translate-y-1/2 pointer-events-none absolute top-1/2 left-3 text-general-muted-foreground text-sm'>
                  @
                </span>
                <input
                  value={handleInput}
                  maxLength={20}
                  onChange={(e) => setHandleInput(e.target.value.toLowerCase())}
                  placeholder='handle'
                  className={cn(inputClass, 'pl-7')}
                />
              </div>
              {handleInput && !HANDLE.test(handleInput) && (
                <p className='font-open-sauce-one text-semantic-error-foreground text-xs leading-normal'>
                  2 to 20 lowercase letters, digits or _
                </p>
              )}
            </Field>
          )}
          <button
            type='button'
            disabled={!!wallet && !ready}
            className={buttonClass('default', 'default', 'w-full')}
            onClick={() => (wallet ? setConfirming(true) : setPicking(true))}
          >
            {!wallet && !connecting && <WalletIcon />}
            {wallet ? 'Publish Thesis' : connecting ? 'Connecting…' : 'Connect Wallet'}
          </button>
          {connectedWallet && (
            <button
              type='button'
              className='mx-auto cursor-pointer font-open-sauce-one text-general-muted-foreground text-xs leading-normal underline-offset-2 hover:text-general-foreground hover:underline'
              onClick={() => disconnect()}
            >
              Disconnect
            </button>
          )}
          {signInAuth && !connectedWallet && (
            <p className='mx-auto font-open-sauce-one text-general-muted-foreground text-xs leading-normal'>
              Posting{account?.username ? ` as @${account.username}` : ''} from your linked wallet. Connect a wallet to
              use a different one.
            </p>
          )}
        </Card>
      </div>

      {picking && <WalletPicker onClose={() => setPicking(false)} />}
      {confirming && wallet && targetUsd && (
        <Modal title={signInAuth ? 'Publish Thesis' : 'Sign to Publish'} onClose={() => !busy && setConfirming(false)}>
          <div className='flex flex-col items-stretch justify-start gap-3'>
            <StatRow label='Token'>{project.symbol}</StatRow>
            <StatRow label='Call'>
              {condition === 'at_or_above' ? 'At or Above' : 'At or Below'} {targetText(targetUsd)}
            </StatRow>
            <StatRow label='Scored On'>{date(checkDate)}, 00:00 UTC</StatRow>
            <StatRow label='Price Now'>{priceUsd ? usd(priceUsd) : '—'}</StatRow>
            <StatRow label='Posted'>{signInAuth ? 'Now' : 'Now, when you sign'}</StatRow>
            <StatRow label='Wallet'>{shortKey(wallet)}</StatRow>
          </div>
          <p className='font-open-sauce-one text-general-muted-foreground text-sm leading-normal'>
            A published call cannot be edited or deleted.
          </p>
          {error && <p className='font-open-sauce-one text-data-red text-sm'>{error}</p>}
          <div className='flex justify-end gap-2'>
            <button
              type='button'
              disabled={busy}
              className={buttonClass('outline')}
              onClick={() => setConfirming(false)}
            >
              Cancel
            </button>
            <button
              type='button'
              disabled={busy || (!signInAuth && !signMessage)}
              className={buttonClass()}
              onClick={signAndPublish}
            >
              {busy
                ? signInAuth
                  ? 'Publishing…'
                  : 'Waiting for wallet…'
                : signInAuth
                  ? 'Publish'
                  : 'Sign and Publish'}
            </button>
          </div>
          {!signInAuth && !signMessage && (
            <p className='font-open-sauce-one text-data-red text-xs'>This wallet cannot sign messages.</p>
          )}
        </Modal>
      )}
    </div>
  );
}

const POSITION_COLUMNS = ['Amount', 'Value', 'Avg. Price', 'Cost Known', 'Unrealised PNL', 'PNL at Target'] as const;

/** One position row, as the positions table on the author page. */
function PositionTable({ symbol, cells }: { symbol: string; cells: readonly ReactNode[] }) {
  return (
    <Table>
      <thead>
        <tr>
          <Th>Token</Th>
          {POSITION_COLUMNS.map((c) => (
            <Th key={c} className='text-right'>
              {c}
            </Th>
          ))}
        </tr>
      </thead>
      <tbody className='[&_tr:last-child]:border-0'>
        <Tr>
          <Td className='font-medium'>{symbol}</Td>
          {cells.map((c, i) => (
            <Td key={POSITION_COLUMNS[i]} className={num}>
              {c}
            </Td>
          ))}
        </Tr>
      </tbody>
    </Table>
  );
}
