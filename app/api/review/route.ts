import { NextRequest, NextResponse } from 'next/server';
import { callKey, isHost, isRoomName, siteUrl } from '@/lib/server-env';

// "How did I do?" (3 Dec 2026). Host only. wireddiff.ca (/api/call-review) reads the transcript + brief and has
// Claude write a scorecard.  POST { room } -> { ok, review } | { ok: false, reason }
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  if (!(await isHost())) return NextResponse.json({ ok: false }, { status: 401 });
  if (!callKey()) return NextResponse.json({ ok: false, reason: 'off' }, { status: 503 });
  const body = await request.json().catch(() => ({}));
  if (!isRoomName(body?.room)) return NextResponse.json({ ok: false }, { status: 400 });
  try {
    const r = await fetch(`${siteUrl()}/api/call-review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-call-key': callKey() },
      body: JSON.stringify({ room: body.room }),
      cache: 'no-store',
      signal: AbortSignal.timeout(55000),
    });
    const d = await r.json().catch(() => ({ ok: false, reason: 'ai_unavailable' }));
    return NextResponse.json(d, { status: 200, headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ ok: false, reason: 'ai_unavailable' }, { status: 200 });
  }
}
