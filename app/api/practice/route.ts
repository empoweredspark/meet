import { AgentDispatchClient } from 'livekit-server-sdk';
import { NextRequest, NextResponse } from 'next/server';
import { randomString } from '@/lib/client-utils';
import { slugify } from '@/lib/brand';
import { AGENT_NAME, isDifficulty, isPersona, PERSONAS } from '@/lib/personas';
import { callKey, isHost, siteUrl } from '@/lib/server-env';

// Start a practice call (3 Dec 2026). Host only. Makes a room, sends the AI pretend-client into it
// (LiveKit agent "wd-practice-client", hosted on LiveKit Cloud from empoweredspark/wd-agent) and starts the brief
// for the website so the copilot's cheat sheet fills in.
//   POST { persona, difficulty, website?, business? } -> { ok, room }
export const dynamic = 'force-dynamic';

const clip = (v: unknown, n: number) => (typeof v === 'string' ? v.trim().slice(0, n) : '');

export async function POST(request: NextRequest) {
  if (!(await isHost())) return NextResponse.json({ ok: false, error: 'Host mode only.' }, { status: 401 });
  const { LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET } = process.env;
  if (!LIVEKIT_URL || !LIVEKIT_API_KEY || !LIVEKIT_API_SECRET) return NextResponse.json({ ok: false, error: 'LiveKit is not set up.' }, { status: 503 });
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  if (!isPersona(body.persona)) return NextResponse.json({ ok: false, error: 'Pick a persona.' }, { status: 400 });
  const persona = PERSONAS.find((p) => p.id === body.persona)!;
  const difficulty = isDifficulty(body.difficulty) ? body.difficulty : 'normal';
  const website = clip(body.website, 300);
  const business = clip(body.business, 160);

  const room = `josh-x-practice-${slugify(persona.id)}-${randomString(4)}`;
  const metadata = JSON.stringify({ persona: persona.id, business, website, difficulty });

  try {
    const host = LIVEKIT_URL.replace(/^wss:/, 'https:').replace(/^ws:/, 'http:');
    await new AgentDispatchClient(host, LIVEKIT_API_KEY, LIVEKIT_API_SECRET).createDispatch(room, AGENT_NAME, { metadata });
  } catch (e) {
    console.error('practice dispatch failed', e);
    return NextResponse.json({ ok: false, error: 'Could not start the practice client. Is the agent deployed?' }, { status: 502 });
  }

  // The cheat sheet: same as a real guest joining with their website. Fire and forget.
  if (callKey()) {
    fetch(`${siteUrl()}/api/call-brief`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-call-key': callKey() },
      body: JSON.stringify({ room, name: `${persona.name} (practice)`, website, business: business || persona.business }),
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
    }).catch(() => {});
  }
  return NextResponse.json({ ok: true, room });
}
