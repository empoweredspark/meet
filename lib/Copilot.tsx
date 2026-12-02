'use client';

// Josh's copilot (2 Dec 2026). Only shows for the host (cookie from /host?key=...). The person on the other end never
// sees it: the brief is only returned to the host by /api/brief.
//
// When the guest joins with their website (or books "call me within the hour" on wireddiff.ca/book), the site scans
// it and Claude writes this cheat sheet: the opener, what to fix and what to say about it, questions to ask, the pitch.
// Questions can be ticked off as you go. Josh can also type a website in to scan it himself.

import React from 'react';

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
type Row = {
  status: 'pending' | 'ready' | 'failed' | 'no_site';
  name?: string | null;
  business?: string | null;
  website?: string | null;
  score?: { score?: number; grade?: string; loadTime?: string | null; platform?: string | null } | null;
  brief?: Brief | null;
  error?: string | null;
  booking?: { phone?: string; email?: string; asap?: boolean } | null;
};

export function Copilot({ roomName }: { roomName: string }) {
  const [open, setOpen] = React.useState(true);
  const [row, setRow] = React.useState<Row | null>(null);
  const [site, setSite] = React.useState('');
  const [asked, setAsked] = React.useState<Record<number, boolean>>({});
  const [said, setSaid] = React.useState<Record<number, boolean>>({});
  const [busy, setBusy] = React.useState(false);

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
    const fast = row?.status === 'pending' || !row;
    const t = setInterval(load, fast ? 4000 : 15000);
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
  const score = row?.score?.score;

  if (!open) {
    return (
      <button className="wd-cp-tab" onClick={() => setOpen(true)} aria-label="Open copilot">
        COPILOT
        {row?.status === 'ready' ? <i /> : null}
      </button>
    );
  }

  return (
    <aside className="wd-cp" aria-label="Josh's copilot">
      <header className="wd-cp-head">
        <p className="wd-prompt">
          <b>$</b> copilot <span>→</span> only you see this
        </p>
        <button className="wd-cp-x" onClick={() => setOpen(false)} aria-label="Hide copilot">
          ✕
        </button>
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
        </div>
        {typeof score === 'number' ? (
          <div className={`wd-cp-score ${score >= 70 ? 'ok' : score >= 50 ? 'mid' : 'low'}`}>
            <b>{score}</b>
            <small>{row?.score?.grade}</small>
          </div>
        ) : null}
      </div>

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
              <h4>OPEN WITH</h4>
              <p className="wd-cp-say">“{b.opener}”</p>
            </section>
          ) : null}

          {b.fixes?.length ? (
            <section>
              <h4>WHAT TO FIX · TAP WHEN SAID</h4>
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
              <h4>ASK · TAP WHEN ASKED</h4>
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
              <h4>NEXT STEP TO OFFER</h4>
              <p className="wd-cp-p">{b.pitch}</p>
            </section>
          ) : null}

          {b.watch?.length ? (
            <section>
              <h4>HEADS UP</h4>
              <ul className="wd-cp-list wd-cp-watch">
                {b.watch.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      ) : null}

      <form className="wd-cp-scan" onSubmit={scan}>
        <input
          className="wd-input"
          placeholder={row?.website ? 'Scan a different site…' : 'Their website, to scan it now'}
          value={site}
          onChange={(e) => setSite(e.target.value)}
        />
        <button className="wd-btn wd-btn-pink" disabled={busy} type="submit">
          SCAN
        </button>
      </form>
    </aside>
  );
}
