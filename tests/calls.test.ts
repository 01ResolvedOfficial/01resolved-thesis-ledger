import { describe, expect, it } from 'vitest';
import {
  canonicalMessage,
  isDue,
  latestCheckDate,
  normalizeUsd,
  progressToTarget,
  requiredMove,
  score,
} from '@/lib/calls';
import { addDays, dayStartMs, daysBetween } from '@/lib/days';
import { call } from './fixtures';

describe('normalizeUsd', () => {
  it('produces one canonical spelling per value', () => {
    expect(normalizeUsd('0.30')).toBe('0.3');
    expect(normalizeUsd('000.300')).toBe('0.3');
    expect(normalizeUsd('12')).toBe('12');
    expect(normalizeUsd('12.000')).toBe('12');
    expect(normalizeUsd(' 0.000123 ')).toBe('0.000123');
  });

  it('rejects zero, negatives, exponents and junk', () => {
    for (const bad of ['0', '0.000', '-1', '1e3', '$0.3', '0.1.2', '', '0.1234567890123']) {
      expect(() => normalizeUsd(bad), bad).toThrow();
    }
  });
});

describe('canonicalMessage', () => {
  it('reads plainly: the call, how it is scored, token, wallet and time', async () => {
    const msg = await canonicalMessage(call);
    expect(msg.split('\n')[0]).toBe('Sign to post a thesis on 01Resolved');
    expect(msg).toContain('Call: UMBRA at or above $0.3 on Feb 28, 2027');
    expect(msg).toContain('Scored with: the CoinGecko price at 00:00 UTC that day');
    expect(msg).toContain('On: the UMBRA token');
    expect(msg).toContain('Token address: PRVT6TB7uss3FrUd2D9xs2zqDBsa3GbMJMwCQsgmeta');
    expect(msg).toContain(`Wallet: ${call.wallet}`);
    expect(msg).toContain('Posted: Dec 9, 2026, 14:32:00 UTC');
  });

  it('is deterministic and changes with any signed field, including the body', async () => {
    const base = await canonicalMessage(call);
    expect(await canonicalMessage({ ...call })).toBe(base);
    expect(await canonicalMessage({ ...call, body: `${call.body}!` })).not.toBe(base);
    expect(await canonicalMessage({ ...call, targetUsd: '0.31' })).not.toBe(base);
    expect(await canonicalMessage({ ...call, condition: 'at_or_below' })).not.toBe(base);
    expect(
      await canonicalMessage({
        ...call,
        proposal: { publicKey: '13baNpxYCRjSdrVSBpQuzqqtoDtW1hAXm9kRszZK2dY2', title: 'x' },
      })
    ).toContain('On proposal: x (13baNpxYCRjSdrVSBpQuzqqtoDtW1hAXm9kRszZK2dY2)');
  });
});

describe('00:00 UTC scoring', () => {
  it('hits at or above when the price equals or beats the target', () => {
    expect(score('at_or_above', 0.3, 0.3)).toBe('hit');
    expect(score('at_or_above', 0.3, 0.31)).toBe('hit');
    expect(score('at_or_above', 0.3, 0.2999)).toBe('missed');
  });

  it('hits at or below when the price equals or is under the target', () => {
    expect(score('at_or_below', 0.2, 0.2)).toBe('hit');
    expect(score('at_or_below', 0.2, 0.19)).toBe('hit');
    expect(score('at_or_below', 0.2, 0.2001)).toBe('missed');
  });

  it('becomes due 35 minutes after 00:00 UTC on the check date, when CoinGecko publishes the price', () => {
    const midnight = Date.UTC(2027, 1, 28);
    expect(isDue('2027-02-28', midnight)).toBe(false);
    expect(isDue('2027-02-28', midnight + 35 * 60_000 - 1)).toBe(false);
    expect(isDue('2027-02-28', midnight + 35 * 60_000)).toBe(true);
  });

  it('computes the required move', () => {
    expect(requiredMove(0.233, 0.3)).toBeCloseTo(0.2876, 4);
    expect(requiredMove(0.233, 0.2)).toBeCloseTo(-0.1416, 4);
  });
});

describe('latestCheckDate', () => {
  it('allows a check date up to 365 days out, across leap years', () => {
    expect(latestCheckDate('2026-12-12')).toBe('2027-12-12');
    expect(latestCheckDate('2027-03-01')).toBe('2028-02-29');
  });
});

describe('UTC days', () => {
  it('rejects impossible dates and does calendar math in UTC', () => {
    expect(() => dayStartMs('2027-02-30')).toThrow();
    expect(() => dayStartMs('2027-2-1')).toThrow();
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(daysBetween('2026-12-09', '2027-02-28')).toBe(81);
  });
});

describe('progressToTarget', () => {
  it('runs from posting to the target, for calls up and down', () => {
    expect(progressToTarget(0.2, 0.25, 0.3)).toBeCloseTo(0.5, 6);
    expect(progressToTarget(0.3, 0.25, 0.2)).toBeCloseTo(0.5, 6);
  });

  it('holds at 0 when the price moves the wrong way and at 1 past the target', () => {
    expect(progressToTarget(0.2, 0.15, 0.3)).toBe(0);
    expect(progressToTarget(0.2, 0.4, 0.3)).toBe(1);
  });
});
