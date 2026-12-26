'use client';

// Joining Josh's call as a set of buttons: his phone (Remote.tsx) and the touch panel on his desk (Desk.tsx). Invisible
// to everyone (no camera, no mic). Sends the same small commands as every other set of buttons to his call page.

import React from 'react';
import { Room, RoomEvent, Track } from 'livekit-client';
import {
  START,
  addPen,
  readInk,
  readPoints,
  type Cmd,
  type Draw,
  type PenMsg,
  type Stage,
  type Stroke,
} from './stage-core';
import { isHostId, type Tap } from './useStage';

export const SAID = {
  on: 'Connected',
  joining: 'Connecting…',
  'no-josh': 'Open the call on your computer',
  off: 'Lost it, trying again…',
};

/** `eyes`: also watch what the client sees (the desk panel). The phone only needs the buttons. */
export function useRemote(roomName: string, eyes = false) {
  const room = React.useMemo(() => new Room({ adaptiveStream: eyes }), [eyes]);
  const [stage, setStage] = React.useState<Stage>(START);
  const [taps, setTaps] = React.useState<Tap[]>([]);
  const [strokes, setStrokes] = React.useState<Stroke[]>([]);
  const wipe = React.useRef(START.wipe);
  const [link, setLink] = React.useState<'joining' | 'on' | 'no-josh' | 'off'>('joining');
  const key = React.useRef('');

  const send = React.useCallback(
    (c: Cmd | Draw) => {
      const josh = [...room.remoteParticipants.values()]
        .filter((p) => isHostId(p.identity))
        .map((p) => p.identity);
      if (!josh.length || !key.current) return;
      const data = new TextEncoder().encode(
        JSON.stringify({ ...c, k: key.current, me: room.localParticipant.identity }),
      );
      void room.localParticipant
        .publishData(data, { reliable: true, topic: 'wd-cmd', destinationIdentities: josh })
        .catch(() => setLink('off'));
    },
    [room],
  );
  /** A bit of a line, drawn here: shows straight away, and Josh's call page passes it on to the client. */
  const pen = React.useCallback(
    (m: PenMsg) => {
      setStrokes((s) => addPen(s, m));
      send({ do: 'draw', ...m });
    },
    [send],
  );
  const press = (c: Cmd) => {
    navigator.vibrate?.(12);
    send(c);
  };

  React.useEffect(() => {
    let off = false;
    const check = () => {
      if (off) return;
      const here = [...room.remoteParticipants.values()].some((p) => isHostId(p.identity));
      setLink(room.state !== 'connected' ? 'joining' : here ? 'on' : 'no-josh');
      if (here) send({ do: 'hello' });
    };
    // The desk panel watches the page and Josh's picture. Never the sound: his computer already plays that.
    const see = () => {
      if (!eyes) return;
      for (const p of room.remoteParticipants.values())
        for (const t of p.trackPublications.values())
          if (t.kind === Track.Kind.Video && !t.isSubscribed) t.setSubscribed(true);
    };
    const join = async () => {
      try {
        const r = await fetch('/api/connection-details', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ room: roomName, remote: true }),
        });
        const d = await r.json();
        if (!r.ok) throw new Error(d?.reason);
        key.current = d.deckKey ?? '';
        if (off) return;
        await room.connect(d.serverUrl, d.participantToken, { autoSubscribe: false });
        see();
        check();
      } catch {
        if (!off) setLink('off');
      }
    };
    const onData = (
      payload: Uint8Array,
      from?: { identity: string },
      _k?: unknown,
      topic?: string,
    ) => {
      let d: any;
      try {
        d = JSON.parse(new TextDecoder().decode(payload));
      } catch {
        return;
      }
      if (topic === 'wd-tap' && eyes) {
        const [p] = readPoints([[d?.x, d?.y]]);
        if (!p) return;
        const id = Math.random();
        const mine = isHostId(from?.identity) && !d.who;
        setTaps((t) => [...t.slice(-7), { id, x: p[0], y: p[1], mine, who: d.who || 'Guest' }]);
        setTimeout(() => setTaps((t) => t.filter((k) => k.id !== id)), 2600);
      }
      if (!isHostId(from?.identity)) return;
      if (topic === 'wd-stage') {
        const next = { ...START, ...d } as Stage;
        if (next.wipe !== wipe.current) setStrokes([]);
        wipe.current = next.wipe;
        setStage(next);
      }
      if (topic === 'wd-pen' && eyes && typeof d.id === 'string')
        setStrokes((s) => addPen(s, { id: d.id, pts: readPoints(d.pts), ink: readInk(d.ink) }));
    };
    const gone = () => {
      if (off) return;
      setLink('off');
      setTimeout(() => !off && void join(), 2500);
    };
    room.on(RoomEvent.DataReceived, onData);
    room.on(RoomEvent.ParticipantConnected, check);
    room.on(RoomEvent.ParticipantDisconnected, check);
    room.on(RoomEvent.Reconnected, check);
    room.on(RoomEvent.Disconnected, gone);
    room.on(RoomEvent.TrackPublished, see);
    void join();
    const t = setInterval(check, 5000);
    // Phones drop the connection when the screen locks: pick it back up the moment Josh looks at it again.
    let lock: { release: () => Promise<void> } | null = null;
    const awake = async () => {
      if (document.visibilityState !== 'visible') return;
      lock = await (navigator as any).wakeLock?.request('screen').catch(() => null);
      if (room.state === 'disconnected') void join();
    };
    void awake();
    document.addEventListener('visibilitychange', awake);
    return () => {
      off = true;
      clearInterval(t);
      document.removeEventListener('visibilitychange', awake);
      void lock?.release().catch(() => {});
      room.removeAllListeners();
      void room.disconnect();
    };
  }, [room, roomName, send, eyes]);

  return { room, stage, taps, strokes, link, send, press, pen };
}
