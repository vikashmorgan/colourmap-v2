/**
 * The one way of fighting on foot, wherever you fight (docs/specs/drive-combat.md): how a body takes a
 * hit and stands up straight again, your punches, and what comes out of your two guns. The climb to
 * the radio tower (cover-fight.ts) and the desert (lizard-ride.ts) both use it. Pure numbers.
 *
 * Asked 2026-12-30: "They need to like get hit and kind of come back … to normal", "all those dynamics
 * become one dynamic overall in the game for the combats".
 */

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/* ── Taking a hit ──────────────────────────────────────────── */

/** A hit throws a body back until `back`, and by `straight` it stands as before (s). */
export const FLINCH = { back: 0.07, straight: 0.42 } as const;

/** How far a body is thrown by a hit that long ago: 0 as before, 1 all the way. */
export function flinch(since: number): number {
  if (since < 0 || since >= FLINCH.straight) return 0;
  if (since < FLINCH.back) return Math.sin((since / FLINCH.back) * (Math.PI / 2));
  const u = (since - FLINCH.back) / (FLINCH.straight - FLINCH.back);
  return (1 - u) ** 2 * (1 + 2 * u);
}

/** Who shoots gets staggered once so many shots of the plain gun have found him. */
export const STAGGER = 1;

/** The world holds its breath when somebody falls to a blow or a shot: how slowly, how long (s). */
export const HUSH = { pace: 0.3, time: 0.2 } as const;
/** Before that, a strong hit all but stops it: the blow has weight. */
export const FREEZE = { pace: 0.03, time: 0.07 } as const;
/** What is left of a strong hit when it lands (s of your own time). */
export const WEIGHT = HUSH.time + FREEZE.time;

/** How fast the world goes with so much of its held breath left. */
export function flowOf(hush: number): number {
  if (hush <= 0) return 1;
  return hush > HUSH.time ? FREEZE.pace : HUSH.pace;
}

/* ── Your fists ────────────────────────────────────────────── */

export interface Punch {
  id: 'jab' | 'cross' | 'hook';
  /** When it lands, and when the next may begin (s). */
  lands: number;
  lasts: number;
  damage: number;
  /** How far it sends him (m/s), and how long he is stunned (s). */
  shoves: number;
  stuns: number;
}
/** One after the other, as long as you keep pressing; the third is the one that counts. */
export const PUNCHES: readonly Punch[] = [
  { id: 'jab', lands: 0.12, lasts: 0.28, damage: 14, shoves: 1.6, stuns: 0.55 },
  { id: 'cross', lands: 0.14, lasts: 0.34, damage: 18, shoves: 2, stuns: 0.6 },
  { id: 'hook', lands: 0.2, lasts: 0.5, damage: 34, shoves: 7.5, stuns: 1.1 },
];
export const REACH = {
  /** The button shows itself with somebody so near, and a punch then finds him (m). */
  shows: 3.4,
  finds: 3,
  /** You step in to so near of his skin, this fast (m, m/s), and land it from no further than that. */
  close: 0.75,
  step: 9,
  lands: 1.5,
  /** How far to the side of where you look he may be (radians). */
  wide: 1.5,
} as const;
/** How long the row of punches waits for the next one (s). */
export const KEEPS = 0.55;

export interface Fists {
  /** Which punch flies: its place in PUNCHES, or -1 for none; seconds in it, and whether it landed. */
  n: number;
  t: number;
  done: boolean;
  /** Pressed while one flies: the next follows at once. */
  asked: boolean;
  /** Which one is next, and how long that holds (s). */
  next: number;
  keeps: number;
  /** Whom it goes for. */
  at: number | null;
}
export const newFists = (): Fists => ({
  n: -1,
  t: 0,
  done: true,
  asked: false,
  next: 0,
  keeps: 0,
  at: null,
});
export const punching = (f: Fists) => f.n >= 0;

/** You press Punch. True when one begins now. */
export function throwPunch(f: Fists, at: number | null): boolean {
  if (punching(f)) {
    f.asked = true;
    return false;
  }
  Object.assign(f, { n: f.next, t: 0, done: false, asked: false, at });
  return true;
}

/** A step of it: the punch that lands in this step, if one does. */
export function stepFists(f: Fists, dt: number): Punch | null {
  if (!punching(f)) {
    f.keeps = Math.max(0, f.keeps - dt);
    if (f.keeps === 0) f.next = 0;
    return null;
  }
  const p = PUNCHES[f.n];
  f.t += dt;
  const lands = !f.done && f.t >= p.lands;
  if (lands) f.done = true;
  if (f.t >= p.lasts) {
    f.next = (f.n + 1) % PUNCHES.length;
    f.keeps = KEEPS;
    f.n = -1;
  }
  return lands ? p : null;
}

/** How far the arm is out, 0 to 1: drawn back a little, straight out, and home. */
export function armOut(p: Punch, t: number): number {
  if (t < p.lands * 0.45) return -0.35 * Math.sin((t / (p.lands * 0.45)) * Math.PI * 0.5);
  if (t < p.lands) {
    const u = (t - p.lands * 0.45) / (p.lands * 0.55);
    return -0.35 + 1.35 * (1 - (1 - u) ** 2);
  }
  const u = clamp((t - p.lands - 0.05) / (p.lasts - p.lands - 0.05));
  return 1 - u * u * (3 - 2 * u);
}

/* ── Your guns ─────────────────────────────────────────────── */

export interface Gun {
  holds: number;
  /** Seconds between two shots, and to fill it. */
  again: number;
  fill: number;
  damage: number;
  /** What one shot counts for when a part comes off, or somebody staggers. */
  tears: number;
}
export type GunId = 'pistol' | 'laser';
export const GUNS: Record<GunId, Gun> = {
  pistol: { holds: 7, again: 0.3, fill: 1.5, damage: 20, tears: 1 },
  /** The ray gun out of the iron chest: a string of thin lines of light, as long as you hold it. */
  laser: { holds: 40, again: 0.085, fill: 1.5, damage: 7, tears: 0.34 },
};

/** Fire held on the ray gun: a tap shoots at once; kept down it gathers light, and letting go sends
 * one big ray through everybody in its line. */
export const CHARGE = {
  /** Held so long before you see it gather, and until it is full (s). */
  shows: 0.22,
  full: 0.85,
  /** Full, with somebody under the cross all this while (s), it goes by itself. */
  waits: 0.6,
  /** What the big ray does, next to a plain shot, and how much wider it reaches (m). */
  harm: 4,
  tears: 3,
  wide: 0.35,
  /** How fast a light one flies back from it (m/s). */
  shoves: 5,
} as const;
export interface Charge {
  held: number;
  /** Full, and somebody under the cross, for so long (s). */
  ripe: number;
  down: boolean;
  /** A shot is owed: 'tap' or 'big', until the gun can give it. */
  owes: 'tap' | 'big' | null;
}
export const newCharge = (): Charge => ({ held: 0, ripe: 0, down: false, owes: null });

/** You press Fire, however briefly: the shot is owed. */
export function pressFire(c: Charge) {
  if (c.down) return;
  c.down = true;
  c.held = 0;
  c.owes ??= 'tap';
}

/** A step of it, with Fire down or not, and somebody under the cross or not. `held` counts only once
 * the shot it began with has gone. */
export function stepCharge(c: Charge, fire: boolean, dt: number, on = false) {
  if (fire) {
    pressFire(c);
    if (c.owes !== null) return;
    c.held = Math.min(CHARGE.full, c.held + dt);
    c.ripe = on && c.held >= CHARGE.full ? c.ripe + dt : 0;
    if (c.ripe < CHARGE.waits) return;
    // Whoever only ever holds it shoots too, and gathers again.
    Object.assign(c, { owes: 'big', held: 0, ripe: 0 });
    return;
  }
  if (c.down && c.held >= CHARGE.full) c.owes = 'big';
  Object.assign(c, { down: false, held: 0, ripe: 0 });
}

/** How full it looks: 0 until it shows, 1 when the big ray is ready. */
export const chargeOf = (c: Charge) =>
  clamp((c.held - CHARGE.shows) / (CHARGE.full - CHARGE.shows));

/** A laser is a line, not a ball: how thick (m), how long it stays (s), how much of it is white. */
export const LASER = { wide: 0.022, stays: 0.07, core: 0.42 } as const;
/** What flies where a shot lands: a few sparks, and more only when something breaks. */
export const SPARKS = { chip: 3, hit: 5, broke: 11 } as const;
