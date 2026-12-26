// Server-only settings and "who's asking?" checks. See README "Who can get in".
//   HOST_PASS          - Josh's host password. He types it once per browser at call.wireddiff.ca/host.
//   CALL_KEY           - shared with www.wireddiff.ca; reads/writes call briefs there and makes each call's password.
//   SITE_URL           - where the brief API lives (default https://www.wireddiff.ca).
//   AGENT_KEY          - shared with the practice agent (empoweredspark/wd-agent); lets it post call lines.
//   HYPERBEAM_API_KEY  - optional: the online browser that shows websites on calls (docs/changes/call-studio.md).
import { cookies } from 'next/headers';
import type { NextRequest } from 'next/server';
import { RoomServiceClient } from 'livekit-server-sdk';
import { sign, unsign } from './password-core';

export const HOST_COOKIE = 'wd_host';
export const TICKET_COOKIE = 'wd_ticket';
export { HOST_IDENTITY } from './brand';
export const hostPass = () => process.env.HOST_PASS ?? '';
export const callKey = () => process.env.CALL_KEY ?? '';
export const agentKey = () => process.env.AGENT_KEY ?? '';
export const siteUrl = () =>
  (process.env.SITE_URL || 'https://www.wireddiff.ca').replace(/\/$/, '');

const YEAR = 365 * 86400_000;
const cookieBase = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
} as const;

// ---- Josh. The cookie is a signed pass, not the password itself. Changing HOST_PASS signs every browser out.

const hostSecret = () =>
  hostPass().length >= 12 ? `host:${hostPass()}:${process.env.LIVEKIT_API_SECRET ?? ''}` : '';

export const hostCookie = () => ({
  name: HOST_COOKIE,
  value: sign(hostSecret(), { host: true, exp: Date.now() + YEAR }),
  options: { ...cookieBase, sameSite: 'lax' as const, maxAge: YEAR / 1000 },
});

export async function isHost(): Promise<boolean> {
  const jar = await cookies();
  return (
    unsign<{ host: boolean; exp: number }>(hostSecret(), jar.get(HOST_COOKIE)?.value)?.host === true
  );
}

// ---- Clients. Typing the right password gets a ticket for that one call. `in` turns true once Josh lets them in.

export type Ticket = { room: string; identity: string; in: boolean; exp: number };
const ticketSecret = () =>
  process.env.LIVEKIT_API_SECRET ? `ticket:${process.env.LIVEKIT_API_SECRET}` : '';

export const ticketCookie = (t: Omit<Ticket, 'exp'>) => ({
  name: TICKET_COOKIE,
  value: sign(ticketSecret(), { ...t, exp: Date.now() + 6 * 3600_000 }),
  options: { ...cookieBase, sameSite: 'strict' as const, maxAge: 6 * 3600 },
});

export async function ticketFor(room: string): Promise<Ticket | null> {
  const jar = await cookies();
  const t = unsign<Ticket>(ticketSecret(), jar.get(TICKET_COOKIE)?.value);
  return t?.room === room ? t : null;
}

export const isRoomName = (s: unknown): s is string =>
  typeof s === 'string' && /^[a-z0-9][a-z0-9-]{2,70}$/.test(s);

export const ipOf = (r: NextRequest) =>
  r.headers.get('x-real-ip') ?? r.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? '?';

export function roomService(): RoomServiceClient | null {
  const { LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET } = process.env;
  if (!LIVEKIT_URL || !LIVEKIT_API_KEY || !LIVEKIT_API_SECRET) return null;
  return new RoomServiceClient(
    LIVEKIT_URL.replace(/^ws/, 'http'),
    LIVEKIT_API_KEY,
    LIVEKIT_API_SECRET,
  );
}
