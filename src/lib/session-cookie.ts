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
