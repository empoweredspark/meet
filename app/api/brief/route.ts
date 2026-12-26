import { NextRequest, NextResponse } from 'next/server';
import { callKey, isHost, isRoomName, siteUrl, ticketFor } from '@/lib/server-env';

// Call briefs, the copilot's data (2 Dec 2026). The work happens on www.wireddiff.ca (/api/call-brief): it scans the
// website and has Claude write Josh's cheat sheet. This route just passes things along with the shared CALL_KEY.
//   POST { room, name, website?, business? }  - Josh, or someone with this call's password (their site)
//   GET  ?room=...                             - Josh only (host cookie)

export const dynamic = 'force-dynamic';

const clip = (v: unknown, n: number) => (typeof v === 'string' ? v.trim().slice(0, n) : '');

export async function POST(request: NextRequest) {
  if (!callKey()) return NextResponse.json({ ok: false, reason: 'off' }, { status: 503 });
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  if (!isRoomName(body.room)) return NextResponse.json({ ok: false }, { status: 400 });
  const host = await isHost();
  if (!host && !(await ticketFor(body.room)))
    return NextResponse.json({ ok: false }, { status: 401 });
  const payload = {
    room: body.room,
    // The host can scan a site for the call without being "the person" on it.
    name: host ? clip(body.name, 120) || '' : clip(body.name, 120),
    website: clip(body.website, 300),
    business: clip(body.business, 160),
  };
  if (!host && !payload.website && !payload.name)
    return NextResponse.json({ ok: true, skipped: true });
  try {
    const r = await fetch(`${siteUrl()}/api/call-brief`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-call-key': callKey() },
      body: JSON.stringify(payload),
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    });
    return NextResponse.json(await r.json().catch(() => ({ ok: r.ok })), {
      status: r.ok ? 200 : 502,
    });
  } catch {
    return NextResponse.json({ ok: false }, { status: 502 });
  }
}

export async function GET(request: NextRequest) {
  if (!(await isHost())) return NextResponse.json({ ok: false }, { status: 401 });
  const room = request.nextUrl.searchParams.get('room');
  if (!isRoomName(room)) return NextResponse.json({ ok: false }, { status: 400 });
  try {
    const r = await fetch(`${siteUrl()}/api/call-brief?room=${encodeURIComponent(room)}`, {
      headers: { 'x-call-key': callKey() },
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
    });
    const data = await r.json().catch(() => ({ ok: false }));
    return NextResponse.json(data, {
      status: r.ok ? 200 : 502,
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch {
    return NextResponse.json({ ok: false }, { status: 502 });
  }
}
