'use client';

// Josh's copilot (2 Dec 2026). Only shows for the host (cookie from /host?key=...). The person on the other end never
// sees it: the brief is only returned to the host by /api/brief.
//
// When the guest joins with their website (or books "call me within the hour" on wireddiff.ca/book), the site scans
// it and Claude writes this cheat sheet: the opener, what to fix and what to say about it, questions to ask, the pitch.
// Questions can be ticked off as you go. Josh can also type a website in to scan it himself.

import React from 'react';
import { CallReview } from './Review';
import { CoachChat } from './CoachChat';

type Fix = { title: string; why: string; say: string };
type Brief = {
  headline?: string;
  summary?: string;
  opener?: string;
  fixes?: Fix[];
  questions?: string[];
  pitch?: string;
  watch?: string[];
};
type Pick = { id: string; title: string; group?: string; why?: string };
// Auto-prep (neiszner.app step 5a, docs/call-now.md "Auto-prep"): Josh's read and the rough quote.
type Read = { first_impression?: string; vibe?: string; logo?: string; broken?: string[]; fix?: string[]; talking_points?: string[] };
type QuoteLine = { key: string; name: string; qty: number; unit: number; amount: number; monthly: boolean; from: boolean; why?: string };
// Live quote (step 5b): the coach's suggested changes, waiting for Josh. history.length > 0 means Undo works.
type Suggestion = { id: string; op: 'add' | 'remove' | 'qty'; name: string; qty: number; delta: number; monthly: boolean; why?: string; status: string };
export type Quote = {
  lines: QuoteLine[];
  oneTime: number;
  monthly: number;
  from: boolean;
  assumptions?: string[];
  sale?: { on: boolean; ends?: string };
  suggestions?: Suggestion[];
  history?: unknown[];
};
type Live = { say?: string; ask?: string; heard?: string; flag?: string; preview?: string; picks?: Pick[]; at?: string };
type Line = { who: 'host' | 'guest'; name?: string; text: string; at?: string };
type Preview = { id: string; status: 'pending' | 'ready' | 'failed'; idea?: string | null; created_at?: string };
type Row = {
  status: 'pending' | 'ready' | 'failed' | 'no_site';
  live?: Live[];
  transcript?: Line[];
  previews?: Preview[];
  name?: string | null;
  business?: string | null;
  website?: string | null;
  score?: { score?: number; grade?: string; loadTime?: string | null; platform?: string | null } | null;
  brief?: Brief | null;
  error?: string | null;
  prep_status?: 'none' | 'running' | 'ready' | 'failed';
  read?: Read | null;
  quote?: Quote | null;
  // notes: what Josh typed when he scheduled the call himself (neiszner.app "Schedule a call", 3 Dec 2026).
  booking?: { phone?: string; email?: string; asap?: boolean; notes?: string | null; source?: string } | null;
};

const FLAGS: Record<string, string> = {
  buying: 'Buying signal',
  concern: 'Concern',
  'off-track': 'Off track',
  'wrap-up': 'Time to wrap up',
};

// Pop-out (WD Live step 5c, docs/changes/copilot-popout.md): /copilot/<room> shows the copilot on its own, for
// Josh's right-hand monitor. While it's open it writes a heartbeat here, and the copilot inside the call window
// folds itself into its tab so the client's video gets the room (both windows share the desk Chrome's storage).
const POP_KEY = (room: string) => `wd-cp-popout:${room}`;
const popOpen = (room: string) => Date.now() - Number(window.localStorage.getItem(POP_KEY(room)) ?? 0) < 12_000;

export function Copilot({ roomName, popped = false }: { roomName: string; popped?: boolean }) {
  const [open, setOpen] = React.useState(true);
  const folded = React.useRef(false);
  React.useEffect(() => {
    const beat = () => {
      if (popped) window.localStorage.setItem(POP_KEY(roomName), String(Date.now()));
      // Fold once when the pop-out appears; Josh can still open it again here.
      else if (!folded.current && popOpen(roomName)) {
        folded.current = true;
        setOpen(false);
      } else if (folded.current && !popOpen(roomName)) folded.current = false;
    };
    beat();
    const t = window.setInterval(beat, 4000);
    return () => {
      window.clearInterval(t);
      if (popped) window.localStorage.removeItem(POP_KEY(roomName));
    };
  }, [popped, roomName]);
  const [row, setRow] = React.useState<Row | null>(null);
  const [site, setSite] = React.useState('');
  const [asked, setAsked] = React.useState<Record<number, boolean>>({});
  const [said, setSaid] = React.useState<Record<number, boolean>>({});
  const [busy, setBusy] = React.useState(false);
  const [idea, setIdea] = React.useState('');
  const [making, setMaking] = React.useState(false);
  const [showTalk, setShowTalk] = React.useState(false);
  const [big, setBig] = React.useState<string | null>(null);

  const makePreview = async (what: string) => {
    setMaking(true);
    try {
      const r = await fetch('/api/preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ room: roomName, idea: what }),
      });
      const d = await r.json().catch(() => null);
      if (d?.ok && d.id) {
        setRow((cur) =>
          cur ? { ...cur, previews: [{ id: d.id, status: 'pending', idea: what }, ...(cur.previews ?? [])] } : cur,
        );
        setIdea('');
      }
    } finally {
      setMaking(false);
    }
  };

  const load = React.useCallback(async () => {
    try {
      const r = await fetch(`/api/brief?room=${encodeURIComponent(roomName)}`, { cache: 'no-store' });
      if (!r.ok) return;
      const d = await r.json();
      setRow(d?.brief ?? null);
    } catch {
      /* try again next tick */
    }
  }, [roomName]);

  React.useEffect(() => {
    load();
    // Every 4 s: this poll is also the heartbeat that makes new live prompts.
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, [load, row?.status, row]);

  const scan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!site.trim()) return;
    setBusy(true);
    try {
      await fetch('/api/brief', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ room: roomName, website: site.trim(), name: row?.name ?? '' }),
      });
      setRow((r) => ({ ...(r ?? {}), status: 'pending', website: site.trim() }) as Row);
      setSite('');
    } finally {
      setBusy(false);
    }
  };

  const b = row?.brief ?? null;
  const latest = (row?.live ?? [])[(row?.live ?? []).length - 1];
  const score = row?.score?.score;

  if (!open) {
    return (
      <button className="wd-cp-tab" onClick={() => setOpen(true)} aria-label="Open copilot">
        Copilot
        {row?.status === 'ready' ? <i /> : null}
      </button>
    );
  }

  return (
    <aside className="wd-cp" aria-label="Josh's copilot">
      <header className="wd-cp-head">
        <p className="wd-prompt">
          Copilot, only you see this
        </p>
        {popped ? null : (
          <>
            <button
              className="wd-cp-x"
              onClick={() => window.open(`/copilot/${encodeURIComponent(roomName)}`, `wd-copilot-${roomName}`, 'popup,width=560,height=900')}
              aria-label="Pop the copilot out into its own window"
              title="Pop out"
            >
              ⧉
            </button>
            <button className="wd-cp-x" onClick={() => setOpen(false)} aria-label="Hide copilot">
              ✕
            </button>
          </>
        )}
      </header>

      <div className="wd-cp-who">
        <div>
          <strong>{row?.name || 'Waiting for them to join…'}</strong>
          {row?.business ? <span> · {row.business}</span> : null}
          {row?.website ? (
            <a href={row.website} target="_blank" rel="noopener noreferrer">
              {row.website.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')} ↗
            </a>
          ) : null}
          {row?.booking?.phone ? <span className="wd-cp-dim">{row.booking.phone}</span> : null}
          {row?.booking?.notes ? <p className="wd-cp-notes">{row.booking.notes}</p> : null}
        </div>
        {typeof score === 'number' ? (
          <div className={`wd-cp-score ${score >= 70 ? 'ok' : score >= 50 ? 'mid' : 'low'}`}>
            <b>{score}</b>
            <small>{row?.score?.grade}</small>
          </div>
        ) : null}
      </div>


      {latest ? (
        <section className={`wd-cp-live ${latest.flag ? `flag-${latest.flag}` : ''}`}>
          <h4>
            <i /> Live{latest.flag ? ` · ${FLAGS[latest.flag] ?? latest.flag}` : ''}
          </h4>
          {latest.heard ? <p className="wd-cp-heard">Heard: {latest.heard}</p> : null}
          {latest.say ? <p className="wd-cp-say">“{latest.say}”</p> : null}
          {latest.ask ? <p className="wd-cp-ask">Ask: {latest.ask}</p> : null}
          {latest.picks?.length ? (
            // The 3 library pages worth showing right now. Josh puts one on screen from his buttons (My work) or his
            // Stream Deck.
            <ol className="wd-cp-picks" aria-label="AI picks on your Stream Deck">
              {latest.picks.map((p, i) => (
                <li key={p.id}>
                  <b>{i + 1}</b>
                  <span>
                    <strong>{p.title}</strong>
                    {p.group ? <em>{p.group}</em> : null}
                    {p.why ? <small>{p.why}</small> : null}
                  </span>
                </li>
              ))}
            </ol>
          ) : null}
          {latest.preview ? (
            <button className="wd-cp-chip" disabled={making} onClick={() => makePreview(latest.preview ?? '')}>
              ✦ Preview: {latest.preview}
            </button>
          ) : null}
        </section>
      ) : (
        <section className="wd-cp-live idle">
          <h4>
            <i /> Live
          </h4>
          <p className="wd-cp-dim">Prompts show up here once you two start talking.</p>
        </section>
      )}
      {row?.status === 'pending' ? (
        <div className="wd-cp-wait">
          <span className="wd-cp-spin" /> Scanning their site + writing your brief… (about a minute)
        </div>
      ) : null}
      {row?.status === 'failed' ? <div className="wd-cp-wait">Couldn&apos;t read their site. {row.error}</div> : null}

      {b ? (
        <div className="wd-cp-body">
          {b.headline ? <h3 className="wd-cp-h">{b.headline}</h3> : null}
          {b.summary ? <p className="wd-cp-p">{b.summary}</p> : null}

          {b.opener ? (
            <section>
              <h4>Open with</h4>
              <p className="wd-cp-say">“{b.opener}”</p>
            </section>
          ) : null}

          {b.fixes?.length ? (
            <section>
              <h4>What to fix · tap when said</h4>
              <ol className="wd-cp-list">
                {b.fixes.map((f, i) => (
                  <li key={i} className={said[i] ? 'done' : ''} onClick={() => setSaid((s) => ({ ...s, [i]: !s[i] }))}>
                    <strong>{f.title}</strong>
                    <span className="wd-cp-dim">{f.why}</span>
                    <span className="wd-cp-say">“{f.say}”</span>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}

          {b.questions?.length ? (
            <section>
              <h4>Ask · tap when asked</h4>
              <ul className="wd-cp-list">
                {b.questions.map((q, i) => (
                  <li key={i} className={asked[i] ? 'done' : ''} onClick={() => setAsked((s) => ({ ...s, [i]: !s[i] }))}>
                    {q}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {b.pitch ? (
            <section>
              <h4>Next step to offer</h4>
              <p className="wd-cp-p">{b.pitch}</p>
            </section>
          ) : null}

          {b.watch?.length ? (
            <section>
              <h4>Heads up</h4>
              <ul className="wd-cp-list wd-cp-watch">
                {b.watch.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      ) : null}


      {row?.prep_status === 'running' ? (
        <div className="wd-cp-wait">
          <span className="wd-cp-spin" /> Writing your read and a rough quote…
        </div>
      ) : null}
      {row?.read ? <ReadPanel read={row.read} /> : null}
      {row?.quote?.lines?.length || row?.quote?.suggestions?.some((x) => x.status === 'pending') ? (
        <QuotePanel
          quote={row.quote}
          act={async (action, id) => {
            const r = await fetch('/api/quote', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ room: roomName, action, id }),
            });
            const d = await r.json().catch(() => null);
            if (d?.quote) setRow((cur) => (cur ? { ...cur, quote: d.quote } : cur));
          }}
        />
      ) : null}

      <section className="wd-cp-prev">
        <h4>Live previews</h4>
        <form
          className="wd-cp-scan wd-cp-scan-inline"
          onSubmit={(e) => {
            e.preventDefault();
            makePreview(idea.trim());
          }}
        >
          <input
            className="wd-input"
            placeholder="Idea (optional): e.g. big Book now button"
            value={idea}
            onChange={(e) => setIdea(e.target.value)}
          />
          <button className="wd-btn wd-btn-pink" disabled={making} type="submit">
            {making ? '…' : 'Make'}
          </button>
        </form>
        {(row?.previews ?? []).map((p) => (
          <div key={p.id} className="wd-cp-pv">
            <div className="wd-cp-pv-top">
              <span>{p.idea || 'Homepage, redone'}</span>
              <em className={`st-${p.status}`}>{p.status === 'pending' ? 'designing…' : p.status === 'ready' ? 'ready' : 'failed'}</em>
            </div>
            {p.status === 'ready' ? (
              <>
                <button className="wd-cp-thumb" onClick={() => setBig(p.id)} aria-label="Open preview big">
                  <iframe src={`/preview/${p.id}`} sandbox="" title="Preview" tabIndex={-1} loading="lazy" />
                </button>
                <div className="wd-row">
                  <a className="wd-btn wd-btn-ghost" href={`/preview/${p.id}`} target="_blank" rel="noopener noreferrer">
                    Open to share ↗
                  </a>
                  <button
                    className="wd-btn wd-btn-ghost"
                    onClick={() => navigator.clipboard?.writeText(`${window.location.origin}/preview/${p.id}`)}
                  >
                    Copy link
                  </button>
                </div>
              </>
            ) : null}
          </div>
        ))}
      </section>

      {row?.transcript?.length ? (
        <section className="wd-cp-talk">
          <button className="wd-cp-toggle" onClick={() => setShowTalk((v) => !v)}>
            {showTalk ? '▾' : '▸'} What&apos;s been said ({row.transcript.length})
          </button>
          {showTalk ? (
            <ul>
              {row.transcript.slice(-25).map((l, i) => (
                <li key={i} className={l.who}>
                  <b>{l.who === 'host' ? 'You' : l.name || 'Them'}:</b> {l.text}
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      ) : null}

      {(row?.transcript?.length ?? 0) >= 4 ? (
        <section className="wd-cp-review">
          <CallReview roomName={roomName} />
        </section>
      ) : null}

      {big ? (
        <div className="wd-cp-big" role="dialog" aria-label="Preview">
          <div className="wd-cp-big-bar">
            <span>Preview · share this tab, or copy the link into the chat</span>
            <a className="wd-btn wd-btn-ghost" href={`/preview/${big}`} target="_blank" rel="noopener noreferrer">
              NEW TAB ↗
            </a>
            <button className="wd-btn wd-btn-pink" onClick={() => setBig(null)}>
              Close
            </button>
          </div>
          <iframe src={`/preview/${big}`} sandbox="" title="Preview full size" />
        </div>
      ) : null}
      <form className="wd-cp-scan wd-cp-site" onSubmit={scan}>
        <input
          className="wd-input"
          placeholder={row?.website ? 'Scan a different site…' : 'Their website, to scan it now'}
          value={site}
          onChange={(e) => setSite(e.target.value)}
        />
        <button className="wd-btn wd-btn-pink" disabled={busy} type="submit">
          Scan
        </button>
      </form>
      <CoachChat
        roomName={roomName}
        onQuote={(quote) => setRow((cur) => (cur ? { ...cur, quote } : cur))}
        undo={async () => {
          const r = await fetch('/api/quote', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ room: roomName, action: 'undo' }),
          });
          const d = await r.json().catch(() => null);
          if (d?.quote) setRow((cur) => (cur ? { ...cur, quote: d.quote } : cur));
          return Boolean(d?.quote);
        }}
      />
    </aside>
  );
}

const money = (n: number) => `${n < 0 ? '−' : ''}$${Math.abs(Math.round(n)).toLocaleString('en-CA')}`;

/** Josh's read: what he's thinking going in (auto-prep). */
function ReadPanel({ read }: { read: Read }) {
  return (
    <section className="wd-cp-read">
      <h4>Your read</h4>
      {read.first_impression ? <p className="wd-cp-p">{read.first_impression}</p> : null}
      {read.vibe ? <p className="wd-cp-dim">Vibe: {read.vibe}</p> : null}
      {read.logo ? <p className="wd-cp-dim">Logo: {read.logo}</p> : null}
      {read.broken?.length ? (
        <>
          <h5>Broken</h5>
          <ul className="wd-cp-list">
            {read.broken.map((x, i) => (
              <li key={i}>{x}</li>
            ))}
          </ul>
        </>
      ) : null}
      {read.fix?.length ? (
        <>
          <h5>We&apos;d fix</h5>
          <ul className="wd-cp-list">
            {read.fix.map((x, i) => (
              <li key={i}>{x}</li>
            ))}
          </ul>
        </>
      ) : null}
      {read.talking_points?.length ? (
        <>
          <h5>Bring up</h5>
          <ul className="wd-cp-list">
            {read.talking_points.map((x, i) => (
              <li key={i}>{x}</li>
            ))}
          </ul>
        </>
      ) : null}
    </section>
  );
}

/** The rough quote: prices from the launch sale, care plans and the rate table, never made up. */
function QuotePanel({ quote, act }: { quote: Quote; act: (action: 'accept' | 'dismiss' | 'undo', id?: string) => Promise<void> }) {
  const [busy, setBusy] = React.useState(false);
  const go = (action: 'accept' | 'dismiss' | 'undo', id?: string) => {
    if (busy) return;
    setBusy(true);
    void act(action, id).finally(() => setBusy(false));
  };
  const waiting = (quote.suggestions ?? []).filter((x) => x.status === 'pending');
  const signed = (n: number, monthly: boolean) => `${n < 0 ? '−' : '+'}${money(Math.abs(n))}${monthly ? '/mo' : ''}`;
  return (
    <section className="wd-cp-quote">
      {waiting.length ? (
        <div className="wd-cp-sugg">
          <h5>They just said · change the quote?</h5>
          {waiting.map((x) => (
            <div key={x.id} className="wd-cp-sugg-row">
              <span>
                <strong>
                  {x.op === 'remove' ? 'Remove' : x.op === 'qty' ? 'Make it' : 'Add'} {x.name}
                  {x.qty > 1 ? ` × ${x.qty}` : ''}
                </strong>{' '}
                <span className="wd-cp-dim">{signed(x.delta, x.monthly)}</span>
                {x.why ? <span className="wd-cp-dim"> · {x.why}</span> : null}
              </span>
              <button type="button" disabled={busy} onClick={() => go('accept', x.id)}>
                Accept
              </button>
              <button type="button" disabled={busy} className="ghost" aria-label="Dismiss" onClick={() => go('dismiss', x.id)}>
                ✕
              </button>
            </div>
          ))}
        </div>
      ) : null}
      <h4>Rough quote{quote.sale?.on ? ` · Launch prices to ${quote.sale.ends ?? ''}` : ''}</h4>
      <table>
        <tbody>
          {quote.lines.map((l) => (
            <tr key={l.key} title={l.why || undefined}>
              <td>
                {l.name}
                {l.qty > 1 ? ` × ${l.qty}` : ''}
              </td>
              <td>
                {l.from ? 'from ' : ''}
                {money(l.amount)}
                {l.monthly ? '/mo' : ''}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td>{quote.from ? 'Starting at' : 'Total'}</td>
            <td>
              {money(quote.oneTime)}
              {quote.monthly ? ` + ${money(quote.monthly)}/mo` : ''}
            </td>
          </tr>
        </tfoot>
      </table>
      {quote.assumptions?.length ? <p className="wd-cp-dim">Assumes: {quote.assumptions.join(' · ')}</p> : null}
      {quote.history?.length ? (
        <button type="button" className="wd-cp-undo" disabled={busy} onClick={() => go('undo')}>
          Undo last change
        </button>
      ) : null}
      <p className="wd-cp-dim">The client only sees this when you press Quote, and only what you accepted.</p>
    </section>
  );
}
