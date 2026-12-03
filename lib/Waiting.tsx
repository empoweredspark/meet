'use client';

// The branded waiting room (WD Live step 7a, docs/changes/waiting-room.md). What the client sees before Josh is in:
//   - before joining (on the join screen): when the call starts and a countdown;
//   - after joining, while Josh isn't in the call yet: "Josh will be right with you", the countdown, their own website
//     (live, if their site allows being shown in a frame; otherwise a card with their logo and address) and a
//     reminder that their camera and mic are working.
// Josh is recognised by his LiveKit identity ("wd-host__…"), which only the server hands out to the host cookie.
// Once Josh is in, his own picture (the WD Live poster, "be right there", or his camera) takes over.

import React from 'react';
import { useLocalParticipant, useRemoteParticipants } from '@livekit/components-react';
import { HOST_IDENTITY, HOST_NAME } from './brand';

export type WaitingInfo = {
  business: string | null;
  logo: string | null;
  website: string | null;
  frameable: boolean;
  startsAt: string | null;
  minutes: number | null;
};

export function useWaitingInfo(room: string): WaitingInfo | null {
  const [info, setInfo] = React.useState<WaitingInfo | null>(null);
  React.useEffect(() => {
    let off = false;
    const load = () =>
      fetch(`/api/waiting?room=${encodeURIComponent(room)}`, { cache: 'no-store' })
        .then((r) => r.json())
        .then((d) => !off && d?.ok && setInfo(d as WaitingInfo))
        .catch(() => {});
    void load();
    // Josh can move the time; check again every 2 minutes.
    const t = setInterval(load, 120_000);
    return () => {
      off = true;
      clearInterval(t);
    };
  }, [room]);
  return info;
}

function useNow(ms = 1000) {
  const [now, setNow] = React.useState(() => Date.now());
  React.useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

const clock = (s: number) => {
  const a = Math.max(0, Math.round(s));
  const h = Math.floor(a / 3600);
  const m = Math.floor((a % 3600) / 60);
  const r = a % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}` : `${m}:${String(r).padStart(2, '0')}`;
};

/** "Thursday at 2:30 pm", in the visitor's own time zone. */
const whenLabel = (iso: string) => {
  const d = new Date(iso);
  const today = new Date();
  const day =
    d.toDateString() === today.toDateString()
      ? 'Today'
      : d.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
  return `${day} at ${d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }).toLowerCase()}`;
};

/** When the call starts and how long until then. Nothing when the call has no fixed time. */
export function StartsIn({ info, big = false }: { info: WaitingInfo | null; big?: boolean }) {
  const now = useNow();
  if (!info?.startsAt) return null;
  const at = Date.parse(info.startsAt);
  const left = (at - now) / 1000;
  return (
    <div className={`wd-wait-when${big ? ' big' : ''}`}>
      <span className="wd-prompt">
        <b>$</b> {whenLabel(info.startsAt)}
        {info.minutes ? ` · ${info.minutes} min` : ''}
      </span>
      {left > 0 ? (
        <strong>
          <small>STARTS IN</small> {clock(left)}
        </strong>
      ) : (
        <strong className="now">
          <small>IT&apos;S TIME</small> {HOST_NAME.toUpperCase()} IS ON THE WAY
        </strong>
      )}
    </div>
  );
}

/** Their own website: live in a frame if it allows that, otherwise a card. */
function SitePreview({ info }: { info: WaitingInfo }) {
  if (!info.website) return null;
  const host = new URL(info.website).hostname.replace(/^www\./, '');
  return (
    <div className="wd-wait-site">
      <p className="wd-prompt">
        <b>$</b> we&apos;ll look at <span>→</span> {host}
      </p>
      {info.frameable ? (
        <>
          {/* credentialless: the call page is cross-origin isolated (COEP), so a frame of another site needs it. */}
          <iframe
            src={info.website}
            title={`${host}, your website`}
            sandbox="allow-scripts allow-same-origin"
            referrerPolicy="no-referrer"
            loading="lazy"
            {...{ credentialless: '' }}
          />
          <a className="wd-wait-site-open" href={info.website} target="_blank" rel="noreferrer noopener">
            Open {host} ↗
          </a>
        </>
      ) : (
        <a className="wd-wait-site-card" href={info.website} target="_blank" rel="noreferrer noopener">
          {info.logo ? <img src={info.logo} alt="" /> : null}
          <span>{host}</span>
          <em>Open ↗</em>
        </a>
      )}
    </div>
  );
}

/**
 * Over the call, for the client only, until Josh is in: the camera and mic check, the countdown and their site.
 * "See my camera" hides it (their own tile is underneath); it comes back for the next call.
 */
export function WaitingOverlay({ room }: { room: string }) {
  const remotes = useRemoteParticipants();
  const { microphoneTrack, isMicrophoneEnabled, isCameraEnabled } = useLocalParticipant();
  const info = useWaitingInfo(room);
  const [hidden, setHidden] = React.useState(false);
  const joshIn = remotes.some((p) => p.identity.startsWith(HOST_IDENTITY));
  if (joshIn || hidden) return null;
  return (
    <div className="wd-wait" role="status" aria-live="polite">
      <div className="wd-wait-inner">
        {info?.logo ? <img className="wd-wait-logo" src={info.logo} alt="" /> : null}
        <h2 className="wd-h1">
          {HOST_NAME.toUpperCase()} WILL BE <span className="wd-sticker">RIGHT</span> WITH YOU
        </h2>
        <p className="wd-sub">
          You&apos;re in the right place{info?.business ? `, ${info.business}` : ''}. Stay on this page: the call starts
          here as soon as {HOST_NAME} joins.
        </p>
        <StartsIn info={info} big />
        <ul className="wd-wait-checks">
          <li className={isCameraEnabled ? 'ok' : ''}>{isCameraEnabled ? 'Camera on' : 'Camera off'}</li>
          <li className={isMicrophoneEnabled && microphoneTrack ? 'ok' : ''}>
            {isMicrophoneEnabled && microphoneTrack ? 'Mic on' : 'Mic off'}
          </li>
        </ul>
        {info ? <SitePreview info={info} /> : null}
        <button type="button" className="wd-btn wd-btn-ghost wd-wait-hide" onClick={() => setHidden(true)}>
          SEE MY CAMERA
        </button>
      </div>
    </div>
  );
}
