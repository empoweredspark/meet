import { NextRequest, NextResponse } from 'next/server';
import { isRoomName, roomService, ticketCookie, ticketFor } from '@/lib/server-env';

// Once Josh lets someone in, their browser swaps its "waiting" ticket for an "in" one, so a reload or a dropped
// connection doesn't send them back to the waiting room.  POST { room } -> { ok }
// LiveKit is asked whether they really were let in; the browser's word isn't enough.
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const b = await request.json().catch(() => null);
  if (!isRoomName(b?.room)) return NextResponse.json({ ok: false }, { status: 400 });
  const t = await ticketFor(b.room);
  const svc = roomService();
  if (!t || !svc) return NextResponse.json({ ok: false }, { status: 401 });
  try {
    const p = await svc.getParticipant(t.room, t.identity);
    if (!p.permission?.canPublish) return NextResponse.json({ ok: false }, { status: 403 });
  } catch {
    return NextResponse.json({ ok: false }, { status: 403 });
  }
  const res = NextResponse.json({ ok: true });
  const c = ticketCookie({ room: t.room, identity: t.identity, in: true });
  res.cookies.set(c.name, c.value, c.options);
  return res;
}
