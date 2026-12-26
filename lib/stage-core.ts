// The call's "stage": what the client sees. Josh's call page holds it, and his buttons, phone remote and Stream Deck
// all change it by sending the same small commands. Pure rules, tested in lib/stage-core.test.ts.
import { safeSite } from './waiting-core';

export type Scene = 'camera' | 'site' | 'brb' | 'quote';
export type Corner = 'br' | 'bl' | 'tl' | 'tr';
export type PageRef = { title: string; url: string };
export type QuoteView = {
  lines: { name: string; qty: number; amount: number; monthly: boolean; from: boolean }[];
  oneTime: number;
  monthly: number;
  from: boolean;
};

// Never orange. White and black so there's always one that shows up on their site.
export const INKS = [
  { id: 'pink', hex: '#ff249b' },
  { id: 'blue', hex: '#00dcff' },
  { id: 'green', hex: '#00ff7a' },
  { id: 'yellow', hex: '#fff200' },
  { id: 'red', hex: '#ff2b2b' },
  { id: 'white', hex: '#ffffff' },
  { id: 'black', hex: '#0a0a0b' },
] as const;
export type InkId = (typeof INKS)[number]['id'];
/** size 1 (thin) to 10 (thick). */
export type Ink = { color: InkId; size: number };
export const readInk = (raw: unknown): Ink => {
  const i = raw as Partial<Ink> | null;
  return {
    color: INKS.find((k) => k.id === i?.color)?.id ?? 'pink',
    size:
      typeof i?.size === 'number' && Number.isFinite(i.size)
        ? Math.max(1, Math.min(10, Math.round(i.size)))
        : 4,
  };
};
export const inkHex = (id: InkId) => INKS.find((k) => k.id === id)!.hex;
/** How wide a line is on this screen. It goes by the page's width, so it looks the same to everyone. */
export const inkWidth = (size: number, pageW: number) =>
  Math.max(1.5, pageW * (0.0012 + size * 0.00095));

export type Stage = {
  scene: Scene;
  /** Josh's picture over a page: 0 tucked away, FACE_REST small in the corner, 1 full screen. */
  face: number;
  corner: Corner;
  page: PageRef | null;
  /** How the page gets to the client: the online browser, or a window Josh shares. */
  via: 'cloud' | 'window' | null;
  /** The online browser's viewing address (view only: control needs Josh's token). */
  embed: string | null;
  /** The website at phone size instead of computer size. */
  tall: boolean;
  quote: QuoteView | null;
  pen: boolean;
  /** The pen's colour and thickness for the next line. Lines already drawn keep theirs. */
  ink: Ink;
  /** Goes up whenever the pen marks should be wiped. */
  wipe: number;
};

export const FACE_REST = 0.24;
export const FACE_STEP = 0.06;
export const START: Stage = {
  scene: 'camera',
  face: FACE_REST,
  corner: 'br',
  page: null,
  via: null,
  embed: null,
  tall: false,
  quote: null,
  pen: false,
  ink: { color: 'pink', size: 4 },
  wipe: 0,
};

export type Cmd =
  | {
      do:
        | 'camera'
        | 'site'
        | 'quote'
        | 'corner'
        | 'pen'
        | 'clear'
        | 'tall'
        | 'face-swap'
        | 'top'
        | 'mic'
        | 'hello';
    }
  /** On, off, or (left out) whichever it isn't. */
  | { do: 'brb'; on?: boolean }
  | { do: 'face'; to: number }
  | { do: 'face-by'; ticks: number }
  | { do: 'scroll'; ticks: number }
  | { do: 'ink'; color?: InkId; size?: number }
  | { do: 'show'; page: PageRef };

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
const num = (n: unknown) => (typeof n === 'number' && Number.isFinite(n) ? n : null);
const SIMPLE = [
  'camera',
  'site',
  'quote',
  'corner',
  'pen',
  'clear',
  'tall',
  'face-swap',
  'top',
  'mic',
  'hello',
];

/** A command from the outside, checked. Null when it's nonsense. */
export function readCmd(raw: unknown): Cmd | null {
  const c = raw as Record<string, unknown> | null;
  if (!c || typeof c !== 'object') return null;
  if (SIMPLE.includes(String(c.do))) return { do: c.do } as Cmd;
  if (c.do === 'brb') return typeof c.on === 'boolean' ? { do: 'brb', on: c.on } : { do: 'brb' };
  if (c.do === 'face')
    return num(c.to) === null ? null : { do: 'face', to: clamp01(c.to as number) };
  if (c.do === 'face-by' || c.do === 'scroll')
    return num(c.ticks) === null
      ? null
      : { do: c.do, ticks: Math.max(-20, Math.min(20, c.ticks as number)) };
  if (c.do === 'ink') {
    const color = INKS.find((k) => k.id === c.color)?.id;
    const size = num(c.size) === null ? undefined : readInk({ size: c.size as number }).size;
    return color || size ? { do: 'ink', ...(color && { color }), ...(size && { size }) } : null;
  }
  if (c.do === 'show') {
    const p = c.page as Record<string, unknown> | null;
    const u = safeSite(p?.url);
    return u
      ? {
          do: 'show',
          page: { url: u.toString(), title: String(p?.title || u.hostname).slice(0, 60) },
        }
      : null;
  }
  return null;
}

const CORNERS: Corner[] = ['br', 'bl', 'tl', 'tr'];
const round = (n: number) => Math.round(n * 1000) / 1000;

/** The stage after a command. Things that aren't on the stage (scrolling, the mic) leave it alone. */
export function apply(s: Stage, c: Cmd): Stage {
  switch (c.do) {
    case 'camera':
      return { ...s, scene: 'camera', pen: false, wipe: s.wipe + 1 };
    case 'site':
      return s.page ? { ...s, scene: 'site' } : s;
    case 'brb': {
      const on = c.on ?? s.scene !== 'brb';
      if (on === (s.scene === 'brb')) return s;
      return { ...s, scene: on ? 'brb' : s.page && s.via ? 'site' : 'camera', pen: false };
    }
    case 'quote':
      return s.quote?.lines.length ? { ...s, scene: 'quote', pen: false, wipe: s.wipe + 1 } : s;
    case 'show':
      return {
        ...s,
        scene: 'site',
        page: c.page,
        face: s.face > 0.9 ? FACE_REST : s.face,
        wipe: s.wipe + 1,
      };
    case 'face':
      return { ...s, face: round(c.to) };
    case 'face-by':
      return { ...s, face: round(clamp01(s.face + c.ticks * FACE_STEP)) };
    case 'face-swap':
      return { ...s, face: s.face > 0.9 ? FACE_REST : s.face < 0.05 ? FACE_REST : 1 };
    case 'corner':
      return { ...s, corner: CORNERS[(CORNERS.indexOf(s.corner) + 1) % 4] };
    case 'pen':
      return s.scene === 'site' ? { ...s, pen: !s.pen } : s;
    case 'ink':
      return { ...s, ink: readInk({ ...s.ink, ...c }) };
    case 'clear':
      return { ...s, wipe: s.wipe + 1 };
    case 'tall':
      return { ...s, tall: !s.tall, wipe: s.wipe + 1 };
    case 'scroll':
    case 'top':
      return { ...s, wipe: s.wipe + 1 };
    default:
      return s;
  }
}

/** The online browser's size: a laptop, or a phone. */
export const browserSize = (tall: boolean) => (tall ? { w: 480, h: 960 } : { w: 1280, h: 720 });

export type Box = { x: number; y: number; w: number; h: number };

/** The biggest box of this shape that fits inside, centred. Everyone's screen is different; the page inside isn't. */
export function fit(shape: { w: number; h: number }, inside: { w: number; h: number }): Box {
  if (shape.w <= 0 || shape.h <= 0 || inside.w <= 0 || inside.h <= 0)
    return { x: 0, y: 0, w: 0, h: 0 };
  const k = Math.min(inside.w / shape.w, inside.h / shape.h);
  const w = shape.w * k;
  const h = shape.h * k;
  return { x: (inside.w - w) / 2, y: (inside.h - h) / 2, w, h };
}

/** A tap at x,y on the stage -> where on the page (0 to 1 each way). Null when it missed the page. */
export function onPage(p: { x: number; y: number }, box: Box): [number, number] | null {
  if (box.w <= 0 || box.h <= 0) return null;
  const x = (p.x - box.x) / box.w;
  const y = (p.y - box.y) / box.h;
  return x < 0 || y < 0 || x > 1 || y > 1 ? null : [round(x), round(y)];
}

/** Josh's picture on the stage. Tucked away slides right off the edge; full covers the lot. */
export function faceBox(
  face: number,
  corner: Corner,
  stage: { w: number; h: number },
  aspect = 16 / 9,
): Box {
  const f = clamp01(face);
  if (f >= 0.995) return { x: 0, y: 0, w: stage.w, h: stage.h };
  const full = fit({ w: aspect, h: 1 }, stage);
  const size = Math.max(f, 0.1);
  const w = full.w * size;
  const h = full.h * size;
  const gap = Math.max(10, stage.w * 0.018) * (1 - f);
  // Below 0.1 it stops shrinking and slides out sideways instead.
  const out = f < 0.1 ? (1 - f / 0.1) * (w + gap * 2) : 0;
  const right = corner === 'br' || corner === 'tr';
  const bottom = corner === 'br' || corner === 'bl';
  return {
    x: right ? stage.w - w - gap + out : gap - out,
    y: bottom ? stage.h - h - gap : gap,
    w,
    h,
  };
}

export type Stroke = { id: string; pts: [number, number][]; ink: Ink };
export type PenMsg = Stroke;
/** A line drawn on the desk panel, on its way to Josh's call page. */
export type Draw = { do: 'draw' } & PenMsg;
export function readDraw(raw: unknown): PenMsg | null {
  const d = raw as Record<string, unknown> | null;
  if (d?.do !== 'draw' || typeof d.id !== 'string' || !/^[a-z0-9]{1,16}$/i.test(d.id)) return null;
  const pts = readPoints(d.pts);
  return pts.length ? { id: d.id, pts, ink: readInk(d.ink) } : null;
}

export function readPoints(raw: unknown, max = 200): [number, number][] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, max)
    .filter(
      (p): p is [number, number] => Array.isArray(p) && num(p[0]) !== null && num(p[1]) !== null,
    )
    .map(([x, y]) => [clamp01(x), clamp01(y)]);
}

export function addPen(strokes: Stroke[], m: PenMsg): Stroke[] {
  const i = strokes.findIndex((s) => s.id === m.id);
  if (i < 0) return [...strokes, { id: m.id, pts: m.pts, ink: m.ink }].slice(-60);
  const next = [...strokes];
  next[i] = { ...next[i], pts: [...next[i].pts, ...m.pts].slice(0, 4000) };
  return next;
}
