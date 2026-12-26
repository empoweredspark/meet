'use client';

// The stage itself: Josh, the website, be right back, or the quote, with Josh's picture sliding in and out of the
// corner, tap circles and pen marks on top. The same picture for the client and (as a preview) for Josh.

import React from 'react';
import {
  isTrackReference,
  useTracks,
  VideoTrack,
  type TrackReference,
} from '@livekit/components-react';
import { Track } from 'livekit-client';
import type { HyperbeamEmbed } from '@hyperbeam/web';
import { CloudSite } from './Cloud';
import { HOST_NAME } from './brand';
import {
  browserSize,
  faceBox,
  fit,
  inkHex,
  inkWidth,
  onPage,
  type Box,
  type Ink,
  type Stage as StageState,
} from './stage-core';
import { isHostId, type StageApi } from './useStage';
import { Wires } from './Wires';
import { JoshRing } from './Brand27';

const at = (b: Box): React.CSSProperties => ({
  left: 0,
  top: 0,
  width: b.w,
  height: b.h,
  transform: `translate3d(${b.x}px, ${b.y}px, 0)`,
});

function useSize(ref: React.RefObject<HTMLElement | null>) {
  const [size, setSize] = React.useState({ w: 0, h: 0 });
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const see = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    see();
    const o = new ResizeObserver(see);
    o.observe(el);
    return () => o.disconnect();
  }, [ref]);
  return size;
}

const money = (n: number) =>
  `${n < 0 ? '−' : ''}$${Math.abs(Math.round(n)).toLocaleString('en-CA')}`;

function QuoteBoard({ q }: { q: NonNullable<StageState['quote']> }) {
  return (
    <div className="wd-st-poster">
      <div className="wd-st-quote">
        <p className="wd-prompt">Rough quote</p>
        <h2 className="wd-h1">
          HERE&apos;S THE <span className="wd-sticker">PLAN.</span>
        </h2>
        <ul>
          {q.lines.map((l, i) => (
            <li key={i}>
              <span>
                {l.name}
                {l.qty > 1 ? ` × ${l.qty}` : ''}
              </span>
              <b>
                {l.from ? 'from ' : ''}
                {money(l.amount)}
                {l.monthly ? '/mo' : ''}
              </b>
            </li>
          ))}
        </ul>
        <p className="wd-st-total">
          {q.from ? 'Starting at' : 'Total'}{' '}
          <strong>
            {money(q.oneTime)}
            {q.monthly ? ` + ${money(q.monthly)}/mo` : ''}
          </strong>
        </p>
      </div>
    </div>
  );
}

function Brb() {
  return (
    <div className="wd-st-poster">
      <Wires />
      <div className="wd-st-brb">
        <JoshRing />
        <div>
          <p className="wd-prompt">Josh stepped away</p>
          <h2 className="wd-h1">
            BE RIGHT <span className="wd-sticker">BACK.</span>
          </h2>
          <p className="wd-sub">Stay put, I&apos;ll be one minute.</p>
        </div>
      </div>
    </div>
  );
}

const path = (pts: [number, number][], b: Box) =>
  pts
    .map(([x, y], i) => `${i ? 'L' : 'M'}${(x * b.w).toFixed(1)} ${(y * b.h).toFixed(1)}`)
    .join('') + (pts.length === 1 ? 'l0.1 0' : '');

export function StageView({
  api,
  host,
  desk = false,
  admin,
  onBrowser,
  onBrowserFail,
}: {
  api: Pick<StageApi, 'stage' | 'taps' | 'strokes' | 'tap' | 'pen'>;
  host: boolean;
  /** Josh's touch panel: the client's view, and his finger is always the pen. */
  desk?: boolean;
  admin?: string;
  onBrowser?: (hb: HyperbeamEmbed | null) => void;
  onBrowserFail?: () => void;
}) {
  const { stage, taps, strokes } = api;
  const ref = React.useRef<HTMLDivElement>(null);
  const size = useSize(ref);
  const refs = useTracks([Track.Source.Camera, Track.Source.ScreenShare], {
    onlySubscribed: false,
  }).filter(isTrackReference) as TrackReference[];
  const live = refs.filter((r) => !r.publication.isMuted);
  const josh = live.find(
    (r) => r.source === Track.Source.Camera && isHostId(r.participant.identity),
  );
  const shared = live.find(
    (r) => r.source === Track.Source.ScreenShare && isHostId(r.participant.identity),
  );
  const guests = live.filter(
    (r) => r.source === Track.Source.Camera && !isHostId(r.participant.identity),
  );
  const me = guests.find((r) => r.participant.isLocal);
  const others = guests.filter((r) => !r.participant.isLocal);
  // A client can share their own screen too ("this is the bit that breaks"): Josh sees it first and biggest.
  const theirScreens = live.filter(
    (r) =>
      r.source === Track.Source.ScreenShare &&
      !isHostId(r.participant.identity) &&
      !r.participant.isLocal,
  );
  const people = [...theirScreens, ...others];

  const [shape, setShape] = React.useState({ w: 16, h: 9 });
  const pageShape = stage.via === 'cloud' ? browserSize(stage.tall) : shape;
  const showing = stage.scene === 'site';
  // A phone held upright: the page goes on top at full width and Josh sits under it, bigger, not over the page.
  const stacked = !host && !desk && size.h > size.w * 1.15;
  const area = stacked && showing ? { w: size.w, h: size.h * 0.62 } : size;
  const page = fit(pageShape, area);

  let face: Box;
  if (stage.scene === 'camera')
    face = host ? small(size, 'br') : { x: 0, y: 0, w: size.w, h: size.h };
  else if (stacked && showing) {
    const h = size.h - area.h - 16;
    const w = Math.min(size.w * 0.62, (h * 16) / 9);
    face =
      stage.face < 0.05
        ? { x: size.w + 20, y: area.h + 8, w, h }
        : stage.face > 0.95
          ? { x: 0, y: 0, w: size.w, h: size.h }
          : { x: 10, y: area.h + 8, w, h };
  } else face = faceBox(stage.scene === 'brb' ? 0 : stage.face, stage.corner, size);
  const faceFull = face.w >= size.w - 1;

  // Pointing and drawing, over the page only.
  const pts = React.useRef<{
    id: string;
    buf: [number, number][];
    timer: number;
    ink: Ink;
  } | null>(null);
  const spot = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    return onPage({ x: e.clientX - r.left, y: e.clientY - r.top }, page);
  };
  const flush = () => {
    const p = pts.current;
    if (p?.buf.length) api.pen({ id: p.id, pts: p.buf.splice(0), ink: p.ink });
  };
  const drawing = desk || (host && stage.pen);
  const catching = showing && !faceFull && (drawing || !host || stage.via === 'window');
  const down = (e: React.PointerEvent) => {
    const p = spot(e);
    if (!p) return;
    if (!drawing) return api.tap(p[0], p[1]);
    e.currentTarget.setPointerCapture(e.pointerId);
    pts.current = {
      id: Math.random().toString(36).slice(2, 9),
      buf: [p],
      ink: stage.ink,
      timer: window.setInterval(flush, 50),
    };
  };
  const move = (e: React.PointerEvent) => {
    const p = pts.current && spot(e);
    if (p) pts.current!.buf.push(p);
  };
  const up = () => {
    if (!pts.current) return;
    flush();
    window.clearInterval(pts.current.timer);
    pts.current = null;
  };

  return (
    <div ref={ref} className={`wd-st${stacked ? ' stacked' : ''}`} data-scene={stage.scene}>
      {/* Josh's own view when it's just talking: the client, big. */}
      {host && stage.scene === 'camera' ? (
        <div className="wd-st-people" data-n={Math.min(people.length, 4)}>
          {people.map((r) => (
            <div key={r.publication.trackSid} className="wd-st-person">
              <VideoTrack trackRef={r} />
              <span className="wd-st-name">
                {r.participant.name}
                {r.source === Track.Source.ScreenShare ? "'s screen" : ''}
              </span>
            </div>
          ))}
          {!people.length ? <p className="wd-st-note">Their camera shows up here.</p> : null}
        </div>
      ) : null}

      {showing ? (
        <div className="wd-st-page" style={at(page)}>
          {stage.via === 'cloud' && stage.embed ? (
            <CloudSite
              key={stage.embed}
              embed={stage.embed}
              admin={host ? admin : undefined}
              onReady={onBrowser}
              onFail={onBrowserFail}
            />
          ) : stage.via === 'window' && shared ? (
            <VideoTrack
              trackRef={shared}
              onLoadedMetadata={(e) =>
                setShape({ w: e.currentTarget.videoWidth, h: e.currentTarget.videoHeight })
              }
              onResize={(e) =>
                setShape({
                  w: e.currentTarget.videoWidth || 16,
                  h: e.currentTarget.videoHeight || 9,
                })
              }
            />
          ) : (
            <p className="wd-st-note">
              {host ? 'Pick a window to share.' : `${HOST_NAME} is opening the website…`}
            </p>
          )}
        </div>
      ) : null}
      {stage.scene === 'quote' && stage.quote ? <QuoteBoard q={stage.quote} /> : null}
      {stage.scene === 'brb' ? <Brb /> : null}

      {showing ? (
        <div
          className={`wd-st-marks${catching ? ' on' : ''}${drawing ? ' pen' : ''}`}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
        >
          <svg style={at(page)} viewBox={`0 0 ${page.w || 1} ${page.h || 1}`} aria-hidden>
            {strokes.map((s) => (
              <g key={s.id}>
                <path
                  className={s.ink.color === 'black' ? 'under light' : 'under'}
                  d={path(s.pts, page)}
                  strokeWidth={inkWidth(s.ink.size, page.w) + Math.max(2, page.w * 0.0022)}
                />
                <path
                  d={path(s.pts, page)}
                  stroke={inkHex(s.ink.color)}
                  strokeWidth={inkWidth(s.ink.size, page.w)}
                />
              </g>
            ))}
          </svg>
          {taps.map((t) => (
            <i
              key={t.id}
              className={`wd-st-tap${t.mine ? ' mine' : ''}`}
              style={{ left: page.x + t.x * page.w, top: page.y + t.y * page.h }}
            >
              {t.who && !t.mine ? <em>{t.who}</em> : null}
            </i>
          ))}
        </div>
      ) : null}

      {/* Josh. One picture that grows, shrinks and slides, so it never blinks between full screen and the corner. */}
      <div className={`wd-st-face${faceFull ? ' full' : ''}`} style={at(face)}>
        {josh ? (
          <VideoTrack trackRef={josh} className={host ? 'mirror' : ''} />
        ) : (
          <span className="wd-st-off">{HOST_NAME}</span>
        )}
      </div>

      {/* The small tiles: the client's own camera on theirs; the client's camera on Josh's while a page is up. */}
      <div className={`wd-st-tiles ${stage.corner === 'tl' ? 'right' : ''}`}>
        {(host ? (stage.scene === 'camera' ? [] : others) : [...others, ...(me ? [me] : [])])
          .slice(0, 4)
          .map((r) => (
            <div key={r.participant.identity} className="wd-st-tile">
              <VideoTrack trackRef={r} className={r.participant.isLocal ? 'mirror' : ''} />
              <span className="wd-st-name">
                {r.participant.isLocal ? 'You' : r.participant.name}
              </span>
            </div>
          ))}
      </div>
    </div>
  );
}

function small(size: { w: number; h: number }, corner: 'br'): Box {
  return faceBox(0.2, corner, size);
}
