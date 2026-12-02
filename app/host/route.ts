import { NextRequest, NextResponse } from 'next/server';
import { HOST_COOKIE, hostPass } from '@/lib/server-env';

// Josh's one-time host login: call.wireddiff.ca/host?key=<HOST_PASS>. Sets a cookie for a year so the copilot
// panel shows on every call on this browser. /host?off signs this browser out.
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const res = NextResponse.redirect(new URL('/', url));
  if (url.searchParams.has('off')) {
    res.cookies.delete(HOST_COOKIE);
    return res;
  }
  const pass = hostPass();
  const key = url.searchParams.get('key') ?? '';
  if (pass.length >= 12 && key === pass) {
    res.cookies.set(HOST_COOKIE, pass, { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 365 });
  }
  return res;
}
