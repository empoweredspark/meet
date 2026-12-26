'use client';

// Josh signs this browser in, once per device (laptop, Mac mini, phone). call.wireddiff.ca/host
import Link from 'next/link';
import React from 'react';
import { Wires } from '@/lib/Wires';

export default function HostPage() {
  const [host, setHost] = React.useState<boolean | null>(null);
  const [password, setPassword] = React.useState('');
  const [error, setError] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => {
    // An old sign-in link with the password in it: take it out of the address bar and history.
    if (window.location.search) window.history.replaceState(null, '', '/host');
    fetch('/api/host', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => setHost(Boolean(d?.host)))
      .catch(() => setHost(false));
  }, []);
  const go = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const r = await fetch('/api/host', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    }).catch(() => null);
    setBusy(false);
    if (r?.ok) window.location.assign('/');
    else
      setError(
        r?.status === 429
          ? 'Too many tries. Wait 15 minutes.'
          : r?.status === 401
            ? "That's not it. It's your host password, in your password manager."
            : "That didn't go through. Try again.",
      );
  };
  return (
    <main className="wd-home">
      <Wires />
      <section className="wd-card">
        <p className="wd-prompt">
          <b>$</b> call <span>→</span> host
        </p>
        <h1 className="wd-h1">
          HEY, <span className="wd-sticker">JOSH.</span>
        </h1>
        {host ? (
          <div className="wd-form">
            <p className="wd-sub">This browser is signed in.</p>
            <Link className="wd-btn wd-btn-pink" href="/" style={{ textDecoration: 'none' }}>
              MY CALLS
            </Link>
            <Link className="wd-btn wd-btn-ghost" href="/remote" style={{ textDecoration: 'none' }}>
              PHONE REMOTE
            </Link>
            <button
              className="wd-btn wd-btn-ghost"
              onClick={() => fetch('/api/host', { method: 'DELETE' }).then(() => setHost(false))}
            >
              SIGN OUT
            </button>
          </div>
        ) : host === false ? (
          <form className="wd-form" onSubmit={go}>
            <p className="wd-sub">
              Sign this browser in once. Your buttons, notes and call passwords show up after that.
            </p>
            <input
              type="text"
              name="username"
              autoComplete="username"
              value="josh"
              readOnly
              hidden
            />
            <input
              className="wd-input"
              type="password"
              autoComplete="current-password"
              placeholder="Host password"
              aria-label="Host password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {error ? (
              <p className="wd-sheet-err" role="alert">
                {error}
              </p>
            ) : null}
            <button className="wd-btn wd-btn-pink" disabled={busy || !password}>
              SIGN IN
            </button>
          </form>
        ) : null}
      </section>
    </main>
  );
}
