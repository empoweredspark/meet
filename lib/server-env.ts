// Server-only settings for the host copilot (2 Dec 2026). See README "Copilot".
//   HOST_PASS  - Josh's host password. Visiting /host?key=HOST_PASS once sets a cookie that shows him the copilot.
//   CALL_KEY   - shared with www.wireddiff.ca; lets this server read/write call briefs there.
//   SITE_URL   - where the brief API lives (default https://www.wireddiff.ca).
//   AGENT_KEY  - shared with the practice agent (empoweredspark/wd-agent); lets it post call lines to /api/agent-live.
import { cookies } from 'next/headers';

export const HOST_COOKIE = 'wd_host';
export { HOST_IDENTITY } from './brand';
export const hostPass = () => process.env.HOST_PASS ?? '';
export const callKey = () => process.env.CALL_KEY ?? '';
export const agentKey = () => process.env.AGENT_KEY ?? '';
export const siteUrl = () => (process.env.SITE_URL || 'https://www.wireddiff.ca').replace(/\/$/, '');

export async function isHost(): Promise<boolean> {
  const pass = hostPass();
  if (pass.length < 12) return false;
  const jar = await cookies();
  return jar.get(HOST_COOKIE)?.value === pass;
}

export const isRoomName = (s: unknown): s is string => typeof s === 'string' && /^[a-z0-9][a-z0-9-]{2,70}$/.test(s);
