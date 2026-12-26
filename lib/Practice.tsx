'use client';

// Practice calls (3 Dec 2026). Josh (host only) picks an AI pretend-client, optionally a real website + business,
// and a difficulty. /api/practice makes the room, sends the agent in and starts the brief; then we jump in.

import React from 'react';
import { createPortal } from 'react-dom';
import { useRemoteParticipants } from '@livekit/components-react';
import { DIFFICULTIES, type Difficulty, PERSONAS, type PersonaId, PRACTICE_ATTR } from './personas';

export function PracticeButton({ small }: { small?: boolean }) {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <button
        type="button"
        className="wd-btn wd-btn-ghost wd-practice-btn"
        style={small ? { padding: '0.55rem 0.9rem', fontSize: '0.75rem' } : undefined}
        onClick={() => setOpen(true)}
      >
        Practice{small ? '' : ' call'} <span aria-hidden>→</span>
      </button>
      {/* Portal: the home card and room bar create stacking contexts that would trap a fixed sheet. */}
      {open ? createPortal(<PracticeSheet onClose={() => setOpen(false)} />, document.body) : null}
    </>
  );
}

export function PracticeSheet({ onClose }: { onClose: () => void }) {
  const [persona, setPersona] = React.useState<PersonaId>('salon');
  const [difficulty, setDifficulty] = React.useState<Difficulty>('normal');
  const [website, setWebsite] = React.useState('');
  const [business, setBusiness] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const start = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const r = await fetch('/api/practice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ persona, difficulty, website, business }),
      });
      const d = await r.json().catch(() => null);
      if (!d?.ok || !d.room) throw new Error(d?.error || 'Could not start the practice call.');
      // A full page load: the room page reads its name from the URL.
      window.location.assign(`/${d.room}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start the practice call.');
      setBusy(false);
    }
  };

  return (
    <div className="wd-sheet-back" onClick={onClose}>
      <form
        className="wd-sheet"
        onClick={(e) => e.stopPropagation()}
        onSubmit={start}
        aria-label="Start a practice call"
      >
        <header className="wd-sheet-head">
          <p className="wd-prompt">Practice with an AI client</p>
          <button type="button" className="wd-cp-x" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </header>
        <h2 className="wd-sheet-h">
          REHEARSE THE <span className="wd-sticker">CALL.</span>
        </h2>
        <p className="wd-sub" style={{ margin: 0 }}>
          An AI plays a small-business owner. Your copilot reacts like it&apos;s a real call. Only
          you can join.
        </p>

        <span className="wd-label">Who are you calling?</span>
        <div className="wd-personas" role="radiogroup">
          {PERSONAS.map((p) => (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={persona === p.id}
              className={`wd-persona${persona === p.id ? ' on' : ''}`}
              onClick={() => setPersona(p.id)}
            >
              <strong>
                {p.name.toUpperCase()} <small>· {p.business.toUpperCase()}</small>
              </strong>
              <span>{p.blurb}</span>
            </button>
          ))}
        </div>

        <span className="wd-label">How hard?</span>
        <div className="wd-seg" role="radiogroup">
          {DIFFICULTIES.map((d) => (
            <button
              key={d.id}
              type="button"
              role="radio"
              aria-checked={difficulty === d.id}
              className={difficulty === d.id ? 'on' : ''}
              onClick={() => setDifficulty(d.id)}
              title={d.hint}
            >
              {d.label}
            </button>
          ))}
        </div>
        <p className="wd-hint" style={{ margin: 0 }}>
          {DIFFICULTIES.find((d) => d.id === difficulty)?.hint}
        </p>

        <span className="wd-label">A real website? (optional)</span>
        <input
          className="wd-input"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          placeholder="e.g. runwayhairdesign.ca"
          inputMode="url"
          autoComplete="off"
        />
        <input
          className="wd-input"
          value={business}
          onChange={(e) => setBusiness(e.target.value)}
          placeholder="Business name (optional)"
          autoComplete="off"
        />
        <p className="wd-hint" style={{ margin: 0 }}>
          With a website, the AI owns that business and your cheat sheet scans it.
        </p>

        {error ? <p className="wd-sheet-err">{error}</p> : null}
        <button type="submit" className="wd-btn wd-btn-pink" disabled={busy}>
          {busy ? 'Calling them in…' : 'Start practice'} <span aria-hidden>→</span>
        </button>
      </form>
    </div>
  );
}

/** Inside the call: a "PRACTICE · AI" chip while the AI client is in the room. */
export function PracticeTag() {
  const people = useRemoteParticipants();
  const ai = people.find((p) => p.isAgent && p.attributes?.[PRACTICE_ATTR] === '1');
  if (!ai) return null;
  const name = (ai.name || 'AI client').replace(/\s*·\s*PRACTICE.*$/i, '');
  return (
    <div className="wd-ai-tag" role="status">
      <b>Practice · AI</b> {name} is an AI pretend-client
    </div>
  );
}
