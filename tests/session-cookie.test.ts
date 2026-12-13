import { describe, expect, it } from 'vitest';
import { hasSessionCookie } from '@/lib/session-cookie';

const cookie = (state: object) =>
  `theme=dark; session-store=${encodeURIComponent(JSON.stringify({ state, version: 0 }))}`;

describe('hasSessionCookie', () => {
  it('detects a live main-app session behind the proxy', () => {
    expect(hasSessionCookie(cookie({ accessToken: 'a', refreshToken: 'r' }))).toBe(true);
  });

  it('rejects missing, empty and malformed sessions', () => {
    expect(hasSessionCookie('')).toBe(false);
    expect(hasSessionCookie(cookie({ accessToken: '', refreshToken: 'r' }))).toBe(false);
    expect(hasSessionCookie('session-store=not-json')).toBe(false);
  });
});
