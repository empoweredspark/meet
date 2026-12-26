'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useState } from 'react';
import { makeRoomName } from '@/lib/brand';
import { Wires } from '@/lib/Wires';
import { PracticeButton } from '@/lib/Practice';
import { copyInvite, useInvite } from '@/lib/Door';

function cleanJoin(input: string): string | null {
  const v = input.trim();
  if (!v) return null;
  try {
    // Accept a full link (call.wireddiff.ca/josh-x-acme-7k2p or /rooms/...) or a bare code.
    const u = new URL(v.includes('://') ? v : `https://x/${v.replace(/^\/+/, '')}`);
    const parts = u.pathname.split('/').filter(Boolean);
    const last = parts[parts.length - 1];
    return last ? last.toLowerCase() : null;
  } catch {
    return null;
  }
}

export default function Page() {
  const router = useRouter();
  const [company, setCompany] = useState('');
  const [room, setRoom] = useState<string | null>(null);
  const [join, setJoin] = useState('');
  const [isHost, setIsHost] = useState(false);
  React.useEffect(() => {
    fetch('/api/host', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => setIsHost(Boolean(d?.host)))
      .catch(() => {});
  }, []);

  const link = room
    ? `${typeof window !== 'undefined' ? window.location.host : 'call.wireddiff.ca'}/${room}`
    : '';

  const invite = useInvite(room ?? '', Boolean(room) && isHost);

  const create = (e: React.FormEvent) => {
    e.preventDefault();
    setRoom(makeRoomName(company));
  };

  const onJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const r = cleanJoin(join);
    if (r) router.push(`/${r}`);
  };

  return (
    <main className="wd-home">
      <Wires />
      <header className="wd-top">
        <a href="https://wireddiff.ca" className="wd-top-logo" aria-label="Wired Different">
          <img src="/brand/wd-icon.png" alt="" width={36} height={36} />
          <span>WIRED DIFFERENT</span>
        </a>
        <span className="wd-pill">
          <i /> CALLS ONLINE
        </span>
      </header>

      <section className="wd-card">
        <p className="wd-prompt">
          <b>$</b> call <span>→</span> wireddiff
        </p>
        <h1 className="wd-h1">
          LET&apos;S <span className="wd-sticker">TALK.</span>
        </h1>
        <p className="wd-sub">
          Video calls with Josh. No downloads, no accounts. Tap the link, say hi.
        </p>

        {isHost ? <Upcoming /> : null}
        {!isHost ? null : !room ? (
          <form onSubmit={create} className="wd-form">
            <label htmlFor="company" className="wd-label">
              WHO&apos;S THIS CALL WITH?
            </label>
            <input
              id="company"
              className="wd-input"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Company or name (optional)"
              autoComplete="off"
            />
            <button type="submit" className="wd-btn wd-btn-pink">
              MAKE MY CALL LINK <span aria-hidden>→</span>
            </button>
          </form>
        ) : (
          <div className="wd-form">
            <span className="wd-label">YOUR CALL LINK</span>
            <div className="wd-link">
              <code>{link}</code>
              <button
                type="button"
                className="wd-btn wd-btn-ghost"
                onClick={() => copyInvite(invite)}
              >
                COPY BOTH
              </button>
            </div>
            <span className="wd-label">PASSWORD FOR THIS CALL</span>
            <p className="wd-pw-big">{invite?.password ?? '…'}</p>
            <p className="wd-hint">
              Send them the link and the password. They wait until you let them in.
            </p>
            <div className="wd-row">
              <button
                type="button"
                className="wd-btn wd-btn-pink"
                onClick={() => router.push(`/${room}`)}
              >
                JUMP IN <span aria-hidden>→</span>
              </button>
              <button type="button" className="wd-btn wd-btn-ghost" onClick={() => setRoom(null)}>
                NEW LINK
              </button>
            </div>
          </div>
        )}

        {isHost ? (
          <div className="wd-form">
            <span className="wd-label">REHEARSE FIRST (ONLY YOU SEE THIS)</span>
            <PracticeButton />
          </div>
        ) : null}

        {isHost ? (
          <div className="wd-divider">
            <span>OR</span>
          </div>
        ) : null}

        <form onSubmit={onJoin} className="wd-form">
          <label htmlFor="join" className="wd-label">
            GOT A LINK FROM JOSH?
          </label>
          <div className="wd-row">
            <input
              id="join"
              className="wd-input"
              value={join}
              onChange={(e) => setJoin(e.target.value)}
              placeholder="Paste it here"
              autoComplete="off"
            />
            <button type="submit" className="wd-btn wd-btn-ghost">
              JOIN
            </button>
          </div>
        </form>
      </section>

      <footer className="wd-foot">
        <span>WIRED DIFFERENT · CALGARY</span>
        <a href="https://wireddiff.ca">wireddiff.ca</a>
        <Link href="/host">{isHost ? 'Signed in' : 'Josh? Sign in'}</Link>
      </footer>
    </main>
  );
}

type Call = { room: string; who: string; startsAt: string | null; password: string };

/** Josh's next booked calls: open one, or copy its link and password together. */
function Upcoming() {
  const [calls, setCalls] = useState<Call[]>([]);
  React.useEffect(() => {
    fetch('/api/upcoming', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => d?.ok && setCalls(d.calls))
      .catch(() => {});
  }, []);
  if (!calls.length) return null;
  return (
    <div className="wd-form wd-next">
      <span className="wd-label">COMING UP</span>
      {calls.map((c) => (
        <div key={c.room} className="wd-next-row">
          <a href={`/${c.room}`}>
            <b>{c.who}</b>
            <small>
              {c.startsAt
                ? new Date(c.startsAt).toLocaleString('en-CA', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                    timeZone: 'America/Edmonton',
                  })
                : 'No time set'}
            </small>
          </a>
          <button
            type="button"
            className="wd-btn wd-btn-ghost wd-btn-s"
            onClick={() =>
              copyInvite({ link: `https://call.wireddiff.ca/${c.room}`, password: c.password })
            }
          >
            COPY INVITE
          </button>
        </div>
      ))}
    </div>
  );
}
