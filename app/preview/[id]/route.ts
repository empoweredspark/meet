import { callKey, siteUrl } from '@/lib/server-env';

// A live preview: call.wireddiff.ca/preview/<id>. The id is a random UUID, so the link can be shared with the person
// on the call. Served with a policy that blocks all scripts (the page is AI-made HTML + CSS only).
export const dynamic = 'force-dynamic';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CSP = [
  "default-src 'none'",
  "style-src 'unsafe-inline' https://fonts.googleapis.com",
  'font-src https://fonts.gstatic.com data:',
  'img-src data: https:',
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'self'",
].join('; ');

const shell = (title: string, body: string, refresh = false) => `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">${refresh ? '<meta http-equiv="refresh" content="3">' : ''}
<title>${title}</title><style>
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0a0a0a;color:#f4f4f4;font:16px/1.5 system-ui,sans-serif;text-align:center}
b{display:block;font:400 clamp(2.2rem,8vw,4rem)/1.15 Impact,'Anton',sans-serif;letter-spacing:.02em;margin-bottom:.4rem}
span{background:#ff2e93;color:#0a0a0a;padding:0 .2em;display:inline-block;transform:rotate(-3deg)}
p{color:rgba(255,255,255,.65);margin:0 1.5rem}</style></head><body><div>${body}</div></body></html>`;

const page = (html: string, status = 200, extra: Record<string, string> = {}) =>
  new Response(html, {
    status,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': CSP, 'X-Robots-Tag': 'noindex', 'Cache-Control': 'no-store', ...extra },
  });

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!UUID.test(id) || !callKey()) return page(shell('Not found', '<b>WRONG <span>WIRE.</span></b><p>That preview link doesn&#39;t exist.</p>'), 404);
  try {
    const r = await fetch(`${siteUrl()}/api/call-preview?id=${id}`, { headers: { 'x-call-key': callKey() }, cache: 'no-store', signal: AbortSignal.timeout(10000) });
    const d = await r.json();
    const p = d?.preview;
    if (!p) return page(shell('Not found', '<b>WRONG <span>WIRE.</span></b><p>That preview link doesn&#39;t exist.</p>'), 404);
    if (p.status === 'pending')
      return page(shell('Designing…', '<b>DESIGNING <span>IT.</span></b><p>Your preview is being put together. This page refreshes by itself.</p>', true));
    if (p.status === 'failed' || !p.html) return page(shell('Try again', '<b>NOT <span>THIS TIME.</span></b><p>That one didn&#39;t come out. Josh can make another.</p>'));
    return page(String(p.html));
  } catch {
    return page(shell('Hold on', '<b>HOLD <span>ON.</span></b><p>Couldn&#39;t load the preview. Refresh in a moment.</p>'), 502);
  }
}
