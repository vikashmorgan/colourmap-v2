/**
 * Emperor Tantrum on his space lobster (docs/specs/drive-tantrum.md): how you find him, how he stares
 * you down, fights, is thrown off and beaten. He and the lobster are foes of the ride like any other,
 * so guns, fire and claws find them; here is what the two of them do. Pure: no three.js.
 */

import { BLAST } from './far-blast';
import type { Foe, FoeKind, Land, Ride, Vec2 } from './lizard-ride';
import type { Vec3 } from './space-crabs';

export type BossPhase = 'hunt' | 'stare' | 'ride' | 'thrown' | 'foot' | 'beaten';
export type BossAct =
  /** The lobster's. */
  | 'roam'
  | 'stalk'
  | 'wind'
  | 'charge'
  | 'raise'
  | 'spent'
  | 'flee'
  /** Either way: pleased with himself. */
  | 'dance'
  /** His own, off it. */
  | 'fly'
  | 'dazed'
  | 'chase'
  | 'swing'
  | 'rage'
  | 'beaten';

export interface Boss {
  phase: BossPhase;
  /** Seconds in this phase, and in this act. */
  since: number;
  act: BossAct;
  t: number;
  lobster: Foe;
  /** He himself, once he is off it. */
  man: Foe | null;
  /** The way he came, from near you to where he is, and what he wrote beside it. */
  trail: Vec2[];
  words: { at: Vec2; yaw: number };
  home: Vec2;
  /** The way of a charge or a flight. */
  dir: Vec2;
  /** Attacks and swings made, and how often he has called crabs. */
  turns: number;
  calls: number;
  /** The wave of sand from a slam. */
  ring: { at: Vec2; r: number; hit: boolean } | null;
  /** The crabs that stand behind him are out. */
  lined: boolean;
  /** How fast what he rides, or he, goes (m/s). */
  pace: number;
  /** Seconds since the far explosion behind him (far-blast.ts). */
  blast: number;
  /** Seconds the camera still stays on his dance; null until you have come near enough to see it. */
  show: number | null;
}

export type BossWhat =
  | 'hunt'
  | 'stare'
  | 'fight'
  | 'wind'
  | 'charge'
  | 'slam'
  | 'call'
  | 'block'
  | 'thrown'
  | 'thud'
  | 'rage'
  | 'swing'
  | 'beaten'
  | 'blast'
  | 'dance'
  | 'gone';

export const isBossWave = (n: number) => n % 3 === 2;

/** He dances in the distance: from how far he starts, how long, how long he walks in between; and
 * from how far, and how long, the camera goes to him for it once. */
export const DANCE = { from: 160, time: 11, rest: 4, seen: 120, show: 5 };
export const HUNT = { near: 20, far: 260, step: 5, circle: 16, pace: 5, back: 180 };
/** `near`: from here he sees you whatever stands between you. */
export const STARE = {
  from: 62,
  near: 26,
  to: 30,
  pace: 14,
  time: 7.2,
  skip: 1,
  crabs: 5,
  line: 2.9,
  /** The far explosion goes off behind him, this long after he stops you. */
  blast: 0.4,
};
/** Another one while the fight goes on (s): the sky has been clear for a while by then. */
export const NEXT_BLAST = BLAST.over + 14;
export const LOBSTER = {
  /** How far off it circles you, how long, and how fast it turns. */
  room: 22,
  stalk: 2.2,
  turn: 0.8,
  wind: 0.8,
  aim: 1.8,
  charge: 32,
  run: 1.5,
  tired: 2.6,
  raise: 0.75,
  settle: 1.6,
  call: 3,
  /** From its middle to where you sit: its claws are long. */
  reach: 7.5,
  /** A leap this high goes over it. */
  high: 4.5,
};
export const RING = { speed: 20, far: 34, wide: 1.3, high: 1 };
export const THROWN = { buck: 0.6, fly: 1.4, far: 13, high: 7, dazed: 2, gone: 3 };
export const EMPEROR = { chase: 5, turn: 2.6, swing: 0.9, lands: 0.45, rage: 2.4, lost: 110 };
/** Seconds the camera stays on him as he is thrown, and as he is beaten. */
export const WATCH = { thrown: 2.7, beaten: 3.4 };
/** He lies there this long before he is gone. */
export const DOWN = 6;

/** The letters he writes, each as lines on a square, x to the right and y up. */
const LETTERS: Record<string, Vec2[][]> = {
  M: [
    [
      [0, 0],
      [0, 1],
      [0.5, 0.4],
      [1, 1],
      [1, 0],
    ],
  ],
  I: [
    [
      [0.5, 0],
      [0.5, 1],
    ],
  ],
  N: [
    [
      [0, 0],
      [0, 1],
      [1, 0],
      [1, 1],
    ],
  ],
  E: [
    [
      [1, 1],
      [0, 1],
      [0, 0],
      [1, 0],
    ],
    [
      [0, 0.5],
      [0.75, 0.5],
    ],
  ],
};
export const WORD = 'MINE';
/** Drawn out long, as on a road, to be read from a saddle. */
export const LETTER = { tall: 34, wide: 9, gap: 5 };

/** The lines of his word on the sand, read by whoever comes along `yaw`. */
export function writing(at: Vec2, yaw: number): Vec2[][] {
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  const { tall, wide, gap } = LETTER;
  const all = WORD.length * (wide + gap) - gap;
  return [...WORD].flatMap((ch, i) =>
    LETTERS[ch].map((line) =>
      line.map(([x, y]): Vec2 => {
        const right = i * (wide + gap) + x * wide - all / 2;
        const up = (y - 0.5) * tall;
        return [at[0] - c * right + s * up, at[1] + s * right + c * up];
      }),
    ),
  );
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const gap = (a: Vec2, b: Vec2) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export interface You {
  pos: Vec2;
  yaw: number;
}
/** What the ride does for him. */
export interface Hands {
  you: You;
  /** How far your mount's feet, or yours, are over the sand. */
  high: number;
  fire: boolean;
  dig(kind: FoeKind, at: Vec2): Foe;
  bite(c: Foe): void;
  /** He is beaten and gone. */
  won(): void;
}

/** How rough the ground is round a place: how far it rises over or falls under it. */
function rough(land: Land, at: Vec2): number {
  let most = 0;
  for (let i = 0; i < 24; i++) {
    const [a, d] = [(i / 12) * Math.PI * 2, i < 12 ? 20 : 40];
    const y = land.floor(at[0] + Math.sin(a) * d, at[1] + Math.cos(a) * d);
    most = Math.max(most, Math.abs(y - land.floor(...at)));
  }
  return most;
}

/** The way he came: it winds from near you into the open dunes. */
export function trailFrom(land: Land, you: You, rand: () => number): Vec2[] {
  const lean = (rand() - 0.5) * 0.8;
  const wave = rand() < 0.5 ? 1 : -1;
  let best: Vec2[] = [];
  let least = Number.POSITIVE_INFINITY;
  // The first way that is open: a little to the side, else ever further round.
  for (const turn of [0, 0.7, -0.7, 1.4, -1.4, 2.2, -2.2, Math.PI]) {
    const a = you.yaw + lean + turn;
    const line: Vec2[] = [];
    let lost = 0;
    for (let d = HUNT.near; d <= HUNT.far; d += HUNT.step) {
      const side = wave * 16 * Math.sin((d - HUNT.near) / 34);
      const p: Vec2 = [
        you.pos[0] + Math.sin(a) * d + Math.cos(a) * side,
        you.pos[1] + Math.cos(a) * d - Math.sin(a) * side,
      ];
      const at = land.hold(p, 3.2);
      lost += gap(at, p);
      line.push(at);
    }
    // It must end where there is room to fight.
    lost += 8 * Math.max(0, rough(land, line[line.length - 1]) - 5);
    if (lost < least) {
      least = lost;
      best = line;
    }
    if (lost < 40) break;
  }
  return best;
}

/** He is out there somewhere: his tracks begin near you. */
export function startHunt(r: Ride, land: Land, h: Hands): Boss {
  const trail = trailFrom(land, h.you, r.rand);
  const home = trail[trail.length - 1];
  const old = r.boss?.lobster;
  const lobster = old ?? h.dig('lobster', home);
  Object.assign(lobster, { pos: home, y: land.floor(...home), state: 'run', calm: true });
  const mid = Math.floor(trail.length / 2);
  const [a, b] = [trail[mid - 2], trail[mid + 2]];
  const boss: Boss = {
    phase: 'hunt',
    since: 0,
    act: 'roam',
    t: 0,
    lobster,
    man: null,
    trail,
    words: { at: trail[mid], yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) },
    home,
    dir: [0, 1],
    turns: 0,
    calls: r.boss?.calls ?? 0,
    ring: null,
    lined: false,
    pace: HUNT.pace,
    blast: r.boss?.blast ?? NEXT_BLAST,
    // Once is enough: found again, he is not shown again.
    show: r.boss ? 0 : null,
  };
  r.boss = boss;
  tell(r, 'hunt', lobster);
  return boss;
}

function tell(r: Ride, what: BossWhat, c: Foe) {
  r.events.push({ type: 'boss', what, pos: [c.pos[0], c.y, c.pos[1]] });
}

/** Whether what flies along `dir` is stopped by the claws, or by the blade. */
export function guarded(b: Boss | null, c: Foe, dir: Vec3): boolean {
  if (!b || (c !== b.lobster && c !== b.man)) return false;
  if (b.act === 'spent' || b.act === 'rage' || b.act === 'dazed') return false;
  // From above it comes over the claws.
  if (dir[1] < -0.35) return false;
  return dir[0] * Math.sin(c.yaw) + dir[2] * Math.cos(c.yaw) < 0;
}

/** The camera is on him: you hold still, and nothing bites. */
export const watching = (b: Boss | null): boolean =>
  !!b &&
  ((b.phase === 'hunt' && !!b.show) ||
    b.phase === 'stare' ||
    (b.phase === 'thrown' && b.since < WATCH.thrown) ||
    (b.phase === 'beaten' && b.since < WATCH.beaten));

/** Nothing but open sand between two places. */
export function open(land: Land, a: Vec2, b: Vec2): boolean {
  const top = Math.max(land.floor(...a), land.floor(...b)) + 2.5;
  const n = Math.ceil(gap(a, b) / 3);
  for (let i = 1; i < n; i++) {
    const p: Vec2 = [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n];
    if (land.floor(...p) > top || gap(land.hold(p, 1.5), p) > 0.1) return false;
  }
  return true;
}

/** The one of them you fight now. */
export const bossFoe = (b: Boss): Foe => b.man ?? b.lobster;

export interface Sighting {
  way: 'ahead' | 'left' | 'right' | 'behind';
  far: number;
}
/** Which way he is from you, while you hunt. */
export function whereIs(b: Boss, you: You): Sighting {
  const { pos } = bossFoe(b);
  const off = wrap(Math.atan2(pos[0] - you.pos[0], pos[1] - you.pos[1]) - you.yaw);
  const way =
    Math.abs(off) < 0.6 ? 'ahead' : Math.abs(off) > 2.4 ? 'behind' : off > 0 ? 'left' : 'right';
  return { way, far: Math.round(gap(pos, you.pos) / 10) * 10 };
}

function to(b: Boss, act: BossAct) {
  b.act = act;
  b.t = 0;
}
function next(r: Ride, b: Boss, phase: BossPhase, act: BossAct, what: BossWhat) {
  b.phase = phase;
  b.since = 0;
  to(b, act);
  tell(r, what, bossFoe(b));
}

/** Turns toward a place, at most this fast. */
function face(c: Foe, at: Vec2, rate: number, dt: number) {
  const off = wrap(Math.atan2(at[0] - c.pos[0], at[1] - c.pos[1]) - c.yaw);
  c.yaw = wrap(c.yaw + clamp(off, -rate * dt, rate * dt));
}
/** Moves it, `ahead` and to its `left`, in metres a second. Returns how far short it fell. */
function move(land: Land, c: Foe, wide: number, ahead: number, left: number, dt: number): number {
  const [s, k] = [Math.sin(c.yaw), Math.cos(c.yaw)];
  const want: Vec2 = [
    c.pos[0] + (s * ahead + k * left) * dt,
    c.pos[1] + (k * ahead - s * left) * dt,
  ];
  c.pos = land.hold(want, wide, c.y);
  c.y = land.floor(...c.pos);
  return gap(c.pos, want);
}

function hunt(r: Ride, land: Land, b: Boss, h: Hands, dt: number) {
  const c = b.lobster;
  const d = gap(c.pos, h.you.pos);
  if (b.show) b.show = h.fire && b.t > STARE.skip ? 0 : Math.max(0, b.show - dt);
  const sees = open(land, c.pos, h.you.pos);
  // Right before him already, you go straight to the standoff.
  if (b.show === null && d < DANCE.seen && d > STARE.from && sees && h.high < 1) {
    b.show = DANCE.show;
    to(b, 'dance');
    tell(r, 'dance', c);
  } else if (b.act === 'roam' && d < DANCE.from && b.t > DANCE.rest) to(b, 'dance');
  else if (b.act === 'dance' && b.t > DANCE.time) to(b, 'roam');
  if (b.act === 'dance') {
    // It stands still under him, turned to you.
    face(c, h.you.pos, 1.6, dt);
    b.pace = 0;
  } else circle(land, b, dt);
  if (!b.show && (d < STARE.near || (d < STARE.from && sees)) && h.high < 1)
    next(r, b, 'stare', 'stalk', 'stare');
}

/** Round and round at the end of his tracks, scowling. */
function circle(land: Land, b: Boss, dt: number) {
  const c = b.lobster;
  const a = Math.atan2(c.pos[0] - b.home[0], c.pos[1] - b.home[1]) + 0.5;
  const on: Vec2 = [b.home[0] + Math.sin(a) * HUNT.circle, b.home[1] + Math.cos(a) * HUNT.circle];
  face(c, on, 0.9, dt);
  move(land, c, 3.2, HUNT.pace, 0, dt);
  b.pace = HUNT.pace;
}

/** Far off behind him, the desert goes up; only once the last one has drifted away. */
function blast(r: Ride, b: Boss, rest: number) {
  if (b.blast < rest) return;
  b.blast = 0;
  tell(r, 'blast', bossFoe(b));
}

function stare(r: Ride, land: Land, b: Boss, h: Hands, dt: number) {
  const c = b.lobster;
  face(c, h.you.pos, 2.4, dt);
  // Up to you, or back from you, until you stand as he likes it.
  const off = gap(c.pos, h.you.pos) - STARE.to;
  b.pace = off > 0 ? STARE.pace : off < -3 ? -STARE.pace : 0;
  move(land, c, 3.2, b.pace, 0, dt);
  if (b.since >= STARE.blast) blast(r, b, BLAST.over);
  // They come up behind him once he stands.
  if (!b.lined && (b.pace === 0 || b.since > STARE.line)) {
    b.lined = true;
    // In a row across the way he looks.
    const yaw = Math.atan2(h.you.pos[0] - c.pos[0], h.you.pos[1] - c.pos[1]);
    for (let i = 0; i < STARE.crabs; i++) {
      const side = (i - (STARE.crabs - 1) / 2) * 5.5;
      const deep = 10 + Math.abs(side) * 0.25;
      const at = land.hold(
        [
          c.pos[0] - Math.sin(yaw) * deep + Math.cos(yaw) * side,
          c.pos[1] - Math.cos(yaw) * deep - Math.sin(yaw) * side,
        ],
        2,
      );
      h.dig(i === 2 ? 'brute' : 'scuttler', at).calm = true;
    }
  }
  if (b.since < STARE.time && !(h.fire && b.since > STARE.skip)) return;
  for (const o of r.crabs) o.calm = false;
  next(r, b, 'ride', 'stalk', 'fight');
}

/** Three more, out of the sand on both sides of him. */
function call(r: Ride, land: Land, b: Boss, h: Hands) {
  const c = b.lobster;
  b.calls++;
  for (let i = 0; i < LOBSTER.call; i++) {
    const a = c.yaw + (i - 1) * 1.3;
    h.dig('scuttler', land.hold([c.pos[0] + Math.sin(a) * 9, c.pos[1] + Math.cos(a) * 9], 2));
  }
  tell(r, 'call', c);
}

/** You are down: he dances. */
function gloat(b: Boss, c: Foe, h: Hands, dt: number) {
  if (b.act !== 'dance') to(b, 'dance');
  face(c, h.you.pos, 1.6, dt);
}

function onLobster(r: Ride, land: Land, b: Boss, h: Hands, dt: number) {
  const c = b.lobster;
  const full = c.full ?? c.hp;
  if (c.hp <= 0) {
    c.calm = true;
    // Off he goes, to one side of you so that you see him fly.
    const a = Math.atan2(h.you.pos[0] - c.pos[0], h.you.pos[1] - c.pos[1]) + 0.9;
    b.dir = [Math.sin(a), Math.cos(a)];
    // His crabs stop and stare too.
    for (const o of r.crabs) o.calm = true;
    next(r, b, 'thrown', 'flee', 'thrown');
    return;
  }
  const d = gap(c.pos, h.you.pos);
  if (d > HUNT.back) {
    startHunt(r, land, h);
    return;
  }
  if (b.calls < 2 && c.hp < full * (1 - (b.calls + 1) / 3)) call(r, land, b, h);
  // The less life it has, the less time it leaves you.
  const quick = 1 + 0.4 * (1 - c.hp / full);
  b.pace = 0;
  if (r.over) {
    gloat(b, c, h, dt);
    return;
  }
  if (b.act === 'stalk') {
    face(c, h.you.pos, LOBSTER.turn * quick, dt);
    const near = clamp((d - LOBSTER.room) / 6, -0.7, 1);
    b.pace = 9;
    move(land, c, 3.2, near * 11, (b.turns % 2 ? 1 : -1) * 6, dt);
    if (b.t < LOBSTER.stalk / quick) return;
    // A slam when you are near enough, every other time.
    const slam = b.turns % 2 === 1 && d < RING.far * 0.8;
    b.turns++;
    to(b, slam ? 'raise' : 'wind');
    tell(r, 'wind', c);
  } else if (b.act === 'wind') {
    face(c, h.you.pos, LOBSTER.aim, dt);
    if (b.t < LOBSTER.wind) return;
    b.dir = [Math.sin(c.yaw), Math.cos(c.yaw)];
    to(b, 'charge');
    tell(r, 'charge', c);
  } else if (b.act === 'charge') {
    b.pace = LOBSTER.charge;
    const short = move(land, c, 3.2, LOBSTER.charge, 0, dt);
    const hit = d < LOBSTER.reach && h.high < 1.6;
    if (hit) h.bite(c);
    if (hit || b.t > LOBSTER.run || short > LOBSTER.charge * dt * 0.7) to(b, 'spent');
  } else if (b.act === 'raise') {
    face(c, h.you.pos, LOBSTER.turn, dt);
    if (b.t < LOBSTER.raise) return;
    b.ring = { at: c.pos, r: 2, hit: false };
    to(b, 'spent');
    // It is over a slam sooner than a charge.
    b.t = LOBSTER.tired - LOBSTER.settle;
    tell(r, 'slam', c);
  } else if (b.t > LOBSTER.tired / quick) to(b, 'stalk');
}

function roll(b: Boss, h: Hands, dt: number) {
  const w = b.ring;
  if (!w) return;
  const was = w.r;
  w.r += RING.speed * dt;
  const d = gap(w.at, h.you.pos);
  if (!w.hit && d > was - RING.wide && d < w.r + RING.wide && h.high < RING.high) {
    w.hit = true;
    h.bite(b.lobster);
  }
  if (w.r > RING.far) b.ring = null;
}

function thrown(r: Ride, land: Land, b: Boss, h: Hands, dt: number) {
  const c = b.lobster;
  if (b.since > THROWN.buck) {
    // Away from you, and down into the sand.
    if (!b.man) {
      const man = h.dig('emperor', c.pos);
      Object.assign(man, { state: 'run', calm: true, from: c.pos, y: c.y + 3 });
      b.man = man;
      to(b, 'fly');
    }
    const away: Vec2 = [2 * c.pos[0] - h.you.pos[0], 2 * c.pos[1] - h.you.pos[1]];
    face(c, away, 4, dt);
    move(land, c, 3.2, 20, 0, dt);
    c.y -= Math.max(0, b.since - THROWN.gone + 1.4) * 5;
    if (b.since > THROWN.gone) r.crabs = r.crabs.filter((o) => o !== c);
  }
  const m = b.man;
  if (!m) return;
  if (b.act === 'fly') {
    const u = Math.min(1, b.t / THROWN.fly);
    const from = m.from ?? m.pos;
    m.pos = land.hold(
      [from[0] + b.dir[0] * THROWN.far * u, from[1] + b.dir[1] * THROWN.far * u],
      1.3,
    );
    m.y = land.floor(...m.pos) + 3 * (1 - u) + THROWN.high * 4 * u * (1 - u);
    m.yaw = wrap(m.yaw + 5 * dt);
    if (u < 1) return;
    to(b, 'dazed');
    tell(r, 'thud', m);
  } else {
    face(m, h.you.pos, 3, dt);
    if (b.t < THROWN.dazed || b.since < THROWN.gone + 0.1) return;
    for (const o of r.crabs) o.calm = false;
    b.turns = 0;
    b.phase = 'foot';
    b.since = 0;
    to(b, 'chase');
  }
}

function onFoot(r: Ride, land: Land, b: Boss, h: Hands, dt: number) {
  const m = b.man as Foe;
  if (m.hp <= 0) {
    m.calm = true;
    for (const c of r.crabs) {
      if (c === m) continue;
      c.state = 'pop';
      c.since = 0;
    }
    next(r, b, 'beaten', 'beaten', 'beaten');
    return;
  }
  b.pace = 0;
  if (r.over && m.y <= land.floor(...m.pos) + 0.05) {
    gloat(b, m, h, dt);
    return;
  }
  const d = gap(m.pos, h.you.pos);
  if (d > EMPEROR.lost) {
    // He drops out of the sky ahead of you.
    const { pos, yaw } = h.you;
    m.pos = land.hold([pos[0] + Math.sin(yaw) * 50, pos[1] + Math.cos(yaw) * 50], 1.3);
    m.y = land.floor(...m.pos) + 24;
  }
  const floor = land.floor(...m.pos);
  if (m.y > floor + 0.05 && b.act === 'chase') {
    m.y = Math.max(floor, m.y - 26 * dt);
    if (m.y === floor) tell(r, 'thud', m);
    b.t = 0;
    return;
  }
  if (b.act === 'chase') {
    face(m, h.you.pos, EMPEROR.turn, dt);
    b.pace = 9;
    if (d > 2.8) move(land, m, 1.3, b.pace, 0, dt);
    if (b.turns >= 2 || b.t > EMPEROR.chase) {
      b.turns = 0;
      to(b, 'rage');
      tell(r, 'rage', m);
    } else if (d < 4.6) {
      b.turns++;
      to(b, 'swing');
      tell(r, 'swing', m);
    }
  } else if (b.act === 'swing') {
    face(m, h.you.pos, 1, dt);
    if (b.t - dt < EMPEROR.lands && b.t >= EMPEROR.lands && d < 5.4 && h.high < 1.6) h.bite(m);
    if (b.t > EMPEROR.swing) to(b, 'chase');
  } else if (b.t > EMPEROR.rage) to(b, 'chase');
}

/** One step of him. The ride takes the boss off when `gone` is told. */
export function stepBoss(r: Ride, land: Land, h: Hands, dt: number) {
  const b = r.boss;
  if (!b) return;
  b.since += dt;
  b.t += dt;
  b.blast += dt;
  if (b.phase === 'ride' || b.phase === 'foot') blast(r, b, NEXT_BLAST);
  for (const c of [b.lobster, b.man]) if (c) c.hurt = Math.max(0, c.hurt - dt * 6);
  roll(b, h, dt);
  if (b.phase === 'hunt') hunt(r, land, b, h, dt);
  else if (b.phase === 'stare') stare(r, land, b, h, dt);
  else if (b.phase === 'ride') onLobster(r, land, b, h, dt);
  else if (b.phase === 'thrown') thrown(r, land, b, h, dt);
  else if (b.phase === 'foot') onFoot(r, land, b, h, dt);
  else if (b.since > DOWN) {
    r.crabs = r.crabs.filter((c) => c !== b.man);
    r.boss = null;
    h.won();
    tell(r, 'gone', bossFoe(b));
  }
}
