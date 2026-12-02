import { NextRequest, NextResponse } from 'next/server';
import { callKey, isHost, isRoomName, siteUrl } from '@/lib/server-env';

// After the call (3 Dec 2026). Host only (Josh's cookie). The recap lives on wireddiff.ca (/api/call-recap).
//   POST { room }   -> asks wireddiff.ca to write the recap now (it's written in the background)
//   GET  ?room=...  -> the recap: { ok, recap } (status pending | draft | saved | not_a_fit | dismissed | failed)
export const dynamic = 'force-dynamic';

const site = (path: string, init?: RequestInit) =>
  fetch(`${siteUrl()}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', 'x-call-key': callKey() },
    cache: 'no-store',
    signal: AbortSignal.timeout(20000),
  });

export async function POST(request: NextRequest) {
  if (!(await isHost())) return NextResponse.json({ ok: false }, { status: 401 });
  if (!callKey()) return NextResponse.json({ ok: false, reason: 'off' }, { status: 503 });
  const body = await request.json().catch(() => ({}));
  if (!isRoomName(body?.room)) return NextResponse.json({ ok: false }, { status: 400 });
  try {
    const r = await site('/api/call-recap', {
      method: 'POST',
      body: JSON.stringify({ room: body.room, force: body.force === true }),
    });
    return NextResponse.json(await r.json().catch(() => ({ ok: false })), { status: r.status });
  } catch {
    return NextResponse.json({ ok: false, reason: 'unavailable' }, { status: 503 });
  }
}

export async function GET(request: NextRequest) {
  if (!(await isHost())) return NextResponse.json({ ok: false }, { status: 401 });
  if (!callKey()) return NextResponse.json({ ok: false, reason: 'off' }, { status: 503 });
  const room = request.nextUrl.searchParams.get('room');
  if (!isRoomName(room)) return NextResponse.json({ ok: false }, { status: 400 });
  try {
    const r = await site(`/api/call-recap?room=${encodeURIComponent(room)}`);
    return NextResponse.json(await r.json().catch(() => ({ ok: false })), {
      status: r.status,
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch {
    return NextResponse.json({ ok: false, reason: 'unavailable' }, { status: 503 });
  }
}
