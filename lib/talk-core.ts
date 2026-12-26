// When to nudge Josh about talking too much. Pure rules (tests: lib/talk-core.test.ts). The same numbers the Stream
// Deck's small screen used (empoweredspark/wd-live nudges.json).

export const RULES = {
  rambleMs: 60_000,
  pauseMs: 2_500,
  shareWindowMs: 180_000,
  share: 0.65,
  minTalkMs: 60_000,
  quietMs: 45_000,
};

export type Talk = {
  streakFrom: number | null;
  lastTalk: number;
  log: { at: number; me: number; them: number }[];
  lastNudge: number;
};
export const freshTalk = (): Talk => ({
  streakFrom: null,
  lastTalk: 0,
  log: [],
  lastNudge: -Infinity,
});

/** Call every tick with who's talking. Returns a nudge, or null. */
export function tick(t: Talk, now: number, dt: number, me: boolean, them: boolean): string | null {
  t.log.push({ at: now, me: me ? dt : 0, them: them ? dt : 0 });
  while (t.log.length && now - t.log[0].at > RULES.shareWindowMs) t.log.shift();
  if (me) {
    t.streakFrom ??= now;
    t.lastTalk = now;
  } else if (t.streakFrom !== null && (now - t.lastTalk > RULES.pauseMs || them))
    t.streakFrom = null;
  if (now - t.lastNudge < RULES.quietMs) return null;
  if (t.streakFrom !== null && now - t.streakFrom >= RULES.rambleMs) {
    t.streakFrom = null;
    t.lastNudge = now;
    return "You've been going a minute straight. Pause.";
  }
  const mine = t.log.reduce((a, x) => a + x.me, 0);
  const theirs = t.log.reduce((a, x) => a + x.them, 0);
  if (
    mine + theirs >= RULES.minTalkMs &&
    mine / (mine + theirs) > RULES.share &&
    now - t.log[0].at > RULES.shareWindowMs * 0.9
  ) {
    t.lastNudge = now;
    return 'Let them talk.';
  }
  return null;
}
