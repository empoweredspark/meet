import { describe, expect, it } from 'vitest';
import {
  addPen,
  apply,
  faceBox,
  FACE_REST,
  fit,
  onPage,
  readCmd,
  readDraw,
  readInk,
  inkWidth,
  readPoints,
  START,
  type Stage,
} from './stage-core';

const page = { title: 'Home', url: 'https://bellahair.ca/' };
const PINK = { color: 'pink', size: 4 } as const;
const run = (s: Stage, ...cs: unknown[]) => cs.reduce<Stage>((a, c) => apply(a, readCmd(c)!), s);

describe('commands', () => {
  it('refuses nonsense and private addresses', () => {
    for (const bad of [
      null,
      5,
      {},
      { do: 'rm' },
      { do: 'face' },
      { do: 'face', to: 'x' },
      { do: 'show', page: { url: 'http://192.168.0.1' } },
      { do: 'show', page: { url: 'javascript:alert(1)' } },
      { do: 'show' },
    ])
      expect(readCmd(bad)).toBeNull();
    expect(readCmd({ do: 'face', to: 9 })).toEqual({ do: 'face', to: 1 });
  });
  it('shows a page with Josh small in the corner', () => {
    const s = run({ ...START, face: 1 }, { do: 'show', page });
    expect([s.scene, s.face, s.page?.url]).toEqual(['site', FACE_REST, page.url]);
  });
  it('turns the knob in and out and stops at the ends', () => {
    expect(run(START, { do: 'face-by', ticks: 2 }).face).toBeCloseTo(FACE_REST + 0.12);
    expect(run(START, { do: 'face-by', ticks: -20 }).face).toBe(0);
    expect(run(START, { do: 'face-by', ticks: 20 }).face).toBe(1);
    expect(run(START, { do: 'face-swap' }).face).toBe(1);
    expect(run(START, { do: 'face-swap' }, { do: 'face-swap' }).face).toBe(FACE_REST);
  });
  it('be right back goes back to where it was', () => {
    const s = { ...run(START, { do: 'show', page }), via: 'cloud' as const };
    expect(run(s, { do: 'brb' }).scene).toBe('brb');
    expect(run(s, { do: 'brb' }, { do: 'brb' }).scene).toBe('site');
    expect(run(START, { do: 'brb' }, { do: 'brb' }).scene).toBe('camera');
    expect(run(START, { do: 'brb', on: true }, { do: 'brb', on: true }).scene).toBe('brb');
    expect(run(START, { do: 'brb', on: false }).scene).toBe('camera');
    expect(readCmd({ do: 'brb', on: true })).toEqual({ do: 'brb', on: true });
    expect(readCmd({ do: 'brb', on: 'x' })).toEqual({ do: 'brb' });
  });
  it('wipes the pen when the page moves under it', () => {
    const s = run(START, { do: 'show', page });
    for (const c of [
      { do: 'show', page },
      { do: 'scroll', ticks: 1 },
      { do: 'clear' },
      { do: 'tall' },
      { do: 'camera' },
    ])
      expect(run(s, c).wipe).toBe(s.wipe + 1);
  });
  it('has nothing to show without a page or a quote', () => {
    for (const c of ['site', 'quote', 'pen']) expect(run(START, { do: c })).toEqual(START);
  });
});

describe('the same spot on every screen', () => {
  it('a tap on a phone lands on the same part of the page on a monitor', () => {
    const shape = { w: 1280, h: 720 };
    const phone = fit(shape, { w: 390, h: 600 });
    const monitor = fit(shape, { w: 1500, h: 700 });
    const spot = onPage({ x: phone.x + phone.w * 0.25, y: phone.y + phone.h * 0.8 }, phone)!;
    expect(spot).toEqual([0.25, 0.8]);
    expect(monitor.x + spot[0] * monitor.w).toBeCloseTo(monitor.x + monitor.w / 4);
  });
  it('ignores taps beside the page', () =>
    expect(onPage({ x: 5, y: 5 }, fit({ w: 16, h: 9 }, { w: 390, h: 600 }))).toBeNull());
});

describe('faceBox', () => {
  const st = { w: 1600, h: 900 };
  it('fills the stage, sits in the corner, or is off the edge', () => {
    expect(faceBox(1, 'br', st)).toEqual({ x: 0, y: 0, w: 1600, h: 900 });
    const b = faceBox(FACE_REST, 'br', st);
    expect(b.x + b.w).toBeLessThan(1600);
    expect(b.y + b.h).toBeLessThan(900);
    expect(faceBox(0, 'br', st).x).toBeGreaterThanOrEqual(1600);
    const l = faceBox(0, 'tl', st);
    expect(l.x + l.w).toBeLessThanOrEqual(0);
  });
});

describe('pen', () => {
  it('joins up pieces of the same line and drops junk', () => {
    let s = addPen([], { id: 'a', pts: [[0, 0]], ink: PINK });
    s = addPen(s, { id: 'a', pts: [[1, 1]], ink: { color: 'blue', size: 9 } });
    s = addPen(s, { id: 'b', pts: [[0.5, 0.5]], ink: { color: 'blue', size: 9 } });
    expect(s.map((x) => x.pts.length)).toEqual([2, 1]);
    // A line keeps the colour it started with.
    expect(s.map((x) => x.ink.color)).toEqual(['pink', 'blue']);
    expect(readPoints([[0.1, 2], ['x', 1], null, [NaN, 0]])).toEqual([[0.1, 1]]);
  });

  it('pen colour and thickness', () => {
    expect(run(START, { do: 'ink', color: 'green' }).ink).toEqual({ color: 'green', size: 4 });
    expect(run(START, { do: 'ink', size: 99 }).ink).toEqual({ color: 'pink', size: 10 });
    for (const bad of [{ do: 'ink' }, { do: 'ink', color: 'orange' }, { do: 'ink', size: 'x' }])
      expect(readCmd(bad)).toBeNull();
    expect(readInk({ color: 'nope', size: NaN })).toEqual(PINK);
    expect(inkWidth(10, 1200)).toBeGreaterThan(inkWidth(1, 1200) * 4);
  });

  it('takes a line from the desk panel, and nothing dodgy', () => {
    expect(
      readDraw({
        do: 'draw',
        id: 'a1',
        pts: [
          [0.1, 0.2],
          [5, -1],
        ],
        ink: { color: 'blue', size: 3 },
      }),
    ).toEqual({
      id: 'a1',
      pts: [
        [0.1, 0.2],
        [1, 0],
      ],
      ink: { color: 'blue', size: 3 },
    });
    for (const bad of [
      { do: 'draw', id: 'a', pts: [] },
      { do: 'draw', id: '<b>', pts: [[0, 0]] },
      { do: 'draw', pts: [[0, 0]] },
      { do: 'ink' },
      null,
    ])
      expect(readDraw(bad)).toBeNull();
    // It isn't an ordinary command, so it can't slip through as one.
    expect(readCmd({ do: 'draw', id: 'a', pts: [[0, 0]] })).toBeNull();
  });
});
