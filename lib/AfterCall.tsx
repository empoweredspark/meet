'use client';

// "After the call" (3 Dec 2026). Josh only, on the end screen of a real (not practice) call. wireddiff.ca writes a
// recap from the call (who they are, what they need, the stage, the next step); Josh checks it here and taps
// Save to CRM, Set up their portal, Not a fit or Dismiss. Nothing is emailed, texted or sent to them from here.
// The same card is at the top of HQ Today in the Wired Different app.

import React from 'react';

type Field = 'name' | 'business' | 'email' | 'phone' | 'address' | 'website' | 'role';
type Detail = {
  value: string;
  confidence: 'high' | 'medium' | 'low';
  source: 'booking' | 'call' | 'website' | 'join';
};
type Match = {
  num: number;
  business_name: string;
  status: string;
  via: string;
  sure: boolean;
  not_interested: boolean;
  url: string;
} | null;
type Card = {
  room: string;
  status: 'pending' | 'draft' | 'saved' | 'not_a_fit' | 'dismissed' | 'failed';
  recap: {
    contact: Partial<Record<Field, Detail>>;
    recap: { summary: string } & Record<ListKey, string[]>;
    stage: string;
    next_step: string;
    follow_up: string;
  } | null;
  match: Match;
  portal_site_id: string | null;
  // The final quote from the call: only what Josh accepted (neiszner.app step 5b). Save to CRM puts it in the note.
  quote?: {
    lines: { key: string; name: string; qty: number; amount: number; monthly: boolean; from: boolean }[];
    oneTime: number;
    monthly: number;
    from: boolean;
  } | null;
};

const dollars = (n: number) => `$${Math.round(n).toLocaleString('en-CA')}`;

const FIELDS: [Field, string][] = [
  ['name', 'NAME'],
  ['business', 'BUSINESS'],
  ['email', 'EMAIL'],
  ['phone', 'PHONE'],
  ['website', 'WEBSITE'],
  ['role', 'ROLE'],
  ['address', 'ADDRESS'],
];
const STAGES: [string, string][] = [
  ['new', 'New'],
  ['qualified', 'Qualified'],
  ['contacted', 'Contacted'],
  ['replied', 'Replied'],
  ['meeting', 'Meeting'],
  ['proposal', 'Proposal'],
  ['won', 'Won'],
  ['lost', 'Lost'],
  ['not_a_fit', 'Not a fit'],
];
type ListKey = 'needs' | 'pain_points' | 'budget_hints' | 'objections' | 'promises_made';
const LISTS: [ListKey, string][] = [
  ['needs', 'NEEDS'],
  ['pain_points', 'PAIN POINTS'],
  ['budget_hints', 'BUDGET HINTS'],
  ['objections', 'OBJECTIONS'],
  ['promises_made', 'YOU PROMISED'],
];
const FROM: Record<Detail['source'], string> = {
  booking: 'from their booking',
  call: 'heard on the call',
  website: 'from their site',
  join: 'from the join form',
};
const WHY: Record<string, string> = {
  not_interested:
    'That lead is marked not interested in the CRM, so nothing was changed. Open it to switch it back on first.',
  practice: 'Practice calls never go into the CRM.',
  handled: 'This call was already handled.',
  stage: 'Pick a stage first.',
  name: 'Add their business or name first.',
  off: 'Call notes are switched off on this server.',
};

export function AfterCall({ roomName }: { roomName: string }) {
  const [card, setCard] = React.useState<Card | null>(null);
  const [state, setState] = React.useState<'loading' | 'waiting' | 'ready' | 'none' | 'error'>(
    'loading',
  );
  const [vals, setVals] = React.useState<Partial<Record<Field, string>>>({});
  const [stage, setStage] = React.useState('meeting');
  const [next, setNext] = React.useState('');
  const [follow, setFollow] = React.useState('');
  const [match, setMatch] = React.useState<Match>(null);
  const [lead, setLead] = React.useState<'' | 'new' | string>('');
  const [busy, setBusy] = React.useState('');
  const [msg, setMsg] = React.useState('');
  const [saved, setSaved] = React.useState<{
    num: number;
    business_name: string;
    url: string;
    created: boolean;
  } | null>(null);
  const [portal, setPortal] = React.useState<{
    url: string;
    created: boolean;
    member: boolean;
  } | null>(null);
  const [gone, setGone] = React.useState('');

  const fill = React.useCallback((c: Card) => {
    setCard(c);
    if (!c.recap) return;
    setVals(Object.fromEntries(FIELDS.map(([f]) => [f, c.recap?.contact[f]?.value ?? ''])));
    setStage(c.recap.stage || 'meeting');
    setNext(c.recap.next_step || '');
    setFollow(c.recap.follow_up || '');
    setMatch(c.match);
  }, []);

  // Ask for the recap, then check every 4 seconds until it's written (up to ~3 minutes).
  React.useEffect(() => {
    let stop = false;
    let tries = 0;
    const poll = async () => {
      if (stop) return;
      tries += 1;
      try {
        const r = await fetch(`/api/recap?room=${encodeURIComponent(roomName)}`, {
          cache: 'no-store',
        });
        const d = await r.json().catch(() => null);
        if (d?.ok && d.recap) {
          const c = d.recap as Card;
          if (c.status === 'pending' && tries < 45) {
            setState('waiting');
            setTimeout(poll, 4000);
            return;
          }
          fill(c);
          setState('ready');
          return;
        }
        if (r.status === 404 && tries < 45) {
          setState('waiting');
          setTimeout(poll, 4000);
          return;
        }
        setState(r.status === 404 ? 'none' : 'error');
      } catch {
        setState('error');
      }
    };
    fetch('/api/recap', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ room: roomName }),
    })
      .catch(() => null)
      .finally(() => setTimeout(poll, 2500));
    return () => {
      stop = true;
    };
  }, [roomName, fill]);

  const rematch = async () => {
    const r = await fetch('/api/recap/match', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contact: {
          email: vals.email,
          phone: vals.phone,
          website: vals.website,
          business: vals.business,
        },
      }),
    }).catch(() => null);
    const d = await r?.json().catch(() => null);
    if (d?.ok) {
      setMatch(d.match ?? null);
      setLead('');
    }
  };

  const act = async (action: 'save' | 'portal' | 'not_fit' | 'dismiss') => {
    setBusy(action);
    setMsg('');
    const edits = {
      contact: vals,
      stage,
      next_step: next,
      follow_up: follow,
      ...(lead ? { lead } : {}),
    };
    try {
      const r = await fetch('/api/recap/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ room: roomName, action, edits }),
      });
      const d = await r.json().catch(() => null);
      if (!d?.ok) {
        setMsg(WHY[d?.reason] ?? 'That didn’t work. Try again.');
        return;
      }
      if (action === 'save') setSaved(d);
      if (action === 'portal') setPortal(d);
      if (action === 'not_fit')
        setGone(`Marked not a fit in the CRM (#${d.num}). No more follow-ups.`);
      if (action === 'dismiss') setGone('Dismissed. Nothing was saved.');
    } catch {
      setMsg('That didn’t work. Try again.');
    } finally {
      setBusy('');
    }
  };

  const retry = async () => {
    setState('waiting');
    await fetch('/api/recap', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ room: roomName, force: true }),
    }).catch(() => null);
    setTimeout(() => window.location.reload(), 30000);
  };

  if (state === 'loading' || state === 'none') return null;
  if (state === 'waiting')
    return (
      <div className="wd-after">
        <p className="wd-cp-h">AFTER THE CALL</p>
        <p className="wd-hint">Writing the recap from what was said… about 30 seconds.</p>
      </div>
    );
  if (state === 'error' || !card)
    return (
      <div className="wd-after">
        <p className="wd-hint">
          The recap isn’t available right now. It’ll be waiting in HQ Today.
        </p>
      </div>
    );
  if (card.status === 'failed' || !card.recap)
    return (
      <div className="wd-after">
        <p className="wd-cp-h">AFTER THE CALL</p>
        <p className="wd-hint">
          Couldn’t write the recap (AI on wireddiff.ca needs AI Gateway credit or an Anthropic key).
        </p>
        <button type="button" className="wd-btn wd-btn-ghost" onClick={retry}>
          TRY AGAIN
        </button>
      </div>
    );
  if (gone || ['not_a_fit', 'dismissed'].includes(card.status))
    return (
      <div className="wd-after">
        <p className="wd-hint">{gone || 'This call was already handled.'}</p>
      </div>
    );

  const r = card.recap;
  const done =
    saved ??
    (card.status === 'saved' && card.match
      ? {
          num: card.match.num,
          business_name: card.match.business_name,
          url: card.match.url,
          created: false,
        }
      : null);
  const useMatch = match && (match.sure || lead === `#${match.num}`) && lead !== 'new';

  return (
    <div className="wd-after wd-review-card">
      <div className="wd-after-top">
        <p className="wd-cp-h">AFTER THE CALL</p>
        {done ? (
          <a className="wd-after-match ok" href={done.url} target="_blank" rel="noreferrer">
            {done.created ? 'NEW LEAD' : 'SAVED TO'} #{done.num} {done.business_name.toUpperCase()}{' '}
            <span aria-hidden>↗</span>
          </a>
        ) : match && match.not_interested ? (
          <span className="wd-after-match warn">
            #{match.num} {match.business_name.toUpperCase()} · NOT INTERESTED
          </span>
        ) : useMatch && match ? (
          <a className="wd-after-match" href={match.url} target="_blank" rel="noreferrer">
            MATCHES #{match.num} {match.business_name.toUpperCase()} <span aria-hidden>↗</span>
          </a>
        ) : (
          <span className="wd-after-match">NEW LEAD</span>
        )}
      </div>
      {!done && match && !match.sure && !match.not_interested ? (
        <p className="wd-after-maybe">
          Maybe #{match.num} {match.business_name}?{' '}
          <button
            type="button"
            className={lead === `#${match.num}` ? 'on' : ''}
            onClick={() => setLead(`#${match.num}`)}
          >
            Same business
          </button>{' '}
          <button
            type="button"
            className={lead !== `#${match.num}` ? 'on' : ''}
            onClick={() => setLead('new')}
          >
            New lead
          </button>
        </p>
      ) : null}

      {r.recap.summary ? <p className="wd-review-head">{r.recap.summary}</p> : null}
      {LISTS.map(([k, label]) =>
        r.recap[k]?.length ? (
          <section key={k}>
            <h4 className="wd-cp-h">{label}</h4>
            <ul className="wd-review-list">
              {r.recap[k].map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          </section>
        ) : null,
      )}

      {card.quote?.lines.length ? (
        <section>
          <h4 className="wd-cp-h">QUOTE FROM THE CALL · SAVE TO CRM KEEPS IT, YOU SEND IT</h4>
          <ul className="wd-review-list">
            {card.quote.lines.map((l) => (
              <li key={l.key}>
                {l.name}
                {l.qty > 1 ? ` × ${l.qty}` : ''}: {l.from ? 'from ' : ''}
                {dollars(l.amount)}
                {l.monthly ? '/mo' : ''}
              </li>
            ))}
          </ul>
          <p className="wd-cp-dim">
            {card.quote.from ? 'Starting at' : 'Total'} {dollars(card.quote.oneTime)}
            {card.quote.monthly ? ` + ${dollars(card.quote.monthly)}/mo` : ''}
          </p>
        </section>
      ) : null}

      <h4 className="wd-cp-h">THEIR DETAILS · CHECK THE YELLOW ONES</h4>
      <div className="wd-after-grid">
        {FIELDS.map(([f, label]) => {
          const d = r.contact[f];
          const check = !!vals[f] && d?.confidence !== 'high' && vals[f] === d?.value;
          return (
            <label key={f} className={`wd-after-field${check ? ' check' : ''}`}>
              <span>
                {label}
                {d ? <em>{check ? `CHECK · ${FROM[d.source]}` : FROM[d.source]}</em> : null}
              </span>
              <input
                className="wd-input"
                value={vals[f] ?? ''}
                onChange={(e) => setVals((v) => ({ ...v, [f]: e.target.value }))}
                onBlur={() =>
                  ['email', 'phone', 'website', 'business'].includes(f) ? rematch() : null
                }
                type={f === 'email' ? 'email' : f === 'phone' ? 'tel' : 'text'}
              />
            </label>
          );
        })}
      </div>

      <div className="wd-after-grid">
        <label className="wd-after-field">
          <span>STAGE</span>
          <select className="wd-input" value={stage} onChange={(e) => setStage(e.target.value)}>
            {STAGES.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <label className="wd-after-field">
          <span>FOLLOW UP BY</span>
          <input
            className="wd-input"
            type="date"
            value={follow}
            onChange={(e) => setFollow(e.target.value)}
          />
        </label>
        <label className="wd-after-field wide">
          <span>NEXT STEP</span>
          <input className="wd-input" value={next} onChange={(e) => setNext(e.target.value)} />
        </label>
      </div>

      {msg ? <p className="wd-hint">{msg}</p> : null}
      {portal ? (
        <p className="wd-hint">
          Portal {portal.created ? 'ready' : 'linked'}:{' '}
          <a href={portal.url} target="_blank" rel="noreferrer">
            open it
          </a>
          . No invite was sent
          {portal.member ? '; their login is set up for when you invite them' : ''}.
        </p>
      ) : null}
      <div className="wd-row" style={{ flexWrap: 'wrap' }}>
        <button
          type="button"
          className="wd-btn wd-btn-pink"
          onClick={() => act('save')}
          disabled={!!busy}
        >
          {busy === 'save' ? 'SAVING…' : done ? 'SAVE CHANGES' : 'SAVE TO CRM'}{' '}
          <span aria-hidden>→</span>
        </button>
        {!portal && !card.portal_site_id ? (
          <button
            type="button"
            className="wd-btn wd-btn-ghost"
            onClick={() => act('portal')}
            disabled={!!busy}
          >
            {busy === 'portal' ? 'SETTING UP…' : 'SET UP THEIR PORTAL'}
          </button>
        ) : null}
        {!done ? (
          <>
            <button
              type="button"
              className="wd-btn wd-btn-ghost"
              onClick={() => act('not_fit')}
              disabled={!!busy}
            >
              NOT A FIT
            </button>
            <button
              type="button"
              className="wd-after-link"
              onClick={() => act('dismiss')}
              disabled={!!busy}
            >
              Dismiss
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
}
