import { NextRequest, NextResponse } from 'next/server';
import { callKey, isHost, isRoomName, siteUrl } from '@/lib/server-env';

// Josh asks for a live preview (mock-up homepage) for the person on the call. Host only.
// The page itself is served by /preview/<id>.
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  if (!(await isHost())) return NextResponse.json({ ok: false }, { status: 401 });
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  if (!isRoomName(body.room)) return NextResponse.json({ ok: false }, { status: 400 });
  try {
    const r = await fetch(`${siteUrl()}/api/call-preview`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-call-key': callKey() },
      body: JSON.stringify({ room: body.room, idea: typeof body.idea === 'string' ? body.idea.slice(0, 400) : '' }),
      cache: 'no-store',
      signal: AbortSignal.timeout(12000),
    });
    const data = await r.json().catch(() => ({ ok: false }));
    return NextResponse.json(data, { status: r.status });
  } catch {
    return NextResponse.json({ ok: false }, { status: 502 });
  }
}
