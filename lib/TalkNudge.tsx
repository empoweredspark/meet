'use client';

// "Pause." and "Let them talk.", over the bottom of Josh's stage for a few seconds. Only on his page.

import React from 'react';
import { useRoomContext } from '@livekit/components-react';
import { freshTalk, tick } from './talk-core';
import { isWaiting } from './useStage';

export function TalkNudge() {
  const room = useRoomContext();
  const [say, setSay] = React.useState('');
  React.useEffect(() => {
    const t = freshTalk();
    let last = performance.now();
    let hide = 0;
    const id = window.setInterval(() => {
      const now = performance.now();
      const them = [...room.remoteParticipants.values()].filter((p) => !isWaiting(p));
      if (them.length) {
        const n = tick(
          t,
          now,
          Math.min(1000, now - last),
          room.localParticipant.isSpeaking,
          them.some((p) => p.isSpeaking),
        );
        if (n) {
          setSay(n);
          window.clearTimeout(hide);
          hide = window.setTimeout(() => setSay(''), 8000);
        }
      }
      last = now;
    }, 250);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(hide);
    };
  }, [room]);
  return say ? (
    <p className="wd-nudge" role="status">
      {say}
    </p>
  ) : null;
}
