// Pure rules for the waiting room (step 7a), tested in lib/waiting-core.test.ts.
import { HOST_IDENTITY } from './brand';

/** Josh's phone remote. Invisible to everyone else in the call. */
export const REMOTE_IDENTITY = 'wd-remote__';

/** Public https sites only: no IP addresses, no local names, no ports, no logins in the address. */
export function safeSite(raw: unknown): URL | null {
  if (typeof raw !== 'string') return null;
  try {
    const u = new URL(raw);
    if (u.protocol !== 'https:' || u.port || u.username || u.password) return null;
    const h = u.hostname.toLowerCase();
    if (
      !h.includes('.') ||
      /^[\d.]+$/.test(h) ||
      h.includes(':') ||
      h.startsWith('[') ||
      /(^|\.)(localhost|local|internal|lan)$/.test(h)
    )
      return null;
    return u;
  } catch {
    return null;
  }
}

/** Whether a site's headers let call.wireddiff.ca show it in a frame. */
export function framingAllowed(xFrameOptions: string | null, csp: string | null): boolean {
  if (xFrameOptions && xFrameOptions.trim()) return false;
  const fa = /frame-ancestors\s+([^;]*)/i.exec(csp ?? '')?.[1]?.trim();
  if (!fa) return true;
  return fa
    .split(/\s+/)
    .some(
      (s) =>
        s === '*' ||
        s === 'https:' ||
        /^(https:\/\/)?(\*\.)?wireddiff\.ca$|^(https:\/\/)?call\.wireddiff\.ca$/.test(s),
    );
}

/**
 * The LiveKit identity for someone joining. Josh (checked on the server by his host cookie) gets "wd-host__…";
 * nobody else can end up with anything starting "wd-" (host or remote).
 */
export function participantIdentity(name: string, postfix: string, host: boolean): string {
  if (host) return `${HOST_IDENTITY}${postfix}`;
  const id = `${name}__${postfix}`;
  return id.toLowerCase().startsWith('wd-') ? `guest-${id}` : id;
}
