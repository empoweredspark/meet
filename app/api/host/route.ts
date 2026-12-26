import { NextRequest, NextResponse } from 'next/server';
import { HOST_COOKIE, hostCookie, hostPass, ipOf, isHost } from '@/lib/server-env';
import { makeLimiter, sameText } from '@/lib/password-core';

// Is this browser Josh's?  GET -> { host }
// Sign in:   POST { password } -> { ok }. The password goes in the body, never in a web address.
// Sign out:  DELETE -> { ok }
export const dynamic = 'force-dynamic';

const tries = makeLimiter(8, 15 * 60_000);

export async function GET() {
  return NextResponse.json({ host: await isHost() }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: NextRequest) {
  const ip = ipOf(request);
  if (tries.blocked(ip)) return NextResponse.json({ ok: false, reason: 'slow' }, { status: 429 });
  const body = await request.json().catch(() => null);
  const typed = typeof body?.password === 'string' ? body.password.trim() : '';
  if (hostPass().length < 12 || !typed || !sameText(typed, hostPass())) {
    tries.miss(ip);
    return NextResponse.json({ ok: false, reason: 'wrong' }, { status: 401 });
  }
  tries.clear(ip);
  const res = NextResponse.json({ ok: true });
  const c = hostCookie();
  res.cookies.set(c.name, c.value, c.options);
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(HOST_COOKIE);
  return res;
}
