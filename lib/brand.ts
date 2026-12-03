// Wired Different call branding helpers.
// Call links look like  call.wireddiff.ca/josh-x-acme-co-7k2p
//   josh-x-<company slug>-<4 random chars>
// The random tail keeps rooms unguessable; the company part makes the link feel made for them.

import { randomString } from './client-utils';

export const HOST_NAME = 'Josh';
/** Start of Josh's LiveKit identity. Only /api/connection-details gives it out, and only to the host cookie. */
export const HOST_IDENTITY = 'wd-host__';
export const BRAND_PINK = '#ff2e93';

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

/** Build a new room name for a call with a company (or a plain random one). */
export function makeRoomName(company?: string): string {
  const slug = company ? slugify(company) : '';
  const tail = randomString(4);
  return slug ? `josh-x-${slug}-${tail}` : `josh-${randomString(4)}-${tail}`;
}

/** "josh-x-acme-co-7k2p" -> "Acme Co". Returns null for rooms that aren't company calls. */
export function companyFromRoom(roomName: string): string | null {
  const m = /^josh-x-(.+)-[a-z0-9]{4}$/.exec(decodeURIComponent(roomName));
  if (!m) return null;
  return m[1]
    .split('-')
    .filter(Boolean)
    .map((w) => (w === 'and' ? '&' : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ');
}

/** Valid vanity room slug (used by the root /[roomName] route). */
export function isRoomSlug(s: string): boolean {
  return /^[a-z0-9][a-z0-9-]{2,70}$/.test(s);
}
