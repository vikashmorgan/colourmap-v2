/**
 * How the aliens of the music room play together (docs/specs/drive-music-room.md). Pure, no sound and no
 * three.js. The chords, the slide notes, the wheel of colours and the way a solo wanders and then breathes
 * come from Vikash's own instrument, Liquid Slide. A loop of chords goes round; over it one pair after the
 * other plays a solo, the left one first and the right one in answer, until you touch somebody: then that
 * one is yours.
 */

import { rng } from './space';

export type Chord = 'Amaj7' | 'Fsm7' | 'Dmaj7' | 'Esus4' | 'Aadd9' | 'GA' | 'DA' | 'A7sus4';
/** Which recorded drone carries it, which notes always sit well on it, and its own notes (0 is C). */
interface Harmony {
  drone: 'warm' | 'juice';
  slide: readonly number[];
  own: readonly number[];
}
const MAJOR = [9, 11, 1, 4, 6];
const ON_D = [2, 4, 6, 9, 11];
const ON_G = [7, 9, 11, 2, 4];
export const HARMONY: Record<Chord, Harmony> = {
  Amaj7: { drone: 'warm', slide: MAJOR, own: [9, 1, 4, 8] },
  Fsm7: { drone: 'warm', slide: MAJOR, own: [6, 9, 1, 4] },
  Dmaj7: { drone: 'warm', slide: MAJOR, own: [2, 6, 9, 1] },
  Esus4: { drone: 'warm', slide: MAJOR, own: [4, 9, 11] },
  Aadd9: { drone: 'juice', slide: MAJOR, own: [9, 11, 1, 4] },
  GA: { drone: 'juice', slide: ON_G, own: [7, 11, 2, 9] },
  DA: { drone: 'juice', slide: ON_D, own: [2, 6, 9] },
  A7sus4: { drone: 'juice', slide: ON_G, own: [9, 2, 4, 7] },
};
/** Once round the wheel: "Open sky", then "Temple". */
export const LOOP: readonly Chord[] = [
  'Amaj7',
  'Fsm7',
  'Dmaj7',
  'Esus4',
  'Aadd9',
  'GA',
  'DA',
  'A7sus4',
];
/** How long each chord stands, and how long it takes to melt into the next (s). */
export const HOLD = 11;
export const MELT = 5;
/** The heart of the room: twice in every breath of Mars (s). */
export const HEART = 3.125;

/** The colours of his wheel, all the way round. */
export const WHEEL = [
  '#f8ca7c',
  '#f3a868',
  '#ee8c74',
  '#e67ba0',
  '#d676cd',
  '#ac84ea',
  '#8ba0ea',
  '#7cc4d4',
  '#86c59c',
] as const;

/** The five sounds: a huge soft mouth, a singing voice, water, notes that dissolve, a far deep call. */
export type Sound = 'giant' | 'voice' | 'water' | 'melt' | 'whale';
/** Who plays: pairs stand in a mirror, `side` -1 on your left. `low` is the lowest note they have. */
export interface Part {
  sound: Sound;
  side: -1 | 0 | 1;
  low: number;
  /** About how long a note is, and how many there are in a solo. */
  pace: number;
  notes: number;
}
export const PARTS = [
  { sound: 'melt', side: 0, low: 56, pace: 1.5, notes: 6 },
  { sound: 'giant', side: -1, low: 44, pace: 1.9, notes: 4 },
  { sound: 'giant', side: 1, low: 44, pace: 1.9, notes: 4 },
  { sound: 'voice', side: -1, low: 56, pace: 1.6, notes: 5 },
  { sound: 'voice', side: 1, low: 56, pace: 1.6, notes: 5 },
  { sound: 'water', side: -1, low: 68, pace: 0.42, notes: 9 },
  { sound: 'water', side: 1, low: 68, pace: 0.42, notes: 9 },
  // The ball that floats over the middle. Nobody plays it: it calls.
  { sound: 'whale', side: 0, low: 44, pace: 3.4, notes: 3 },
] as const satisfies readonly Part[];
export const ORB = 7;
/** Solos, in the order they come round: one of them, or a pair that answers each other. */
export const TURNS: readonly (readonly number[])[] = [[3, 4], [1, 2], [5, 6], [0], [ORB], [4, 3]];
/** How far up each of them goes from its lowest note. */
export const SPAN = 19;
/** The air between two solos (s), and how long they leave you alone after you have played (s). */
const AIR = [2.2, 4.2] as const;
const YOURS = 3;

export type Tone = { midi: number; bright: number };
export type Happening =
  | { kind: 'chord'; at: number; nr: number; melt: number }
  | { kind: 'heart'; at: number }
  /** A note begins, slides on to another, or ends. */
  | ({ kind: 'on' | 'slide'; at: number; who: number } & Tone)
  | { kind: 'off'; at: number; who: number };

interface Note extends Tone {
  at: number;
  long: number;
  who: number;
  last: boolean;
}
export interface Playing {
  /** Nothing to hear at 0. `hit` jumps to 1 as a note begins. */
  level: number;
  hit: number;
  on: boolean;
  midi: number;
  bright: number;
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** The notes a part has on a chord, low to high. */
export function notesOf(who: number, nr: number): number[] {
  const { slide } = HARMONY[LOOP[nr]];
  const { low } = PARTS[who];
  return Array.from({ length: SPAN + 1 }, (_, i) => low + i).filter((m) => slide.includes(m % 12));
}
/** The note under a finger, `x` from 0 to 1: it pulls gently towards each one, so a slide lands in tune. */
export function pull(notes: readonly number[], x: number): number {
  const m = notes[0] + clamp(x, 0, 1) * (notes[notes.length - 1] - notes[0]);
  const i = Math.max(
    0,
    notes.findIndex((n, k) => k === notes.length - 1 || notes[k + 1] > m),
  );
  const [a, b] = [notes[i], notes[i + 1] ?? notes[i]];
  if (a === b) return a;
  const u = (m - a) / (b - a);
  const w = u ** 3.2 / (u ** 3.2 + (1 - u) ** 3.2);
  return a + (b - a) * (0.94 * w + 0.06 * u);
}

export class Jam {
  time = 0;
  /** Which chord it is, and since when. */
  nr = 0;
  since = 0;
  /** How lit each chord of the wheel is, and how strongly the heart beats. */
  readonly lit = LOOP.map(() => 0);
  heart = 0;
  readonly playing: Playing[] = PARTS.map(({ low }) => ({
    level: 0,
    hit: 0,
    on: false,
    midi: low,
    bright: 0.5,
  }));
  /** What has happened since the sound last asked. */
  private news: Happening[] = [];
  private score: Note[] = [];
  private turn = 0;
  private next = 3;
  private beat = 0;
  private held = new Map<number, { x: number; bright: number }>();
  private kept: number | null = null;
  private dice: () => number;

  constructor(seed = 7) {
    this.dice = rng(seed);
    this.news.push({ kind: 'chord', at: 0, nr: 0, melt: 2 });
  }

  /** How far the chord has gone, 0 to 1, and how far round the whole wheel it is. */
  get through() {
    return clamp((this.time - this.since) / HOLD, 0, 1);
  }
  get round() {
    return (this.nr + this.through) / LOOP.length;
  }
  /** Who plays the solo now, or will next. */
  get soloists(): readonly number[] {
    return TURNS[this.turn % TURNS.length];
  }

  /** Everything that has happened, once. */
  tell(): Happening[] {
    const n = this.news;
    this.news = [];
    return n;
  }
  /** What is sounding, for a sound that has only just been switched on. */
  standing(): Happening[] {
    return [{ kind: 'chord', at: this.time, nr: this.nr, melt: 1.5 }];
  }

  step(dt: number) {
    const t = this.time + dt;
    if (this.kept !== null) this.since += dt;
    this.time = t;
    while (t - this.since >= HOLD) this.move((this.nr + 1) % LOOP.length, this.since + HOLD, MELT);
    while (this.beat <= t) {
      this.news.push({ kind: 'heart', at: this.beat });
      this.heart = 1;
      this.beat += HEART;
    }
    this.heart *= Math.exp(-dt * 1.7);
    if (this.held.size) this.next = t + YOURS;
    else if (t >= this.next) this.write();
    while (this.score.length && this.score[0].at <= t) this.play(this.score.shift() as Note);
    for (const [i, p] of this.playing.entries()) {
      const { sound } = PARTS[i];
      const soft = sound === 'water' ? [0.05, 0.3] : sound === 'giant' ? [0.3, 0.7] : [0.18, 0.55];
      p.level += ((p.on ? 1 : 0) - p.level) * (1 - Math.exp(-dt / soft[p.on ? 0 : 1]));
      p.hit *= Math.exp(-dt * 4.5);
    }
    for (const i of LOOP.keys())
      this.lit[i] += ((i === this.nr ? 1 : 0) - this.lit[i]) * (1 - Math.exp(-dt * 1.3));
  }

  private move(nr: number, at: number, melt: number) {
    this.nr = nr;
    this.since = at;
    this.news.push({ kind: 'chord', at, nr, melt });
    for (const [who, h] of this.held) this.slide(who, h.x, h.bright);
  }
  /** A finger on the wheel moves the loop to that chord; while it stays, so does the chord. */
  press(nr: number | null) {
    this.kept = nr;
    if (nr !== null && nr !== this.nr) this.move(nr, this.time, 2.2);
  }

  /** The next solo: a line that wanders by steps, seldom leaps, and comes home to the chord. */
  private write() {
    const r = this.dice;
    const from = this.time + 0.05;
    let at = from;
    let line: { i: number; long: number; bright: number }[] = [];
    for (const [nr, who] of this.soloists.entries()) {
      const { pace, notes } = PARTS[who];
      const all = notesOf(who, this.nr);
      const own = (i: number) => HARMONY[LOOP[this.nr]].own.includes(all[i] % 12);
      const home = (i: number) => {
        for (let d = 0; d < 4; d++)
          for (const s of [1, -1]) {
            const j = clamp(i + d * s, 0, all.length - 1);
            if (own(j)) return j;
          }
        return i;
      };
      if (nr === 0) {
        const n = Math.max(2, Math.round(notes * (0.8 + 0.4 * r())));
        let i = home(Math.round((0.35 + 0.3 * r()) * (all.length - 1)));
        let way = r() < 0.5 ? 1 : -1;
        line = Array.from({ length: n }, (_, k) => {
          const last = k === n - 1;
          if (k) {
            if (r() < 0.35) way = -way;
            if (i < 2) way = 1;
            if (i > all.length - 3) way = -1;
            i = clamp(i + way * (r() < 0.72 ? 1 : r() < 0.7 ? 2 : 3), 0, all.length - 1);
            if (last) i = home(i);
          }
          return {
            i,
            long: pace * (last ? 1.6 + 0.4 * r() : [0.6, 0.8, 1, 1.4][Math.floor(r() * 4)]),
            bright: clamp(0.4 + 0.35 * Math.sin((Math.PI * (k + 0.5)) / n) + 0.1 * r(), 0.1, 0.95),
          };
        });
      } else {
        // The one across answers in the same steps, turned the other way up, and ends at home.
        const mid = line[0].i;
        line = line.map((n, k) => {
          const i = clamp(2 * mid - n.i, 0, all.length - 1);
          return { ...n, i: k === line.length - 1 ? home(i) : i };
        });
      }
      for (const [k, n] of line.entries()) {
        const last = k === line.length - 1;
        this.score.push({ at, long: n.long, midi: all[n.i], bright: n.bright, who, last });
        at += n.long;
      }
      // The answer comes in over the end of the last note.
      at -= line[line.length - 1].long * 0.35;
    }
    this.score.sort((a, b) => a.at - b.at);
    this.turn++;
    this.next = at + AIR[0] + (AIR[1] - AIR[0]) * r() + 1;
  }

  private play(n: Note) {
    if (n.long === 0) return this.end(n.who, n.at);
    if (this.held.has(n.who)) return;
    // A chord may have come since it was written: the nearest note that sits well on this one.
    const midi = notesOf(n.who, this.nr).reduce((a, b) =>
      Math.abs(b - n.midi) < Math.abs(a - n.midi) ? b : a,
    );
    this.sing(n.who, { midi, bright: n.bright }, n.at);
    const water = PARTS[n.who].sound === 'water';
    if (n.last || water) {
      const at = n.at + n.long * (water ? 0.6 : 0.8);
      this.score.push({ ...n, at, long: 0 });
      this.score.sort((a, b) => a.at - b.at);
    }
  }
  private sing(who: number, tone: Tone, at: number) {
    const p = this.playing[who];
    this.news.push({ kind: p.on ? 'slide' : 'on', at, who, ...tone });
    Object.assign(p, tone, { on: true, hit: 1 });
  }
  private end(who: number, at: number) {
    if (!this.playing[who].on || this.held.has(who)) return;
    this.playing[who].on = false;
    this.news.push({ kind: 'off', at, who });
  }

  /* ── Yours ────────────────────────────────────────────────── */

  /** Your finger on one of them: everybody else stops to hear. `x` and `bright` go from 0 to 1. */
  take(who: number, x: number, bright: number) {
    this.score = [];
    this.held.set(who, { x, bright });
    for (const i of PARTS.keys()) this.end(i, this.time);
    this.slide(who, x, bright);
  }
  slide(who: number, x: number, bright: number) {
    if (!this.held.has(who)) return;
    this.held.set(who, { x, bright });
    const midi = pull(notesOf(who, this.nr), x);
    const p = this.playing[who];
    if (!p.on) return this.sing(who, { midi, bright }, this.time);
    if (Math.abs(midi - p.midi) > 0.5) p.hit = Math.max(p.hit, 0.7);
    Object.assign(p, { midi, bright });
    this.news.push({ kind: 'slide', at: this.time, who, midi, bright });
  }
  leave(who: number) {
    if (this.held.delete(who)) this.end(who, this.time);
  }
}
