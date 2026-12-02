import { NextRequest, NextResponse } from 'next/server';
import { agentKey, callKey, isRoomName, siteUrl } from '@/lib/server-env';

// Call lines from the practice agent (empoweredspark/wd-agent, 3 Dec 2026). The agent transcribes both sides itself:
// what it says (who = guest) and what it hears Josh say (who = host). Forwarded to wireddiff.ca like /api/live.
// Auth: x-agent-key = AGENT_KEY (shared with the agent only). Browsers never call this.
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const key = agentKey();
  if (key.length < 24 || request.headers.get('x-agent-key') !== key) return NextResponse.json({ ok: false }, { status: 401 });
  if (!callKey()) return NextResponse.json({ ok: false }, { status: 503 });
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const text = typeof body.text === 'string' ? body.text.trim().slice(0, 600) : '';
  if (!isRoomName(body.room) || !text) return NextResponse.json({ ok: false }, { status: 400 });
  const who = body.who === 'host' ? 'host' : 'guest';
  try {
    const r = await fetch(`${siteUrl()}/api/call-live`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-call-key': callKey() },
      body: JSON.stringify({ room: body.room, who, name: typeof body.name === 'string' ? body.name.slice(0, 60) : '', text }),
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
    return NextResponse.json({ ok: r.ok }, { status: r.ok ? 200 : 502 });
  } catch {
    return NextResponse.json({ ok: false }, { status: 502 });
  }
}
