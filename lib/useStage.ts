'use client';

// Keeps everyone's stage the same (lib/stage-core.ts). Josh's call page is in charge: it holds the stage, takes
// commands, and sends the result to the people he let in. Clients only listen, and send back their taps.
//
//   wd-stage  Josh -> clients, remote    the whole stage, every time it changes
//   wd-hello  client -> Josh             "just got in, send me the stage"
//   wd-cmd    remote, Stream Deck -> Josh  one command, with the deck key (so a guest can't fake one)
//   wd-tap    anyone -> everyone         a tap on the page: a circle for both
//   wd-pen    Josh -> clients            pen strokes as he draws

import React from 'react';
import {
  ConnectionState,
  RoomEvent,
  type Participant,
  type RemoteParticipant,
  type Room,
} from 'livekit-client';
import { HOST_IDENTITY } from './brand';
import {
  addPen,
  apply,
  readCmd,
  readDraw,
  readInk,
  readPoints,
  START,
  type Cmd,
  type PenMsg,
  type Stage,
  type Stroke,
} from './stage-core';

const enc = new TextEncoder();
const dec = new TextDecoder();
const read = (b: Uint8Array): any => {
  try {
    return JSON.parse(dec.decode(b));
  } catch {
    return null;
  }
};

export const isHostId = (id?: string) => Boolean(id?.startsWith(HOST_IDENTITY));
/** Typed the password, not let in yet. */
export const isWaiting = (p: Participant) =>
  !p.isAgent && !isHostId(p.identity) && p.permissions?.canPublish === false;

export type Tap = { id: number; x: number; y: number; mine: boolean; who: string };

export function useStage(room: Room, host: boolean, deckKey?: string) {
  const [stage, setStage] = React.useState<Stage>(START);
  const [taps, setTaps] = React.useState<Tap[]>([]);
  const [strokes, setStrokes] = React.useState<Stroke[]>([]);
  const now = React.useRef(stage);
  /** Set by the deck: things a command does besides changing the stage (open the page, scroll, the mic). */
  const effect = React.useRef<((c: Cmd, before: Stage, after: Stage) => void) | null>(null);
  const remotes = React.useRef(new Map<string, number>());

  const send = React.useCallback(
    (topic: string, data: object, to?: string[]) => {
      if (room.state !== ConnectionState.Connected) return;
      void room.localParticipant
        .publishData(enc.encode(JSON.stringify(data)), {
          reliable: true,
          topic,
          destinationIdentities: to,
        })
        .catch((e) => console.warn('[wd] send', topic, e));
    },
    [room],
  );

  const inside = React.useCallback(
    () =>
      [...room.remoteParticipants.values()]
        .filter((p) => !isWaiting(p) && !p.isAgent)
        .map((p) => p.identity),
    [room],
  );

  const share = React.useCallback(
    (to?: string[]) => {
      const t = Date.now();
      for (const [id, at] of remotes.current) if (t - at > 15_000) remotes.current.delete(id);
      const list = to ?? [...inside(), ...remotes.current.keys()];
      if (list.length) send('wd-stage', now.current, list);
    },
    [inside, send],
  );

  const put = React.useCallback(
    (next: Stage) => {
      if (next === now.current) return;
      if (next.wipe !== now.current.wipe) setStrokes([]);
      now.current = next;
      setStage(next);
      share();
    },
    [share],
  );

  /** Josh's page: do a command, whoever pressed it. */
  const run = React.useCallback(
    (c: Cmd) => {
      const before = now.current;
      const after = apply(before, c);
      put(after);
      effect.current?.(c, before, after);
    },
    [put],
  );
  const patch = React.useCallback((p: Partial<Stage>) => put({ ...now.current, ...p }), [put]);

  const showTap = React.useCallback((x: number, y: number, mine: boolean, who: string) => {
    const id = Math.random();
    setTaps((t) => [...t.slice(-7), { id, x, y, mine, who }]);
    setTimeout(() => setTaps((t) => t.filter((k) => k.id !== id)), 2600);
  }, []);
  const tap = React.useCallback(
    (x: number, y: number) => {
      showTap(x, y, true, '');
      send('wd-tap', { x, y }, inside());
    },
    [inside, send, showTap],
  );
  const pen = React.useCallback(
    (m: PenMsg, except?: string) => {
      setStrokes((s) => addPen(s, m));
      // The desk panel shows the lines too, except the ones it drew itself.
      const to = [...inside(), ...[...remotes.current.keys()].filter((id) => id !== except)];
      if (to.length) send('wd-pen', { ...m, wipe: now.current.wipe }, to);
    },
    [inside, send],
  );

  React.useEffect(() => {
    const onData = (
      payload: Uint8Array,
      from?: RemoteParticipant,
      _k?: unknown,
      topic?: string,
    ) => {
      if (!topic?.startsWith('wd-') || payload.length > 60_000) return;
      const d = read(payload);
      if (!d) return;
      if (topic === 'wd-tap') {
        const [p] = readPoints([[d.x, d.y]]);
        if (p && from) {
          const who = isHostId(from.identity) ? 'Josh' : from.name || 'Guest';
          showTap(p[0], p[1], false, who);
          // Clients can't see the desk panel, so their taps get there through here.
          if (host && !isWaiting(from) && remotes.current.size)
            send('wd-tap', { x: p[0], y: p[1], who }, [...remotes.current.keys()]);
        }
      } else if (host) {
        if (topic === 'wd-hello' && from && !isWaiting(from)) share([from.identity]);
        if (topic === 'wd-cmd' && deckKey && d.k === deckKey) {
          if (typeof d.me === 'string') {
            const fresh = !remotes.current.has(d.me);
            remotes.current.set(d.me, Date.now());
            if (fresh || d.do === 'hello') share([d.me]);
          }
          const line = readDraw(d);
          if (line) return pen(line, typeof d.me === 'string' ? d.me : undefined);
          const c = readCmd(d);
          if (c && c.do !== 'hello') run(c);
        }
      } else if (isHostId(from?.identity)) {
        if (topic === 'wd-stage') {
          const next = { ...START, ...d, ink: readInk(d.ink) } as Stage;
          if (next.wipe !== now.current.wipe) setStrokes([]);
          now.current = next;
          setStage(next);
        }
        if (topic === 'wd-pen' && typeof d.id === 'string')
          setStrokes((s) => addPen(s, { id: d.id, pts: readPoints(d.pts), ink: readInk(d.ink) }));
      }
    };
    const hello = () => {
      if (!host && room.localParticipant.permissions?.canPublish)
        send(
          'wd-hello',
          {},
          [...room.remoteParticipants.values()]
            .filter((p) => isHostId(p.identity))
            .map((p) => p.identity),
        );
    };
    // Someone was just let in, or came back: make sure they have the stage.
    const onPerm = (_: unknown, p: Participant) => {
      if (host && !p.isLocal && !isWaiting(p)) share([p.identity]);
      if (p.isLocal) hello();
    };
    const onJoin = (p: RemoteParticipant) => {
      if (host && !isWaiting(p) && !p.isAgent) share([p.identity]);
      if (!host && isHostId(p.identity)) hello();
    };
    room.on(RoomEvent.DataReceived, onData);
    room.on(RoomEvent.ParticipantPermissionsChanged, onPerm);
    room.on(RoomEvent.ParticipantConnected, onJoin);
    room.on(RoomEvent.Connected, hello);
    room.on(RoomEvent.Reconnected, hello);
    hello();
    return () => {
      room.off(RoomEvent.DataReceived, onData);
      room.off(RoomEvent.ParticipantPermissionsChanged, onPerm);
      room.off(RoomEvent.ParticipantConnected, onJoin);
      room.off(RoomEvent.Connected, hello);
      room.off(RoomEvent.Reconnected, hello);
    };
  }, [room, host, deckKey, run, send, share, showTap, pen]);

  return { stage, taps, strokes, run, patch, tap, pen, effect };
}
export type StageApi = ReturnType<typeof useStage>;
