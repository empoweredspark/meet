import { NextRequest, NextResponse } from 'next/server';
import { callKey, isHost, isRoomName, siteUrl } from '@/lib/server-env';
import { sameText } from '@/lib/password-core';
import { safeSite } from '@/lib/waiting-core';
import { mainPages, type SitePage } from '@/lib/site-links-core';

// The buttons for a call, filled in by themselves.   GET ?room=... -> { ok, theirs, mine }.  Josh only (his sign-in, or the Stream Deck bridge's x-call-key).
//   theirs  the client's own website: Home plus the pages in its menu
//   mine    Josh's page library (www.wireddiff.ca /api/call-pages)
export const dynamic = 'force-dynamic';

const cache = new Map<string, { at: number; pages: SitePage[] }>();

async function theirPages(raw: unknown): Promise<SitePage[]> {
  let home = safeSite(raw);
  if (!home) return [];
  const hit = cache.get(home.origin);
  if (hit && Date.now() - hit.at < 10 * 60_000) return hit.pages;
  let pages = mainPages('', home);
  try {
    for (let hop = 0; hop < 3 && home; hop++) {
      const r: Response = await fetch(home.origin + '/', {
        redirect: 'manual',
        cache: 'no-store',
        signal: AbortSignal.timeout(6000),
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; WiredDifferent/1.0; +https://wireddiff.ca)',
        },
      });
      if (r.status >= 300 && r.status < 400) {
        void r.body?.cancel();
        home = safeSite(new URL(r.headers.get('location') ?? '', home).toString());
        continue;
      }
      if (r.ok) pages = mainPages((await r.text()).slice(0, 600_000), home);
      break;
    }
  } catch {
    /* their site is slow or down: Home is still there */
  }
  if (cache.size > 200) cache.clear();
  cache.set(safeSite(raw)!.origin, { at: Date.now(), pages });
  return pages;
}

export async function GET(request: NextRequest) {
  // Josh's browser, or his Stream Deck bridge with the shared key.
  const deck =
    callKey().length >= 24 && sameText(request.headers.get('x-call-key') ?? '', callKey());
  if (!deck && !(await isHost())) return NextResponse.json({ ok: false }, { status: 401 });
  const room = request.nextUrl.searchParams.get('room');
  if (!isRoomName(room)) return NextResponse.json({ ok: false }, { status: 400 });
  const ask = (path: string) =>
    fetch(`${siteUrl()}${path}`, {
      headers: { 'x-call-key': callKey() },
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    })
      .then((r) => r.json())
      .catch(() => null);
  const [brief, lib] = await Promise.all([
    ask(`/api/call-brief?room=${encodeURIComponent(room)}`),
    ask('/api/call-pages'),
  ]);
  const theirs = await theirPages(brief?.brief?.website);
  const mine = (Array.isArray(lib?.pages) ? lib.pages : []).filter((p: SitePage) =>
    safeSite(p?.url),
  );
  return NextResponse.json(
    { ok: true, theirs, mine },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
