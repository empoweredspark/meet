import { NextRequest, NextResponse } from 'next/server';
import { callKey, isHost, siteUrl } from '@/lib/server-env';

// After the call (3 Dec 2026): which CRM lead do these corrected details belong to? Host only. Saves nothing.
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  if (!(await isHost())) return NextResponse.json({ ok: false }, { status: 401 });
  if (!callKey()) return NextResponse.json({ ok: false, reason: 'off' }, { status: 503 });
  const body = await request.json().catch(() => ({}));
  try {
    const r = await fetch(`${siteUrl()}/api/call-recap/match`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-call-key': callKey() },
      body: JSON.stringify({ contact: body?.contact ?? {} }),
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    });
    return NextResponse.json(await r.json().catch(() => ({ ok: false })), { status: r.status });
  } catch {
    return NextResponse.json({ ok: false }, { status: 503 });
  }
}
