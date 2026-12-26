'use client';

// The touch panel on Josh's desk (repo touchkiosk), during a call. The middle is exactly what the client sees, and his
// finger is the pen. Buttons down the left, the AI and the chat with it on the right.

import React from 'react';
import { RoomContext } from '@livekit/components-react';
import { companyFromRoom } from './brand';
import { Copilot } from './Copilot';
import { usePages } from './Deck';
import { Door } from './Door';
import { InkPicker } from './InkPicker';
import { Fader, Wheel } from './Remote';
import { StageView } from './Stage';
import type { Cmd, Stage } from './stage-core';
import { SAID, useRemote } from './useRemote';

const NOTHING = () => {};

export function Desk({ roomName }: { roomName: string }) {
  const { room, stage, taps, strokes, link, send, press, pen } = useRemote(roomName, true);
  const pages = usePages(roomName, true);
  const all = [...pages.theirs, ...pages.mine];
  const on = (s: Stage['scene']) => (stage.scene === s ? 'on' : '');
  const big: [string, Cmd, string, boolean][] = [
    ['Me', { do: 'camera' }, on('camera'), true],
    ['Website', { do: 'site' }, on('site'), Boolean(stage.page)],
    ['Be right back', { do: 'brb' }, on('brb'), true],
    ['Quote', { do: 'quote' }, on('quote'), Boolean(stage.quote)],
  ];
  return (
    <RoomContext.Provider value={room}>
      <main className="wd-rm wd-dk" data-link={link}>
        <aside className="wd-dk-side">
          <header>
            <b>{(companyFromRoom(roomName) ?? 'Your call').toUpperCase()}</b>
            <span>
              <i /> {SAID[link]}
            </span>
          </header>
          <Door roomName={roomName} sound={false} />
          <div className="wd-rm-top">
            {big.map(([label, c, cls, can]) => (
              <button key={label} className={cls} disabled={!can} onClick={() => press(c)}>
                {label}
              </button>
            ))}
          </div>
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
        </aside>
        <section className="wd-dk-mid">
          <div className="wd-dk-stage">
            <StageView api={{ stage, taps, strokes, tap: NOTHING, pen }} host={false} desk />
          </div>
          <div className="wd-dk-tools">
            <Fader label="My face" value={stage.face} onChange={(to) => send({ do: 'face', to })} />
            <div>
              <InkPicker ink={stage.ink} onChange={(c) => press({ do: 'ink', ...c })} />
              <div className="wd-rm-top wd-rm-low">
                <button onClick={() => press({ do: 'clear' })}>Clear pen</button>
                <button onClick={() => press({ do: 'corner' })}>Move my face</button>
                <button onClick={() => press({ do: 'top' })}>Top of page</button>
                <button onClick={() => press({ do: 'mic' })}>Mic on / off</button>
              </div>
            </div>
            <Wheel label="Scroll" onTicks={(ticks) => send({ do: 'scroll', ticks })} />
          </div>
        </section>
        <section className="wd-dk-ai">
          <Copilot roomName={roomName} popped />
        </section>
      </main>
    </RoomContext.Provider>
  );
}
