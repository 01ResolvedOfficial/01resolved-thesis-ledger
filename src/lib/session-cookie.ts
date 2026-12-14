export interface SessionCookie {
  readonly accessToken: string;
  readonly walletAddress: string | null;
  readonly username: string | null;
}

/** The main app's persisted session cookie, parsed: token plus the bits of the user the write flow shows. */
export function readSessionCookie(cookieHeader: string): SessionCookie | null {
  try {
    const cookie = cookieHeader.split('; ').find((c) => c.startsWith('session-store='));
    const raw = cookie?.slice('session-store='.length);
    if (!raw) return null;
    const session = JSON.parse(decodeURIComponent(raw)) as {
      state?: {
        accessToken?: unknown;
        user?: { walletAddress?: unknown; username?: unknown } | null;
      };
    };
    const token = session.state?.accessToken;
    if (typeof token !== 'string' || !token) return null;
    const user = session.state?.user;
    return {
      accessToken: token,
      walletAddress: user && typeof user.walletAddress === 'string' ? user.walletAddress : null,
      username: user && typeof user.username === 'string' ? user.username : null,
    };
  } catch {
    return null;
  }
}

/** Whether the main app's persisted session cookie holds both tokens. */
export function hasSessionCookie(cookieHeader: string): boolean {
  try {
    const cookie = cookieHeader.split('; ').find((c) => c.startsWith('session-store='));
    const raw = cookie?.slice('session-store='.length);
    if (!raw) return false;
    const session = JSON.parse(decodeURIComponent(raw)) as {
      state?: { accessToken?: unknown; refreshToken?: unknown };
    };
    return Boolean(
      typeof session.state?.accessToken === 'string' &&
        session.state.accessToken &&
        typeof session.state?.refreshToken === 'string' &&
        session.state.refreshToken
    );
  } catch {
    return false;
  }
}
