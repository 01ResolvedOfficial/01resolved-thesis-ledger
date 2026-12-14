import { describe, expect, it } from 'vitest';
import { readSessionCookie } from '@/lib/session-cookie';
import { sessionStoreDocument } from '@/lib/session-write';

describe('sessionStoreDocument', () => {
  it('writes the persist document the main app and write flow read', () => {
    const encoded = encodeURIComponent(
      sessionStoreDocument({
        user: { id: 7, username: 'paper', walletAddress: 'wallet' },
        tokens: { accessToken: 'access', refreshToken: 'refresh' },
      })
    );
    expect(readSessionCookie(`session-store=${encoded}`)).toEqual({
      accessToken: 'access',
      walletAddress: 'wallet',
      username: 'paper',
    });
  });
});
