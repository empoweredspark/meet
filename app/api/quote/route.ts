import { NextRequest, NextResponse } from 'next/server';
import { callKey, isHost, isRoomName, siteUrl } from '@/lib/server-env';

// The live quote (3 Dec 2026, WD Live step 5b; neiszner.app docs/call-now.md "Live quote"). Josh only (host cookie).
// The copilot's Accept / ✕ / Undo buttons. The work happens on www.wireddiff.ca (/api/call-quote); this passes it on
// with the shared CALL_KEY.
//   POST { room, action: 'accept' | 'dismiss', id }  or  { room, action: 'undo' }  -> { ok, quote }

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  if (!(await isHost())) return NextResponse.json({ ok: false }, { status: 401 });
  if (!callKey()) return NextResponse.json({ ok: false, reason: 'off' }, { status: 503 });
  const body = (await request.json().catch(() => null)) as { room?: unknown; action?: unknown; id?: unknown } | null;
  if (!body || !isRoomName(body.room) || !['accept', 'dismiss', 'undo'].includes(String(body.action))) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  try {
    const r = await fetch(`${siteUrl()}/api/call-quote`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-call-key': callKey() },
      body: JSON.stringify({ room: body.room, action: body.action, id: typeof body.id === 'string' ? body.id.slice(0, 20) : undefined }),
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    });
    return NextResponse.json(await r.json().catch(() => ({ ok: r.ok })), { status: r.status });
  } catch {
    return NextResponse.json({ ok: false }, { status: 502 });
  }
}
