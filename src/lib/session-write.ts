export interface SessionUserForCookie {
  readonly walletAddress?: string | null;
  readonly username?: string | null;
  readonly id?: number;
  readonly email?: string;
  readonly displayName?: string;
  readonly avatar?: string | null;
  readonly nonce?: number;
  readonly providerType?: string;
  readonly role?: string;
  readonly project?: string | null;
  readonly isActive?: boolean;
  readonly createdAt?: string;
  readonly updatedAt?: string;
}

export interface SignInTokens {
  readonly accessToken: string;
  readonly refreshToken: string;
  readonly expiresAt?: number;
}

export interface SignInPayload {
  readonly user: SessionUserForCookie;
  readonly tokens: SignInTokens;
}

/** The zustand-persist document the main 01Resolved app stores in its session-store cookie. */
export function sessionStoreDocument(payload: SignInPayload): string {
  return JSON.stringify({
    state: {
      status: 'ready',
      user: payload.user,
      accessToken: payload.tokens.accessToken,
      refreshToken: payload.tokens.refreshToken,
      sessionRevision: 1,
    },
    version: 0,
  });
}

/** Writes the cookie exactly where the main app's session store reads it, then the caller reloads. */
export function writeSessionCookie(payload: SignInPayload): void {
  const secure = window.location.protocol === 'https:' ? '; secure' : '';
  // biome-ignore lint/suspicious/noDocumentCookie: this writes the exact cross-app session cookie the main app already uses
  document.cookie = `session-store=${encodeURIComponent(sessionStoreDocument(payload))}; path=/; max-age=${7 * 24 * 60 * 60}; samesite=lax${secure}`;
}
