'use client';

// Live notes (2 Dec 2026). The browser's own speech recognition turns what THIS person says into text, and each
// finished sentence goes to /api/live. Josh's copilot uses it for live prompts. Nothing is recorded or stored as
// audio. Works in Chrome, Edge and Safari (incl. iPhone); quietly does nothing in browsers without it (Firefox).

import React from 'react';
import type { Room } from 'livekit-client';
import { PRACTICE_ATTR } from './personas';

type Rec = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((e: any) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: any) => void) | null;
  start: () => void;
  stop: () => void;
};

export function useLiveNotes(opts: { room: Room; roomName: string; name: string; enabled: boolean }) {
  const { room, roomName, name, enabled } = opts;
  React.useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;
    const Ctor = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!Ctor) return;
    let stopped = false;
    let rec: Rec | null = null;
    let restarts = 0;

    const send = (text: string) => {
      if (!room.localParticipant.isMicrophoneEnabled) return; // muted: don't send
      // A practice agent transcribes both sides itself (/api/agent-live): don't send doubles.
      // Only a real LiveKit agent counts: guests can set their own attributes (lib/useDeviceInfo.ts needs that).
      for (const p of room.remoteParticipants.values())
        if (p.isAgent && p.attributes?.[PRACTICE_ATTR] === '1') return;
      fetch('/api/live', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
        body: JSON.stringify({ room: roomName, name, text }),
      }).catch(() => {});
    };

    const begin = () => {
      if (stopped) return;
      try {
        rec = new Ctor() as Rec;
        rec.continuous = true;
        rec.interimResults = false;
        rec.lang = navigator.language?.startsWith('fr') ? 'fr-CA' : 'en-CA';
        rec.onresult = (e: any) => {
          for (let i = e.resultIndex; i < e.results.length; i++) {
            const r = e.results[i];
            if (r.isFinal) {
              const text = String(r[0]?.transcript ?? '').trim();
              if (text.length > 2) send(text);
            }
          }
        };
        rec.onerror = (e: any) => {
          // Mic permission refused: give up quietly.
          if (e?.error === 'not-allowed' || e?.error === 'service-not-allowed') stopped = true;
        };
        rec.onend = () => {
          // Browsers stop after a pause; keep it going for the whole call (with a sanity cap).
          if (!stopped && restarts++ < 2000) setTimeout(begin, 300);
        };
        rec.start();
      } catch {
        if (!stopped && restarts++ < 2000) setTimeout(begin, 1500);
      }
    };
    begin();
    return () => {
      stopped = true;
      try {
        rec?.stop();
      } catch {
        /* already stopped */
      }
    };
  }, [room, roomName, name, enabled]);
}

export const liveNotesSupported = () =>
  typeof window !== 'undefined' && Boolean((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
