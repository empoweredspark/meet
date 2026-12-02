'use client';

// "How did I do?" (3 Dec 2026). Josh only. Claude reads the call's transcript + brief on wireddiff.ca and scores it.

import React from 'react';

type Review = {
  score: number;
  headline: string;
  wentWell: string[];
  missed: string[];
  objections: { said: string; handled: 'well' | 'ok' | 'missed'; better: string }[];
  tryNext: string[];
};

const WHY: Record<string, string> = {
  no_call: 'Nothing was saved for this call yet.',
  too_short: 'Not enough talk to review yet. Say a few more things first.',
  ai_unavailable: 'The review isn’t available right now (AI on wireddiff.ca needs AI Gateway credit or an Anthropic key).',
  off: 'Call notes are switched off on this server.',
};

export function CallReview({ roomName, auto }: { roomName: string; auto?: boolean }) {
  const [busy, setBusy] = React.useState(false);
  const [review, setReview] = React.useState<Review | null>(null);
  const [error, setError] = React.useState('');

  const run = React.useCallback(async () => {
    setBusy(true);
    setError('');
    try {
      const r = await fetch('/api/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ room: roomName }),
      });
      const d = await r.json().catch(() => null);
      if (d?.ok && d.review) setReview(d.review);
      else setError(WHY[d?.reason] ?? 'Could not get a review. Try again.');
    } catch {
      setError('Could not get a review. Try again.');
    } finally {
      setBusy(false);
    }
  }, [roomName]);

  React.useEffect(() => {
    if (auto) run();
  }, [auto, run]);

  return (
    <div className="wd-review">
      {!review ? (
        <button type="button" className="wd-btn wd-btn-pink" onClick={run} disabled={busy}>
          {busy ? 'SCORING YOUR CALL…' : 'HOW DID I DO?'} <span aria-hidden>→</span>
        </button>
      ) : null}
      {error ? <p className="wd-hint">{error}</p> : null}
      {review ? (
        <div className="wd-review-card">
          <div className="wd-review-top">
            <div className={`wd-cp-score ${review.score >= 8 ? 'ok' : review.score >= 5 ? 'mid' : 'low'}`}>
              <b>{review.score}</b>
              <small>/10</small>
            </div>
            <p className="wd-review-head">{review.headline}</p>
          </div>
          <Block title="WENT WELL" items={review.wentWell} />
          <Block title="MISSED OPENINGS" items={review.missed} />
          {review.objections.length ? (
            <section>
              <h4 className="wd-cp-h">OBJECTIONS</h4>
              <ul className="wd-review-list">
                {review.objections.map((o, i) => (
                  <li key={i}>
                    <span className={`wd-review-pill ${o.handled}`}>{o.handled.toUpperCase()}</span> “{o.said}”
                    {o.better ? <em>Try: {o.better}</em> : null}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          <Block title="3 THINGS TO TRY NEXT TIME" items={review.tryNext} ordered />
          <button type="button" className="wd-btn wd-btn-ghost" onClick={run} disabled={busy}>
            {busy ? 'SCORING…' : 'SCORE AGAIN'}
          </button>
        </div>
      ) : null}
    </div>
  );
}

function Block({ title, items, ordered }: { title: string; items: string[]; ordered?: boolean }) {
  if (!items.length) return null;
  const L = ordered ? 'ol' : 'ul';
  return (
    <section>
      <h4 className="wd-cp-h">{title}</h4>
      <L className="wd-review-list">
        {items.map((t, i) => (
          <li key={i}>{t}</li>
        ))}
      </L>
    </section>
  );
}
