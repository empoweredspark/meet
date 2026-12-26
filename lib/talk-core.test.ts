import { describe, expect, it } from 'vitest';
import { freshTalk, tick } from './talk-core';

const play = (secs: number, who: (s: number) => [boolean, boolean]) => {
  const t = freshTalk();
  const out: [number, string][] = [];
  for (let i = 0; i < secs * 4; i++) {
    const [me, them] = who(i / 4);
    const n = tick(t, i * 250, 250, me, them);
    if (n) out.push([Math.round(i / 4), n]);
  }
  return out;
};

describe('talk nudges', () => {
  it('speaks up after a minute straight, and not again right away', () => {
    const n = play(90, () => [true, false]);
    expect(n).toHaveLength(1);
    expect(n[0][0]).toBe(60);
  });
  it('short breaths are still one stretch; a real pause is not', () => {
    expect(play(70, (s) => [s % 10 > 1, false])).toHaveLength(1);
    expect(play(70, (s) => [s % 20 > 4, false])).toHaveLength(0);
  });
  it('says let them talk when Josh hogs the last few minutes', () => {
    expect(play(200, (s) => [s % 40 < 30, s % 40 > 34]).map((x) => x[1])).toContain(
      'Let them talk.',
    );
  });
  it('stays quiet in a normal back and forth', () => {
    expect(play(400, (s) => [s % 30 < 14, s % 30 >= 14])).toEqual([]);
  });
});
