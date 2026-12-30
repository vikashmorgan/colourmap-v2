/**
 * Talking in the games (docs/specs/drive-talk.md): a talk as data, what follows what, the paint of
 * whoever speaks, and where his words hang on the screen. Pure, no three.js.
 */

import { readFor } from './story';

/* ── A talk ────────────────────────────────────────────────── */

export interface TalkChoice {
  id: string;
  text: string;
  /** The beat that follows; without it the talk is over. */
  to?: string;
  /** For the rules of the mission alone. */
  effect?: string;
  /** The talk is gone in the same frame: something happens instead of a word. */
  cut?: true;
}
export interface Beat {
  id: string;
  who?: string;
  says?: string;
  gesture?: string;
  shot?: string;
  /** Seconds of gesture before he speaks, and how long it lasts when he says nothing. */
  lead?: number;
  hold?: number;
  choices?: readonly TalkChoice[];
  to?: string;
}
export interface TalkLine {
  text: string;
  who?: string;
}

/** What one plate holds, in letters. */
const PLATE = 84;
/** A speech in parts that a plate can hold: whole sentences, as many as fit. */
export function partsOf(says: string, most = PLATE): string[] {
  const out: string[] = [];
  for (const s of says.match(/[^.?!…]+[.?!…]*\s*/g) ?? [says]) {
    const last = out[out.length - 1];
    if (last && (last + s).trim().length <= most) out[out.length - 1] = last + s;
    else out.push(s);
  }
  return out.map((s) => s.trim()).filter(Boolean);
}

/** Runs through a talk. A scene steps it, and hands `line` and `choices` to `<Talk />`. */
export class TalkRun {
  beat: Beat | null = null;
  /** Seconds in this beat. */
  s = 0;
  private parts: string[] = [];
  private part = -1;
  private since = 0;
  constructor(
    readonly beats: readonly Beat[],
    first: string,
    /** A beat begins; null: the talk is over. */
    private onBeat: (beat: Beat | null) => void = () => {},
  ) {
    this.enter(first);
  }

  private enter(id: string | undefined) {
    this.beat = this.beats.find((b) => b.id === id) ?? null;
    this.parts = this.beat?.says ? partsOf(this.beat.says) : [];
    this.part = -1;
    this.s = this.since = 0;
    this.onBeat(this.beat);
  }

  get line(): TalkLine | null {
    const text = this.parts[this.part];
    return text ? { text, who: this.beat?.who } : null;
  }
  /** What you can say now; empty while he has more to say. */
  get choices(): readonly TalkChoice[] {
    return this.part === this.parts.length - 1 ? (this.beat?.choices ?? []) : [];
  }

  private next() {
    if (this.part < this.parts.length - 1) {
      this.part++;
      this.since = 0;
    } else if (this.beat && !this.beat.choices?.length) this.enter(this.beat.to);
  }
  step(dt: number) {
    const { beat } = this;
    if (!beat) return;
    this.s += dt;
    this.since += dt;
    const text = this.parts[this.part];
    const wait = text
      ? readFor(text) + 0.6
      : this.parts.length
        ? (beat.lead ?? 0.5)
        : (beat.hold ?? 2);
    if (this.since >= wait) this.next();
  }
  /** You press Go on: his next words. A beat without words is a film, and runs to its end. */
  goOn() {
    if (this.parts.length) this.next();
  }
  answer(id: string): TalkChoice | null {
    const c = this.choices.find((o) => o.id === id);
    if (!c) return null;
    this.enter(c.to);
    return c;
  }
}

/** When each word shows (s): as fast as it is said, with a breath after a comma and a full stop. */
export function wordTimes(text: string): { word: string; at: number }[] {
  let at = 0.05;
  return text.split(' ').map((word) => {
    const now = at;
    at += 0.05 + word.length * 0.034 + (/[.?!…]$/.test(word) ? 0.32 : /,$/.test(word) ? 0.14 : 0);
    return { word, at: now };
  });
}

/* ── The paint ─────────────────────────────────────────────── */

/** Everybody speaks in the paint of his own body or coat. */
export const COATS = {
  treads: '#74512f',
  sawtooth: '#7a3a28',
  hubcap: '#85591f',
  siren: '#a89a7c',
  magpie: '#466058',
  jack: '#3d5238',
  keeper: '#6e3a26',
  detective: '#5b4632',
  chief: '#6b2f26',
  leader: '#7a4530',
  bird: '#8a4f2c',
  anvil: '#62624a',
  bulldog: '#6e3d34',
  hammer: '#4a6a66',
  mechanic: '#3f5a70',
  // The teams of the Canyon Race (race-teams.ts).
  scientist: '#8f8a76',
  guitarist: '#35607a',
  hask: '#4a3524',
  nine: '#3b3330',
  stoker: '#7d3f22',
} as const;
/** Your own: the yellow of the main robot and his bike. */
export const YOURS = '#d2933a';
const LIGHT = '#F5ECDC';
const DARK = '#24130b';

export const rgbOf = (hex: string) =>
  [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
function bright(hex: string) {
  const [r, g, b] = rgbOf(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a: string, b: string) {
  const [x, y] = [bright(a), bright(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
/** What the words are painted in on this paint. */
export const inkOn = (paint: string) =>
  contrast(LIGHT, paint) >= contrast(DARK, paint) ? LIGHT : DARK;

/* ── Where it hangs ────────────────────────────────────────── */

/** The speaker's face on the screen, and how big his head is there (px). */
export interface Mouth {
  x: number;
  y: number;
  r: number;
}
type Size = { w: number; h: number };
export type Pt = [number, number];

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(Math.max(a, b), v));
export const upright = (screen: Size) => screen.w / screen.h < 0.8;
/** Room above for what a game keeps there (px). */
const TOP = 16;

/** The middle of the plate: over his head on an upright phone, beside it on a wide screen; never off
 * the picture, nor on the answers, which begin at `floor`. */
export function plateAt(m: Mouth, plate: Size, screen: Size, floor = screen.h): Pt {
  const [hw, hh] = [plate.w / 2, plate.h / 2];
  const low = Math.max(TOP + hh, floor - hh - 12);
  if (upright(screen))
    return [
      clamp(m.x + screen.w * 0.04, hw + 16, screen.w - hw - 16),
      // Under his chin where there is no room over his head: never on his face.
      m.y - m.r * 1.75 - plate.h >= TOP
        ? Math.min(m.y - m.r * 1.75 - hh, low)
        : clamp(m.y + m.r * 1.75 + hh, TOP + hh, low),
    ];
  // On his other side where there is no room on this one.
  const right = m.x + m.r * 1.9 + hw + 24;
  const x = right + hw + 24 <= screen.w ? right : m.x - m.r * 1.9 - hw - 24;
  return [clamp(x, hw + 24, screen.w - hw - 24), clamp(m.y - m.r * 0.9, TOP + hh, low)];
}

/** The bar with an arrow head, from the plate's edge to his face; empty where the plate is too near. */
export function arrowPath(m: Mouth, at: Pt, plate: Size): string {
  const [hw, hh] = [plate.w / 2, plate.h / 2];
  const [dx, dy] = [at[0] - m.x, at[1] - m.y];
  const far = Math.hypot(dx, dy) || 1;
  const tip: Pt = [m.x + (dx / far) * m.r * 1.18, m.y + (dy / far) * m.r * 1.18];
  const beside = Math.abs(tip[0] - at[0]) > hw;
  const from: Pt = beside
    ? [
        at[0] - Math.sign(dx) * (hw - 3),
        clamp(tip[1], at[1] - Math.max(0, hh - 24), at[1] + Math.max(0, hh - 24)),
      ]
    : [clamp(tip[0] + 10, at[0] - hw + 40, at[0] + hw - 40), at[1] - Math.sign(dy) * (hh - 3)];
  const [ux, uy] = [tip[0] - from[0], tip[1] - from[1]];
  const l = Math.hypot(ux, uy);
  if (l < 14 || (!beside && Math.abs(tip[1] - at[1]) < hh)) return '';
  const [nx, ny] = [-uy / l, ux / l];
  const q = (f: number, s: number) =>
    `${(from[0] + ux * f + nx * s).toFixed(1)} ${(from[1] + uy * f + ny * s).toFixed(1)}`;
  const neck = Math.max(0.2, 1 - 20 / l);
  return `M${q(0, -6)}L${q(neck, -4.5)}L${q(neck, -11)}L${q(1, 0)}L${q(neck, 11)}L${q(neck, 4.5)}L${q(0, 6)}Z`;
}
