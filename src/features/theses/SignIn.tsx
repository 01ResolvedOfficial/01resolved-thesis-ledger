'use client';

import { type FormEvent, useEffect, useState } from 'react';
import { readSessionCookie } from '@/lib/session-cookie';
import { writeSessionCookie } from '@/lib/session-write';
import { LogIn } from './icons';
import { Modal } from './Modal';
import { buttonClass, inputClass, labelClass } from './ui';

type Account = NonNullable<ReturnType<typeof readSessionCookie>>;

const thesisApi = (path: string): string | null => {
  const match = window.location.pathname.match(/^\/([^/]+)\/theses(?:\/|$)/);
  return match ? `/${match[1]}/theses/api/${path}` : null;
};

const errorText = async (res: Response, fallback: string): Promise<string> => {
  try {
    const body = (await res.json()) as { error?: unknown; message?: unknown; meta?: { message?: unknown } };
    if (typeof body.error === 'string' && body.error) return body.error;
    if (typeof body.message === 'string' && body.message) return body.message;
    if (typeof body.meta?.message === 'string' && body.meta.message) return body.meta.message;
  } catch {
    // The upstream error was not JSON.
  }
  return fallback;
};

async function signInWithPassword(email: string, password: string): Promise<void> {
  const api = thesisApi('signin');
  if (!api) throw new Error('This page cannot sign in');
  const res = await fetch(api, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) throw new Error(await errorText(res, 'Sign in failed'));
  const body = (await res.json()) as { data?: Parameters<typeof writeSessionCookie>[0] };
  if (!body.data?.tokens?.accessToken || !body.data.tokens.refreshToken || !body.data.user) {
    throw new Error('Sign in returned no session');
  }
  writeSessionCookie(body.data);
  window.location.reload();
}

async function startGoogleSignIn(): Promise<void> {
  sessionStorage.removeItem('thesis-social-signin');
  const callbackURL = `${window.location.pathname}${window.location.search}`;
  const res = await fetch('/auth/sign-in/social', {
    method: 'POST',
    credentials: 'include',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ provider: 'google', callbackURL, errorCallbackURL: callbackURL, disableRedirect: true }),
  });
  if (!res.ok) throw new Error(await errorText(res, 'Google sign-in could not start'));
  const body = (await res.json()) as { url?: unknown };
  if (typeof body.url !== 'string' || !body.url) throw new Error('Google sign-in returned no redirect');
  window.location.assign(body.url);
}

/** After Google returns to a thesis page, exchanges the Better Auth session for the main app's session cookie. */
export function SocialSessionBridge() {
  useEffect(() => {
    if (readSessionCookie(document.cookie)) return;
    if (sessionStorage.getItem('thesis-social-signin')) return;
    const run = async () => {
      const api = thesisApi('signin-social');
      if (!api) return;
      const sessionRes = await fetch('/auth/get-session', { credentials: 'include' });
      if (!sessionRes.ok) return;
      const session = (await sessionRes.json()) as { session?: unknown } | null;
      if (!session?.session) return;
      sessionStorage.setItem('thesis-social-signin', '1');
      const tokenRes = await fetch('/auth/get-access-token', {
        method: 'POST',
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ providerId: 'google' }),
      });
      if (!tokenRes.ok) return;
      const token = (await tokenRes.json()) as { idToken?: unknown };
      if (typeof token.idToken !== 'string' || !token.idToken) return;
      const signin = await fetch(api, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ provider: 'google', token: token.idToken }),
      });
      if (!signin.ok) return;
      const body = (await signin.json()) as { data?: Parameters<typeof writeSessionCookie>[0] };
      if (!body.data?.tokens?.accessToken || !body.data.tokens.refreshToken || !body.data.user) return;
      writeSessionCookie(body.data);
      // The main site drops the Better Auth session once it has minted its own, so this bridge does not sign
      // the person back in after they sign out there.
      void fetch('/auth/sign-out', { method: 'POST', credentials: 'include' }).catch(() => undefined);
      window.location.reload();
    };
    run().catch(() => undefined);
  }, []);
  return null;
}

function SignInDialog({ onClose }: { onClose: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState<'password' | 'google' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy('password');
    setError(null);
    try {
      await signInWithPassword(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed');
      setBusy(null);
    }
  };

  const google = async () => {
    setBusy('google');
    setError(null);
    try {
      await startGoogleSignIn();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in could not start');
      setBusy(null);
    }
  };

  return (
    <Modal
      title='Sign In'
      subtitle='Use your 01Resolved account. You stay on this page.'
      onClose={() => busy === null && onClose()}
    >
      <div className='flex flex-col gap-4'>
        <button
          type='button'
          onClick={google}
          disabled={busy !== null}
          className={buttonClass('secondary', 'default', 'w-full')}
        >
          {busy === 'google' ? 'Opening Google…' : 'Continue with Google'}
        </button>
        <div className='flex items-center gap-3'>
          <span className='h-px flex-1 bg-general-border' />
          <span className='text-general-muted-foreground text-xs'>or</span>
          <span className='h-px flex-1 bg-general-border' />
        </div>
        <form onSubmit={submit} className='flex flex-col gap-3'>
          <label className='flex flex-col gap-1.5'>
            <span className={labelClass}>Email</span>
            <input
              className={inputClass}
              type='email'
              autoComplete='email'
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder='name@example.com'
            />
          </label>
          <label className='flex flex-col gap-1.5'>
            <span className={labelClass}>Password</span>
            <input
              className={inputClass}
              type='password'
              autoComplete='current-password'
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder='••••••••'
            />
          </label>
          {error && <p className='text-data-red text-sm'>{error}</p>}
          <button
            type='submit'
            disabled={busy !== null || !email || !password}
            className={buttonClass('default', 'default', 'w-full')}
          >
            {busy === 'password' ? 'Signing in…' : 'Sign In'}
          </button>
        </form>
      </div>
    </Modal>
  );
}

const accountLabel = (account: Account): string => {
  if (account.username) return `@${account.username}`;
  if (account.walletAddress) return `${account.walletAddress.slice(0, 4)}…${account.walletAddress.slice(-4)}`;
  return 'Signed in';
};

export function SignInButton({ mobile = false }: { mobile?: boolean }) {
  const [open, setOpen] = useState(false);
  const [account, setAccount] = useState<Account | null>(null);

  useEffect(() => {
    setAccount(readSessionCookie(document.cookie));
  }, []);

  if (account) {
    return (
      <span
        className={
          mobile
            ? 'inline-flex h-9 w-full items-center justify-center rounded-md border border-[#171717] px-4 font-medium text-[#e5e5e5] text-sm'
            : 'inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-md border border-[#171717] px-3 font-medium text-[#e5e5e5] text-sm'
        }
      >
        {accountLabel(account)}
      </span>
    );
  }

  return (
    <>
      <button
        type='button'
        onClick={() => setOpen(true)}
        className={
          mobile
            ? 'inline-flex h-9 w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md bg-[#F5F5F5] px-4 py-2 font-medium text-[#0A0A0A] text-sm shadow-xs transition-all hover:bg-[rgba(245,245,245,0.5)]'
            : 'inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md bg-[#F5F5F5] px-4 py-2 font-medium text-[#0A0A0A] text-sm shadow-xs transition-all hover:bg-[rgba(245,245,245,0.5)]'
        }
      >
        <LogIn className={mobile ? 'size-4 text-[#0A0A0A]' : 'hidden size-4 text-[#0A0A0A] md:block'} />
        Sign In
      </button>
      {open && <SignInDialog onClose={() => setOpen(false)} />}
    </>
  );
}
