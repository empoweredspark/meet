import { AccessToken, VideoGrant } from 'livekit-server-sdk';
import { NextRequest, NextResponse } from 'next/server';
import { getLiveKitURL } from '@/lib/getLiveKitURL';
import type { ConnectionDetails } from '@/lib/types';
import { callKey, ipOf, isHost, isRoomName, ticketCookie, ticketFor } from '@/lib/server-env';
import { deckKey, makeLimiter, passwordOk } from '@/lib/password-core';
import { participantIdentity, REMOTE_IDENTITY } from '@/lib/waiting-core';
import { randomBytes } from 'node:crypto';

// The door to a call.   POST { room, name, password?, region?, remote? } -> ConnectionDetails
//   Josh (host cookie)    straight in.
//   Josh's phone remote   { remote: true }: invisible, no camera or mic, can only send button presses.
//   Anyone else           needs this call's password, and then WAITS: their ticket can't see, hear, speak or send
//                         anything until Josh taps "Let in" (/api/admit). Someone he already let in who reloads the
//                         page or drops off gets back in without waiting again.
export const dynamic = 'force-dynamic';

const tries = makeLimiter(10, 10 * 60_000);
const no = (reason: string, status: number) => NextResponse.json({ ok: false, reason }, { status });

export async function POST(request: NextRequest) {
  const { LIVEKIT_API_KEY: key, LIVEKIT_API_SECRET: secret, LIVEKIT_URL } = process.env;
  if (!LIVEKIT_URL || !key || !secret) return no('off', 503);
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const room = body?.room;
  if (!isRoomName(room)) return no('room', 400);
  const name = typeof body?.name === 'string' ? body.name.trim().slice(0, 60) : '';
  const serverUrl =
    typeof body?.region === 'string'
      ? (getLiveKitURL(LIVEKIT_URL, body.region) ?? LIVEKIT_URL)
      : LIVEKIT_URL;

  const tail = randomBytes(4).toString('hex');
  const host = await isHost();
  let identity: string;
  let grant: VideoGrant;
  let waiting = false;
  let extra = {};
  let ticket: ReturnType<typeof ticketCookie> | null = null;

  if (body?.remote === true) {
    if (!host) return no('host', 401);
    identity = `${REMOTE_IDENTITY}${tail}`;
    grant = { hidden: true, canPublish: false, canPublishData: true, canSubscribe: true };
    extra = { deckKey: deckKey(callKey(), room) };
  } else if (host) {
    identity = participantIdentity(name, tail, true);
    grant = {
      canPublish: true,
      canPublishData: true,
      canSubscribe: true,
      canUpdateOwnMetadata: true,
    };
    extra = { deckKey: deckKey(callKey(), room) };
  } else {
    if (!name) return no('name', 400);
    const had = await ticketFor(room);
    if (!had) {
      const id = `${ipOf(request)}|${room}`;
      if (tries.blocked(id)) return no('slow', 429);
      if (!passwordOk(callKey(), room, body?.password)) {
        tries.miss(id);
        return no('password', 401);
      }
      tries.clear(id);
    }
    identity = had?.identity ?? participantIdentity(name, tail, false);
    waiting = !had?.in;
    ticket = ticketCookie({ room, identity, in: !waiting });
    grant = {
      canPublish: !waiting,
      canPublishData: !waiting,
      canSubscribe: !waiting,
      canUpdateOwnMetadata: true,
    };
  }

  const at = new AccessToken(key, secret, { identity, name: host ? 'Josh' : name, ttl: '5m' });
  at.addGrant({ room, roomJoin: true, ...grant });
  const details: ConnectionDetails = {
    serverUrl,
    roomName: room,
    participantToken: await at.toJwt(),
    participantName: name,
    waiting,
    ...extra,
  };
  const res = NextResponse.json(details, { headers: { 'Cache-Control': 'no-store' } });
  if (ticket) res.cookies.set(ticket.name, ticket.value, ticket.options);
  return res;
}
