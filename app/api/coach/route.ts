import { NextRequest, NextResponse } from 'next/server';
import { callKey, isHost, isRoomName, siteUrl } from '@/lib/server-env';

// Josh types to the AI during a call (lib/CoachChat.tsx). Josh only. The work happens on www.wireddiff.ca
// (/api/call-coach); this passes it on with the shared CALL_KEY.
//   POST { room, text, before } -> { ok, reply, done, skipped, quote }
export const dynamic = 'force-dynamic';
export const maxDuration = 45;

export async function POST(request: NextRequest) {
  if (!(await isHost())) return NextResponse.json({ ok: false }, { status: 401 });
  if (!callKey()) return NextResponse.json({ ok: false, reason: 'off' }, { status: 503 });
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const text = typeof body?.text === 'string' ? body.text.trim().slice(0, 600) : '';
  if (!isRoomName(body?.room) || !text) return NextResponse.json({ ok: false }, { status: 400 });
  try {
    const r = await fetch(`${siteUrl()}/api/call-coach`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-call-key': callKey() },
      body: JSON.stringify({
        room: body.room,
        text,
        before: Array.isArray(body.before) ? body.before.slice(-8) : [],
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(35_000),
    });
    return NextResponse.json(await r.json().catch(() => ({ ok: false })), { status: r.status });
  } catch {
    return NextResponse.json({ ok: false }, { status: 502 });
  }
}
