import { NextRequest, NextResponse } from 'next/server';
import { callKey, isHost, isRoomName, siteUrl, ticketFor } from '@/lib/server-env';
import { framingAllowed, safeSite } from '@/lib/waiting-core';

// The branded waiting room (WD Live step 7a, docs/changes/waiting-room.md). Anyone with the link gets the start time; the
// rest needs the call's password (their ticket).
//   GET ?room=josh-x-…  ->  { ok, business, logo, website, frameable, startsAt, minutes }
// Only what the person on the call already knows about themselves (their business, logo and website) and when the
// call starts. Never their name, email, phone, notes or Josh's prep. Their site is checked from here, so their browser
// only tries to show it in a frame if the site allows that.

export const dynamic = 'force-dynamic';

type Brief = {
  business?: unknown;
  website?: unknown;
  booking?: {
    logo_url?: unknown;
    starts_at?: unknown;
    minutes?: unknown;
    status?: unknown;
    asap?: unknown;
  } | null;
};

const frameCache = new Map<string, { ok: boolean; at: number }>();

/** Whether their site lets itself be shown inside another page (X-Frame-Options / CSP frame-ancestors). */
async function frameable(u: URL): Promise<boolean> {
  const hit = frameCache.get(u.origin);
  if (hit && Date.now() - hit.at < 10 * 60_000) return hit.ok;
  let ok = false;
  try {
    // At most one redirect (http→https, bare→www), and only to another public https address.
    const get = (url: string) =>
      fetch(url, { redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(4000) });
    let r = await get(u.origin + '/');
    let final: URL | null = u;
    if (r.status >= 300 && r.status < 400) {
      void r.body?.cancel();
      final = safeSite(new URL(r.headers.get('location') ?? '', u).toString());
      if (!final) throw new Error('redirected away');
      r = await get(final.toString());
    }
    void r.body?.cancel();
    ok =
      r.ok &&
      Boolean(final) &&
      framingAllowed(r.headers.get('x-frame-options'), r.headers.get('content-security-policy'));
  } catch {
    ok = false;
  }
  frameCache.set(u.origin, { ok, at: Date.now() });
  return ok;
}

export async function GET(request: NextRequest) {
  const room = request.nextUrl.searchParams.get('room');
  if (!isRoomName(room)) return NextResponse.json({ ok: false }, { status: 400 });
  if (!callKey())
    return NextResponse.json({
      ok: true,
      business: null,
      logo: null,
      website: null,
      frameable: false,
      startsAt: null,
      minutes: null,
    });
  let b: Brief | null = null;
  try {
    const r = await fetch(`${siteUrl()}/api/call-brief?room=${encodeURIComponent(room)}`, {
      headers: { 'x-call-key': callKey() },
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
    b = ((await r.json().catch(() => null)) as { brief?: Brief } | null)?.brief ?? null;
  } catch {
    b = null;
  }
  const bk = b?.booking ?? null;
  const site = safeSite(b?.website);
  const logo =
    typeof bk?.logo_url === 'string' &&
    /^https:\/\/[a-z0-9.-]+\.supabase\.co\/storage\/v1\/object\/public\/call-logos\//.test(
      bk.logo_url,
    )
      ? bk.logo_url
      : null;
  // A start time only for a real appointment Josh has confirmed (not "call me within the hour").
  const startsAt =
    bk &&
    bk.status === 'confirmed' &&
    bk.asap !== true &&
    typeof bk.starts_at === 'string' &&
    Number.isFinite(Date.parse(bk.starts_at))
      ? bk.starts_at
      : null;
  const known = (await isHost()) || Boolean(await ticketFor(room));
  if (!known)
    return NextResponse.json(
      {
        ok: true,
        business: null,
        logo: null,
        website: null,
        frameable: false,
        startsAt,
        minutes: typeof bk?.minutes === 'number' ? bk.minutes : null,
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  return NextResponse.json(
    {
      ok: true,
      business: typeof b?.business === 'string' ? b.business.slice(0, 80) : null,
      logo,
      website: site ? site.origin : null,
      frameable: site ? await frameable(site) : false,
      startsAt,
      minutes: typeof bk?.minutes === 'number' ? bk.minutes : null,
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
