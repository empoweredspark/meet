import { NextRequest, NextResponse } from 'next/server';
import { callKey, isHost, isRoomName, siteUrl, ticketFor } from '@/lib/server-env';

// One line of what someone said on a call (from their browser's speech recognition) -> wireddiff.ca, for Josh's live
// prompts. The host cookie decides whether the line is Josh's or the guest's.
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  if (!callKey()) return NextResponse.json({ ok: false }, { status: 503 });
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const text = typeof body.text === 'string' ? body.text.trim().slice(0, 600) : '';
  if (!isRoomName(body.room) || !text) return NextResponse.json({ ok: false }, { status: 400 });
  const who = (await isHost()) ? 'host' : 'guest';
  // Only people Josh let into this call can add to its transcript.
  if (who === 'guest' && !(await ticketFor(body.room))?.in)
    return NextResponse.json({ ok: false }, { status: 401 });
  try {
    const r = await fetch(`${siteUrl()}/api/call-live`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-call-key': callKey() },
      body: JSON.stringify({
        room: body.room,
        who,
        name: typeof body.name === 'string' ? body.name.slice(0, 60) : '',
        text,
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
    return NextResponse.json({ ok: r.ok }, { status: r.ok ? 200 : 502 });
  } catch {
    return NextResponse.json({ ok: false }, { status: 502 });
  }
}
