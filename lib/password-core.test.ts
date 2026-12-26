import { describe, expect, it } from 'vitest';
import { callPassword, deckKey, makeLimiter, passwordOk, sign, unsign } from './password-core';

const KEY = 'test-key-that-is-long-enough-0001';

describe('call passwords', () => {
  it('looks like K7P-4XM and has nothing easy to mix up', () => {
    for (let i = 0; i < 300; i++)
      expect(callPassword(KEY, `josh-x-co-${i}`)).toMatch(
        /^[A-HJKMNP-Z2-9]{3}-[A-HJKMNP-Z2-9]{3}$/,
      );
  });
  it('is the same example as wireddiff.ca (site/tests/call-password.test.ts)', () => {
    expect(callPassword(KEY, 'josh-x-candle-co-ab12')).toBe('2BK-2C6');
  });
  it('is different for every call', () => {
    expect(
      new Set(Array.from({ length: 500 }, (_, i) => callPassword(KEY, `josh-x-kim-${i}`))).size,
    ).toBe(500);
  });
  it('takes any case, dash or no dash, and nothing else', () => {
    const p = callPassword(KEY, 'josh-x-kim-ab12');
    expect(passwordOk(KEY, 'josh-x-kim-ab12', ` ${p.toLowerCase().replace('-', ' ')} `)).toBe(true);
    expect(passwordOk(KEY, 'josh-x-kim-zz99', p)).toBe(false);
    for (const bad of ['', '-', null, undefined, 42])
      expect(passwordOk(KEY, 'josh-x-kim-ab12', bad)).toBe(false);
  });
  it('lets nobody in when the key is missing', () => {
    expect(callPassword('', 'josh-x-kim-ab12')).toBe('');
    expect(passwordOk('', 'josh-x-kim-ab12', '')).toBe(false);
    expect(deckKey('', 'josh-x-kim-ab12')).toBe('');
  });
});

describe('signed cookies', () => {
  const S = 'a-secret-for-tests';
  it('reads its own and refuses changed, borrowed or old ones', () => {
    const c = sign(S, { room: 'a', exp: 2000 });
    expect(unsign(S, c, 1000)).toEqual({ room: 'a', exp: 2000 });
    expect(unsign(S, c, 3000)).toBeNull();
    expect(unsign('another-secret-here', c, 1000)).toBeNull();
    const other = Buffer.from(JSON.stringify({ room: 'b', exp: 2000 })).toString('base64url');
    expect(unsign(S, `${other}.${c.split('.')[1]}`, 1000)).toBeNull();
    expect(unsign(S, undefined)).toBeNull();
    expect(unsign(S, 'junk')).toBeNull();
  });
});

describe('limiter', () => {
  it('blocks after too many misses, then lets go', () => {
    const l = makeLimiter(3, 1000);
    for (let i = 0; i < 3; i++) l.miss('a', 0);
    expect(l.blocked('a', 10)).toBe(true);
    expect(l.blocked('b', 10)).toBe(false);
    expect(l.blocked('a', 1001)).toBe(false);
  });
});
