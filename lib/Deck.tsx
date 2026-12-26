'use client';

// Josh's buttons, right under the stage: the Stream Deck, but on the screen, so any laptop will do. The phone remote
// (lib/Remote.tsx) and the real Stream Deck send the same commands here.
//
// It also does the parts a client never sees: opening the online browser, moving it to a page, scrolling it.

import React from 'react';
import { useChat, useRoomContext } from '@livekit/components-react';
import { RoomEvent, Track } from 'livekit-client';
import type { HyperbeamEmbed } from '@hyperbeam/web';
import toast from 'react-hot-toast';
import { browserSize, type Cmd, type PageRef, type QuoteView, type Stage } from './stage-core';
import { type SitePage, typedSite } from './site-links-core';
import type { StageApi } from './useStage';
import { InkPicker } from './InkPicker';

export type Pages = { theirs: SitePage[]; mine: SitePage[] };

export function usePages(room: string, on: boolean): Pages {
  const [pages, setPages] = React.useState<Pages>({ theirs: [], mine: [] });
  React.useEffect(() => {
    if (!on) return;
    let off = false;
    const load = () =>
      fetch(`/api/pages?room=${encodeURIComponent(room)}`, { cache: 'no-store' })
        .then((r) => r.json())
        .then((d) => !off && d?.ok && setPages({ theirs: d.theirs ?? [], mine: d.mine ?? [] }))
        .catch(() => {});
    void load();
    // They might only tell us their website when they join.
    const t = setInterval(load, 20_000);
    return () => {
      off = true;
      clearInterval(t);
    };
  }, [room, on]);
  return pages;
}

/** Everything a command does outside the stage itself. Returns what StageView needs for Josh's copy of the browser. */
export function useShow(api: StageApi, roomName: string) {
  const room = useRoomContext();
  const [admin, setAdmin] = React.useState<string>();
  const hb = React.useRef<HyperbeamEmbed | null>(null);
  const vm = React.useRef<string | null>(null);
  const busy = React.useRef(false);
  const cloud = React.useRef<boolean | null>(null);
  const popup = React.useRef<Window | null>(null);
  React.useEffect(() => {
    fetch('/api/show', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => (cloud.current = Boolean(d?.cloud)))
      .catch(() => (cloud.current = false));
  }, []);

  const shareWindow = React.useCallback(
    async (url: string) => {
      // The page opens in one spare window that every page button reuses. Josh picks it once per call.
      if (popup.current && !popup.current.closed) popup.current.location.href = url;
      else popup.current = window.open(url, 'wd-show', 'popup,width=1280,height=800');
      if (room.localParticipant.isScreenShareEnabled)
        return api.patch({ via: 'window', embed: null });
      try {
        await room.localParticipant.setScreenShareEnabled(true, {
          audio: false,
          selfBrowserSurface: 'exclude',
          surfaceSwitching: 'include',
          contentHint: 'detail',
          video: { displaySurface: 'window' },
        });
        api.patch({ via: 'window', embed: null });
      } catch {
        toast.error('No window picked, so nothing is showing. Tap the page again to pick one.');
        api.run({ do: 'camera' });
      }
    },
    [api, room],
  );

  const open = React.useCallback(
    async (page: PageRef, after: Stage) => {
      if (cloud.current === false) return shareWindow(page.url);
      if (hb.current && after.embed) {
        await hb.current.tabs
          .update({ url: page.url })
          .catch(() => toast.error("That page didn't open. Try it again."));
        return;
      }
      if (busy.current) return; // still starting: onBrowser moves it to the newest page
      busy.current = true;
      try {
        const r = await fetch('/api/show', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ room: roomName, url: page.url }),
        });
        const d = await r.json().catch(() => null);
        if (!d?.ok) throw new Error(d?.reason ?? 'start');
        vm.current = d.id;
        started.current = page.url;
        setAdmin(d.admin);
        api.patch({ via: 'cloud', embed: d.embed });
      } catch {
        toast.error("The online browser didn't start. Share a window instead.");
        cloud.current = false;
        await shareWindow(page.url);
      } finally {
        busy.current = false;
      }
    },
    [api, roomName, shareWindow],
  );
  const started = React.useRef('');
  const latest = React.useRef(api.stage);
  latest.current = api.stage;

  const onBrowser = React.useCallback((b: HyperbeamEmbed | null) => {
    hb.current = b;
    if (!b) return;
    const s = latest.current;
    if (s.tall) void b.resize(browserSize(true).w, browserSize(true).h);
    if (s.page && s.page.url !== started.current) void b.tabs.update({ url: s.page.url });
  }, []);
  const onBrowserFail = React.useCallback(() => {
    hb.current = null;
    setAdmin(undefined);
    api.patch({ via: null, embed: null });
    toast.error('The website dropped out. Tap the page to open it again.');
  }, [api]);

  React.useEffect(() => {
    api.effect.current = (c: Cmd, before, after) => {
      const b = hb.current;
      if (c.do === 'show') void open(c.page, after);
      else if (c.do === 'site' && after.page && !after.via) void open(after.page, after);
      else if (c.do === 'scroll') b?.sendEvent({ type: 'wheel', deltaY: c.ticks * 160 });
      else if (c.do === 'top') b?.sendEvent({ type: 'wheel', deltaY: -100000 });
      else if (c.do === 'tall' && b)
        void b
          .resize(browserSize(after.tall).w, browserSize(after.tall).h)
          .then(() => b.tabs.reload())
          .catch(() => {});
      else if (c.do === 'mic')
        void room.localParticipant.setMicrophoneEnabled(!room.localParticipant.isMicrophoneEnabled);
    };
  }, [api.effect, open, room]);

  // The browser's own "Stop sharing" button, and hanging up.
  React.useEffect(() => {
    const stopped = (pub: { source: Track.Source }) => {
      if (pub.source !== Track.Source.ScreenShare) return;
      api.patch({ via: null });
      if (latest.current.scene === 'site') api.run({ do: 'camera' });
    };
    const end = () => {
      if (vm.current)
        void fetch(`/api/show?id=${encodeURIComponent(vm.current)}`, {
          method: 'DELETE',
          keepalive: true,
        }).catch(() => {});
      vm.current = null;
      popup.current?.close();
    };
    room.on(RoomEvent.LocalTrackUnpublished, stopped);
    room.on(RoomEvent.Disconnected, end);
    window.addEventListener('pagehide', end);
    return () => {
      room.off(RoomEvent.LocalTrackUnpublished, stopped);
      room.off(RoomEvent.Disconnected, end);
      window.removeEventListener('pagehide', end);
    };
  }, [api, room]);

  return { admin, onBrowser, onBrowserFail };
}

/** The quote the copilot built, for the Quote button. Only the lines Josh accepted. */
export function useQuote(roomName: string, api: StageApi) {
  React.useEffect(() => {
    const load = () =>
      fetch(`/api/brief?room=${encodeURIComponent(roomName)}`, { cache: 'no-store' })
        .then((r) => r.json())
        .then((d) => {
          const q = d?.brief?.quote as QuoteView | null;
          const view: QuoteView | null = q?.lines?.length
            ? {
                lines: q.lines.slice(0, 20).map(({ name, qty, amount, monthly, from }) => ({
                  name,
                  qty,
                  amount,
                  monthly,
                  from,
                })),
                oneTime: q.oneTime,
                monthly: q.monthly,
                from: q.from,
              }
            : null;
          if (JSON.stringify(view) !== JSON.stringify(last.current))
            api.patch({ quote: (last.current = view) });
        })
        .catch(() => {});
    void load();
    const t = setInterval(load, 12_000);
    return () => clearInterval(t);
  }, [roomName, api.patch]); // eslint-disable-line react-hooks/exhaustive-deps
  const last = React.useRef<QuoteView | null>(null);
}

export function Deck({ api, pages, roomName }: { api: StageApi; pages: Pages; roomName: string }) {
  const { stage, run } = api;
  const { send } = useChat();
  const [all, setAll] = React.useState(false);
  const [addr, setAddr] = React.useState('');
  const on = (s: Stage['scene']) => stage.scene === s;
  const show = (p: PageRef) => run({ do: 'show', page: { title: p.title, url: p.url } });
  const groups = [...new Set(pages.mine.map((p) => p.group))];
  const go = (e: React.FormEvent) => {
    e.preventDefault();
    const url = typedSite(addr);
    if (!url) return void toast.error("That doesn't look like a website address.");
    show({ title: new URL(url).hostname.replace(/^www\./, ''), url });
    setAddr('');
  };
  return (
    <section className="wd-deck" aria-label="Your buttons. Only you see these.">
      <div className="wd-deck-row">
        <button className={on('camera') ? 'on' : ''} onClick={() => run({ do: 'camera' })}>
          Me
        </button>
        <button
          className={on('site') ? 'on' : ''}
          disabled={!stage.page}
          onClick={() => run({ do: 'site' })}
        >
          Website
        </button>
        <button className={on('brb') ? 'on' : ''} onClick={() => run({ do: 'brb' })}>
          Be right back
        </button>
        <button
          className={on('quote') ? 'on' : ''}
          disabled={!stage.quote}
          onClick={() => run({ do: 'quote' })}
        >
          Quote
        </button>
        <span className="wd-deck-gap" />
        <label className="wd-deck-face">
          <span>My face</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={stage.face}
            onChange={(e) => run({ do: 'face', to: Number(e.target.value) })}
            aria-label="How big your picture is over a page"
          />
        </label>
        <button onClick={() => run({ do: 'corner' })} title="Move your picture to the next corner">
          Corner
        </button>
        <button
          className={stage.pen ? 'on' : ''}
          disabled={!on('site')}
          onClick={() => run({ do: 'pen' })}
        >
          Pen
        </button>
        <button disabled={!on('site')} onClick={() => run({ do: 'clear' })}>
          Clear
        </button>
        {stage.pen ? (
          <InkPicker ink={stage.ink} onChange={(c) => run({ do: 'ink', ...c })} />
        ) : null}
        {stage.via === 'cloud' ? (
          <button
            className={stage.tall ? 'on' : ''}
            onClick={() => run({ do: 'tall' })}
            title="How the site looks on a phone"
          >
            Phone view
          </button>
        ) : null}
      </div>
      <div className="wd-deck-row wd-deck-pages">
        {pages.theirs.map((p) => (
          <button
            key={p.url}
            className={stage.page?.url === p.url ? 'on' : ''}
            onClick={() => show(p)}
          >
            {p.title}
          </button>
        ))}
        {!pages.theirs.length ? (
          <span className="wd-deck-dim">
            Their site&apos;s pages show up here once we have their website.
          </span>
        ) : null}
        <span className="wd-deck-gap" />
        {pages.mine.length ? (
          <button className={all ? 'on' : ''} onClick={() => setAll(!all)}>
            My work {all ? '▾' : '▸'}
          </button>
        ) : null}
        <form onSubmit={go}>
          <input
            className="wd-input"
            value={addr}
            onChange={(e) => setAddr(e.target.value)}
            placeholder="Any website"
            inputMode="url"
            autoComplete="off"
            aria-label="Open any website"
          />
        </form>
        <button
          disabled={!stage.page}
          onClick={() => {
            void send(stage.page!.url);
            toast.success('Link sent in the chat');
          }}
          title="Puts this page's link in the chat, so they can open it themselves"
        >
          Send link
        </button>
      </div>
      {all
        ? groups.map((g) => (
            <div key={g} className="wd-deck-row wd-deck-pages">
              <span className="wd-deck-dim">{g}</span>
              {pages.mine
                .filter((p) => p.group === g)
                .map((p) => (
                  <button
                    key={p.id}
                    className={stage.page?.url === p.url ? 'on' : ''}
                    onClick={() => show(p)}
                  >
                    {p.title}
                  </button>
                ))}
            </div>
          ))
        : null}
    </section>
  );
}
