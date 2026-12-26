import { NextResponse } from 'next/server';
import { callKey, isHost, isRoomName, siteUrl } from '@/lib/server-env';
import { callPassword } from '@/lib/password-core';

// Josh's next booked calls with their link and password, for the home page.  GET -> { ok, calls }.  Host only.
export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await isHost())) return NextResponse.json({ ok: false }, { status: 401 });
  if (!callKey()) return NextResponse.json({ ok: false, reason: 'off' }, { status: 503 });
  try {
    const r = await fetch(`${siteUrl()}/api/call-schedule?days=30`, {
      headers: { 'x-call-key': callKey() },
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
    const d = (await r.json()) as { calls?: Record<string, unknown>[] };
    const calls = (d.calls ?? [])
      .filter((c) => isRoomName(c.room))
      .slice(0, 6)
      .map((c) => ({
        room: c.room as string,
        who: String(c.business || c.name || 'Call'),
        startsAt: (c.starts_at ?? c.startsAt ?? null) as string | null,
        password: callPassword(callKey(), c.room as string),
      }));
    return NextResponse.json({ ok: true, calls }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ ok: false }, { status: 502 });
  }
}
