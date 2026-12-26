import { NextRequest, NextResponse } from 'next/server';
import { isHost, isRoomName } from '@/lib/server-env';
import { safeSite } from '@/lib/waiting-core';

// The online browser that shows websites on a call (Hyperbeam). Host only.
//   GET                  -> { ok, cloud }       is it set up? (HYPERBEAM_API_KEY)
//   POST { room, url }   -> { ok, embed, admin, id }   start one (or the one already running for this call)
//   DELETE ?id=...       -> { ok }              stop it when the call ends
// Only Josh can control it: clients get the picture (control_disable_default) and he alone gets the admin token.
// It shuts itself off a minute after everyone leaves, and after 5 hours no matter what, so it can't run up minutes.
export const dynamic = 'force-dynamic';

const API = 'https://engine.hyperbeam.com/v0/vm';
const key = () => process.env.HYPERBEAM_API_KEY ?? '';
const auth = () => ({ Authorization: `Bearer ${key()}`, 'Content-Type': 'application/json' });
const no = (status: number, reason?: string) =>
  NextResponse.json({ ok: false, reason }, { status });

export async function GET() {
  if (!(await isHost())) return no(401);
  return NextResponse.json(
    { ok: true, cloud: key().length > 10 },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}

export async function POST(request: NextRequest) {
  if (!(await isHost())) return no(401);
  if (key().length <= 10) return no(503, 'off');
  const b = await request.json().catch(() => null);
  const url = safeSite(b?.url);
  if (!isRoomName(b?.room) || !url) return no(400);
  try {
    const r = await fetch(API, {
      method: 'POST',
      headers: auth(),
      cache: 'no-store',
      signal: AbortSignal.timeout(20000),
      body: JSON.stringify({
        start_url: url.toString(),
        kiosk: true,
        control_disable_default: true,
        quality: { mode: 'sharp' }, // small text on websites
        width: 1280,
        height: 720,
        region: 'NA',
        locale: { language: 'en-CA,en', country: 'CA' },
        timeout: { offline: 60, absolute: 5 * 3600 },
      }),
    });
    const d = await r.json().catch(() => null);
    if (!r.ok || !d?.embed_url || !d?.admin_token) {
      console.error('hyperbeam start failed', r.status, d?.code ?? d?.message ?? '');
      return no(502, 'start');
    }
    return NextResponse.json({
      ok: true,
      embed: d.embed_url,
      admin: d.admin_token,
      id: d.session_id,
    });
  } catch (e) {
    console.error('hyperbeam start failed', e instanceof Error ? e.message : e);
    return no(502, 'start');
  }
}

export async function DELETE(request: NextRequest) {
  if (!(await isHost())) return no(401);
  const id = request.nextUrl.searchParams.get('id') ?? '';
  if (!/^[\w-]{8,64}$/.test(id) || key().length <= 10) return no(400);
  await fetch(`${API}/${id}`, {
    method: 'DELETE',
    headers: auth(),
    signal: AbortSignal.timeout(8000),
  }).catch(() => {});
  return NextResponse.json({ ok: true });
}
