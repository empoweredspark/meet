// The password for a call. Every call has its own room, so every call has its own password. It's worked out from the
// room's name and the shared CALL_KEY (only the servers have it), so nothing is stored and the same password can be
// made here, by wireddiff.ca (invites) and by Josh's Stream Deck bridge.
//
// KEEP IN STEP with empoweredspark/neiszner.app site/src/lib/call-password.ts (tests in both check the same example).
import { createHmac, timingSafeEqual } from 'node:crypto';

// No 0/O, 1/I/L: easy to read out on the phone.
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/** "K7P-4XM". Empty when there's no key, and an empty password never lets anyone in. */
export function callPassword(key: string, room: string): string {
  if (key.length < 24) return '';
  const bytes = createHmac('sha256', key).update(`wd-call-password:v1:${room}`).digest();
  const six = Array.from(bytes.subarray(0, 6), (b) => LETTERS[b % LETTERS.length]).join('');
  return `${six.slice(0, 3)}-${six.slice(3)}`;
}

/** What people type: any case, with or without the dash or spaces. */
export const tidyPassword = (typed: string) => typed.toUpperCase().replace(/[^A-Z0-9]/g, '');

export function passwordOk(key: string, room: string, typed: unknown): boolean {
  const right = tidyPassword(callPassword(key, room));
  if (!right || typeof typed !== 'string') return false;
  return sameText(tidyPassword(typed), right);
}

export function sameText(a: string, b: string): boolean {
  const x = createHmac('sha256', 'cmp').update(a).digest();
  const y = createHmac('sha256', 'cmp').update(b).digest();
  return timingSafeEqual(x, y);
}

/** Proves a Stream Deck or phone remote message came from Josh's side. Only the servers and his host page get it. */
export const deckKey = (key: string, room: string) =>
  key.length < 24
    ? ''
    : createHmac('sha256', key).update(`wd-deck:v1:${room}`).digest('base64url').slice(0, 32);

// ---- signed cookies: "<data>.<signature>", so a browser can hold one but can't make or change one

export function sign(secret: string, data: object): string {
  const body = Buffer.from(JSON.stringify(data)).toString('base64url');
  return `${body}.${createHmac('sha256', secret).update(body).digest('base64url')}`;
}

/** The data, or null if it was changed, isn't ours, or has run out (`exp`, in ms). */
export function unsign<T extends { exp: number }>(
  secret: string,
  value: string | undefined,
  now = Date.now(),
): T | null {
  if (!value || secret.length < 12) return null;
  const [body, sig] = value.split('.');
  if (!body || !sig) return null;
  if (!sameText(sig, createHmac('sha256', secret).update(body).digest('base64url'))) return null;
  try {
    const d = JSON.parse(Buffer.from(body, 'base64url').toString()) as T;
    return typeof d.exp === 'number' && d.exp > now ? d : null;
  } catch {
    return null;
  }
}

// ---- slow down guessing (per server instance; the password itself has ~890 million possibilities)

export function makeLimiter(max: number, windowMs: number) {
  const seen = new Map<string, { n: number; until: number }>();
  return {
    blocked(id: string, now = Date.now()) {
      const s = seen.get(id);
      return Boolean(s && s.until > now && s.n >= max);
    },
    miss(id: string, now = Date.now()) {
      if (seen.size > 5000) for (const [k, v] of seen) if (v.until <= now) seen.delete(k);
      const s = seen.get(id);
      if (!s || s.until <= now) seen.set(id, { n: 1, until: now + windowMs });
      else s.n++;
    },
    clear: (id: string) => void seen.delete(id),
  };
}
