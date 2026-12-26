'use client';

// The Stream Deck on Josh's phone. Big buttons, and sliders where the deck has knobs. It joins the call invisibly (no
// camera, no mic, nobody sees it) and sends the same commands as every other set of buttons to his call page.

import React from 'react';
import { RoomContext } from '@livekit/components-react';
import { companyFromRoom } from './brand';
import { usePages } from './Deck';
import { InkPicker } from './InkPicker';
import { Door } from './Door';
import type { Stage } from './stage-core';
import { SAID, useRemote } from './useRemote';

export function Remote({ roomName }: { roomName: string }) {
  const { room, stage, link, send, press } = useRemote(roomName);
  const pages = usePages(roomName, true);

  const on = (s: Stage['scene']) => stage.scene === s;
  const said = SAID[link];
  const all = [...pages.theirs, ...pages.mine];
  return (
    <RoomContext.Provider value={room}>
      <main className="wd-rm" data-link={link}>
        <header>
          <b>{(companyFromRoom(roomName) ?? 'Your call').toUpperCase()}</b>
          <span>
            <i /> {said}
          </span>
        </header>
        <Door roomName={roomName} sound={false} />
        <div className="wd-rm-top">
          <button className={on('camera') ? 'on' : ''} onClick={() => press({ do: 'camera' })}>
            Me
          </button>
          <button
            className={on('site') ? 'on' : ''}
            disabled={!stage.page}
            onClick={() => press({ do: 'site' })}
          >
            Website
          </button>
          <button className={on('brb') ? 'on' : ''} onClick={() => press({ do: 'brb' })}>
            Be right back
          </button>
          <button
            className={on('quote') ? 'on' : ''}
            disabled={!stage.quote}
            onClick={() => press({ do: 'quote' })}
          >
            Quote
          </button>
        </div>
        <div className="wd-rm-mid">
          <Fader label="My face" value={stage.face} onChange={(to) => send({ do: 'face', to })} />
          <div className="wd-rm-pages">
            {all.map((p) => (
              <button
                key={p.id}
                className={stage.page?.url === p.url ? 'on' : ''}
                onClick={() => press({ do: 'show', page: { title: p.title, url: p.url } })}
              >
                <small>{p.group}</small>
                {p.title}
              </button>
            ))}
            {!all.length ? (
              <p className="wd-deck-dim">Their pages show up here once we have their website.</p>
            ) : null}
          </div>
          <Wheel label="Scroll" onTicks={(ticks) => send({ do: 'scroll', ticks })} />
        </div>
        {stage.pen ? (
          <InkPicker ink={stage.ink} onChange={(c) => press({ do: 'ink', ...c })} />
        ) : null}
        <div className="wd-rm-top wd-rm-low">
          <button onClick={() => press({ do: 'corner' })}>Corner</button>
          <button onClick={() => press({ do: 'clear' })}>Clear pen</button>
          <button
            className={stage.tall ? 'on' : ''}
            disabled={stage.via !== 'cloud'}
            onClick={() => press({ do: 'tall' })}
          >
            Phone view
          </button>
          <button onClick={() => press({ do: 'mic' })}>Mic</button>
        </div>
      </main>
    </RoomContext.Provider>
  );
}

/** Up and down slider. Moves with the thumb straight away, then follows the call. */
export function Fader({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  const [mine, setMine] = React.useState<number | null>(null);
  const last = React.useRef(0);
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const raw = Math.max(0, Math.min(1, 1 - (e.clientY - r.top - 20) / (r.height - 40)));
    const v = Math.round(raw * 50) / 50;
    setMine(v);
    const t = performance.now();
    if (t - last.current > 45 || v === 0 || v === 1) {
      last.current = t;
      onChange(v);
    }
  };
  const v = mine ?? value;
  return (
    <div
      className="wd-fader"
      role="slider"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(v * 100)}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        move(e);
      }}
      onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && move(e)}
      onPointerUp={() => {
        if (mine !== null) onChange(mine);
        setTimeout(() => setMine(null), 500);
      }}
      onPointerCancel={() => setMine(null)}
    >
      <span className="fill" style={{ height: `calc(20px + (100% - 40px) * ${v})` }} />
      <em>{label}</em>
    </div>
  );
}

/** Drag up or down to scroll the page, like the deck's scroll knob. */
export function Wheel({ label, onTicks }: { label: string; onTicks: (n: number) => void }) {
  const y = React.useRef<number | null>(null);
  const [turn, setTurn] = React.useState(0);
  return (
    <div
      className="wd-fader wd-wheel"
      aria-label={label}
      style={{ backgroundPositionY: turn }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        y.current = e.clientY;
      }}
      onPointerMove={(e) => {
        if (y.current === null) return;
        const d = y.current - e.clientY;
        setTurn((t) => t - e.movementY);
        if (Math.abs(d) < 14) return;
        onTicks(Math.trunc(d / 14));
        y.current = e.clientY;
      }}
      onPointerUp={() => (y.current = null)}
      onPointerCancel={() => (y.current = null)}
    >
      <em>{label}</em>
    </div>
  );
}
