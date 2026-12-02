import { NextRequest, NextResponse } from 'next/server';
import { callKey, isHost, isRoomName, siteUrl } from '@/lib/server-env';

// After the call (3 Dec 2026). Josh tapped Save to CRM / Set up their portal / Not a fit / Dismiss on the end screen.
// Host only. wireddiff.ca (/api/call-recap/action) does it. Nothing here emails, texts or invites anyone.
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  if (!(await isHost())) return NextResponse.json({ ok: false }, { status: 401 });
  if (!callKey()) return NextResponse.json({ ok: false, reason: 'off' }, { status: 503 });
  const body = await request.json().catch(() => ({}));
  if (!isRoomName(body?.room) || !['save', 'portal', 'not_fit', 'dismiss'].includes(body?.action))
    return NextResponse.json({ ok: false }, { status: 400 });
  try {
    const r = await fetch(`${siteUrl()}/api/call-recap/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-call-key': callKey() },
      body: JSON.stringify({
        room: body.room,
        action: body.action,
        edits: body.edits ?? null,
        reason: body.reason,
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(20000),
    });
    return NextResponse.json(await r.json().catch(() => ({ ok: false })), { status: r.status });
  } catch {
    return NextResponse.json({ ok: false, reason: 'unavailable' }, { status: 503 });
  }
}
