'use client';

// Josh types to the AI during a call: change the quote, ask something, or tell it what to keep in mind. Only he sees
// it, and nobody hears it. The work happens on www.wireddiff.ca (/api/call-coach; docs/call-now.md there).

import React from 'react';
import type { Quote } from './Copilot';

type Msg = {
  who: 'josh' | 'coach';
  text: string;
  done?: string[];
  skipped?: string[];
  bad?: boolean;
  undone?: boolean;
};
const TRY = ['Take 10% off', 'What should I ask next?', "Don't push the care plan"];

export function CoachChat({
  roomName,
  onQuote,
  undo,
}: {
  roomName: string;
  onQuote: (q: Quote) => void;
  undo: () => Promise<boolean>;
}) {
  const [msgs, setMsgs] = React.useState<Msg[]>([]);
  const [text, setText] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const list = React.useRef<HTMLDivElement>(null);
  const store = `wd-coach:${roomName}`;
  React.useEffect(() => {
    try {
      const old = JSON.parse(sessionStorage.getItem(store) ?? '[]');
      if (Array.isArray(old)) setMsgs(old);
    } catch {
      /* private mode: starts empty */
    }
  }, [store]);
  React.useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
    if (!msgs.length) return;
    try {
      sessionStorage.setItem(store, JSON.stringify(msgs.slice(-30)));
    } catch {
      /* private mode */
    }
  }, [msgs, busy, store]);

  const send = async (raw: string) => {
    const t = raw.trim();
    if (!t || busy) return;
    const before = msgs.filter((m) => !m.bad).map(({ who, text }) => ({ who, text }));
    setMsgs((m) => [...m, { who: 'josh', text: t }]);
    setText('');
    setBusy(true);
    const r = await fetch('/api/coach', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ room: roomName, text: t, before: before.slice(-8) }),
    }).catch(() => null);
    const d = await r?.json().catch(() => null);
    setBusy(false);
    if (d?.quote) onQuote(d.quote);
    setMsgs((m) => [
      ...m,
      {
        who: 'coach',
        text: d?.reply || "That didn't go through. Send it again.",
        done: d?.done?.length ? d.done : undefined,
        skipped: d?.skipped?.length ? d.skipped : undefined,
        bad: !d?.ok,
      },
    ]);
    if (!d?.ok) setText((now) => now || t);
  };
  const lastChange = msgs.reduce((a, m, i) => (m.done && !m.undone ? i : a), -1);

  return (
    <section className="wd-chat" aria-label="Type to the AI. Only you see this.">
      {msgs.length || busy ? (
        <div className="wd-chat-list" ref={list} aria-live="polite">
          {msgs.map((m, i) => (
            <div key={i} className={`wd-chat-msg ${m.who}${m.bad ? ' bad' : ''}`}>
              <p>{m.text}</p>
              {m.done?.map((x) => (
                <p key={x} className={m.undone ? 'did undone' : 'did'}>
                  {m.undone ? '↩' : '✓'} {x}
                </p>
              ))}
              {m.skipped?.map((x) => (
                <p key={x} className="not">
                  Didn&apos;t change {x}
                </p>
              ))}
              {i === lastChange ? (
                <button
                  type="button"
                  onClick={async () => {
                    if (await undo())
                      setMsgs((all) => all.map((k, n) => (n === i ? { ...k, undone: true } : k)));
                  }}
                >
                  Undo
                </button>
              ) : null}
            </div>
          ))}
          {busy ? (
            <div className="wd-chat-msg coach">
              <span className="wd-cp-spin" />
            </div>
          ) : null}
        </div>
      ) : (
        <div className="wd-chat-try">
          {TRY.map((t) => (
            <button key={t} type="button" onClick={() => setText(t)}>
              {t}
            </button>
          ))}
        </div>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send(text);
        }}
      >
        <input
          className="wd-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Text the AI (private)"
          aria-label="Text the AI"
          maxLength={600}
          autoComplete="off"
        />
        <button className="wd-btn wd-btn-pink" type="submit" disabled={busy || !text.trim()}>
          Send
        </button>
      </form>
    </section>
  );
}
