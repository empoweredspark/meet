import { NextRequest, NextResponse } from 'next/server';
import { callKey, isHost, isRoomName } from '@/lib/server-env';
import { callPassword } from '@/lib/password-core';

// The link + password for one call, for Josh to send himself.  GET ?room=... -> { ok, link, password }.  Host only.
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  if (!(await isHost())) return NextResponse.json({ ok: false }, { status: 401 });
  const room = request.nextUrl.searchParams.get('room');
  if (!isRoomName(room)) return NextResponse.json({ ok: false }, { status: 400 });
  const password = callPassword(callKey(), room);
  if (!password) return NextResponse.json({ ok: false, reason: 'off' }, { status: 503 });
  return NextResponse.json(
    { ok: true, link: `https://call.wireddiff.ca/${room}`, password },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
