'use client';

// The door. Josh sees who typed the password and is waiting, hears a knock, and lets them in (or not).

import React from 'react';
import { useRemoteParticipants } from '@livekit/components-react';
import { RoomEvent } from 'livekit-client';
import toast from 'react-hot-toast';
import { isWaiting } from './useStage';

export async function answer(room: string, identity: string, action: 'in' | 'out') {
  const r = await fetch('/api/admit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ room, identity, action }),
  }).catch(() => null);
  if (!r?.ok) toast.error("That didn't go through. Tap it again.");
  return Boolean(r?.ok);
}

function knock() {
  try {
    const a = new AudioContext();
    for (const [i, f] of [660, 880].entries()) {
      const o = a.createOscillator();
      const g = a.createGain();
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, a.currentTime + i * 0.16);
      g.gain.exponentialRampToValueAtTime(0.18, a.currentTime + i * 0.16 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + i * 0.16 + 0.3);
      o.connect(g).connect(a.destination);
      o.start(a.currentTime + i * 0.16);
      o.stop(a.currentTime + i * 0.16 + 0.32);
    }
    setTimeout(() => void a.close(), 900);
  } catch {
    /* no sound: the card still shows */
  }
}

export function Door({ roomName, sound = true }: { roomName: string; sound?: boolean }) {
  const people = useRemoteParticipants({
    updateOnlyOn: [
      RoomEvent.ParticipantConnected,
      RoomEvent.ParticipantDisconnected,
      RoomEvent.ParticipantPermissionsChanged,
      RoomEvent.ParticipantNameChanged,
    ],
  });
  const waiting = people.filter(isWaiting);
  const [busy, setBusy] = React.useState<string | null>(null);
  const heard = React.useRef(new Set<string>());
  const ids = waiting.map((p) => p.identity).join('|');
  React.useEffect(() => {
    const fresh = ids.split('|').filter((id) => id && !heard.current.has(id));
    fresh.forEach((id) => heard.current.add(id));
    if (fresh.length && sound) knock();
  }, [ids, sound]);
  if (!waiting.length) return null;
  const go = async (id: string, a: 'in' | 'out') => {
    setBusy(id);
    await answer(roomName, id, a);
    setBusy(null);
  };
  return (
    <div className="wd-door" role="status">
      {waiting.map((p) => (
        <div key={p.identity} className="wd-door-who">
          <span>
            <b>{p.name || 'Someone'}</b> is in the waiting room
          </span>
          <button
            className="wd-btn wd-btn-pink"
            disabled={busy === p.identity}
            onClick={() => go(p.identity, 'in')}
          >
            LET IN
          </button>
          <button
            className="wd-btn wd-btn-ghost"
            disabled={busy === p.identity}
            onClick={() => go(p.identity, 'out')}
          >
            NO
          </button>
        </div>
      ))}
    </div>
  );
}

/** Link and password together, ready to paste into a text or email. */
export const inviteText = (link: string, password: string) =>
  `Here's the link for our call: ${link}\nPassword: ${password}`;

export function useInvite(room: string, on: boolean) {
  const [inv, setInv] = React.useState<{ link: string; password: string } | null>(null);
  React.useEffect(() => {
    if (!on) return;
    fetch(`/api/invite?room=${encodeURIComponent(room)}`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => d?.ok && setInv({ link: d.link, password: d.password }))
      .catch(() => {});
  }, [room, on]);
  return inv;
}

export async function copyInvite(inv: { link: string; password: string } | null) {
  if (!inv) return void toast.error("Couldn't get the password. Reload the page and try again.");
  try {
    await navigator.clipboard.writeText(inviteText(inv.link, inv.password));
    toast.success('Link and password copied');
  } catch {
    toast.error('Could not copy. The link and password are on the screen.');
  }
}
