/**
 * Drive: attacks on the rivals, on every track (2026-12-06: "add the attacks … each attack power has
 * its own symbol, and a button that says press … to attack"; "with 5 lasers left, so you know how
 * much ammo you have"; "a force shield is one of the protections"; "another attack is you leave a
 * trail of smoke"; "you have to grab the fire dots to get the powers … and you get a roller like a
 * casino roller that rolls and clicks: laser unlocked"; "each enemy has a life bar … lasers, shoves
 * and others lower their life bars until they explode").
 *
 * Pure: the powers, the ammo, the fire orbs on the road and what each gives, the roller's spin,
 * what each attack hits and how much life it takes. components/drive/arsenal-view.ts draws them,
 * components/drive/ArsenalHud.tsx shows the ammo, the button and the roller; the engine wires it.
 */

export type Arm = 'laser' | 'shot' | 'bomb' | 'shark' | 'smoke' | 'shield';
export const ARMS: readonly Arm[] = ['laser', 'shot', 'bomb', 'shark', 'smoke', 'shield'];

export interface ArmSpec {
  /** As the HUD and the roller name it. */
  name: string;
  /** The ammo one grab gives, and the most you can hold. */
  grab: number;
  max: number;
  /** Seconds before it can fire again. */
  cooldown: number;
  /** Its colour (sRGB hex), for its symbol, its beam or its glow. */
  colour: string;
}

export const ARM: Record<Arm, ArmSpec> = {
  laser: { name: 'Laser', grab: 5, max: 10, cooldown: 0.35, colour: '#4fe3ff' },
  shot: { name: 'Explosion', grab: 3, max: 6, cooldown: 0.8, colour: '#ffcf3a' },
  bomb: { name: 'Smoke bomb', grab: 2, max: 4, cooldown: 1, colour: '#ff8a2a' },
  shark: { name: 'Dust shark', grab: 2, max: 4, cooldown: 1.2, colour: '#d9a46a' },
  smoke: { name: 'Smoke trail', grab: 3, max: 6, cooldown: 0.5, colour: '#f1e6ff' },
  shield: { name: 'Force shield', grab: 2, max: 4, cooldown: 0.5, colour: '#7fb8ff' },
};

/** A racer's life, and what each hit takes from it. */
export const LIFE = 100;
export const DAMAGE = {
  LASER: 20,
  SHOT: 45,
  SHARK: 60,
  /** Per second in your smoke. */
  SMOKE: 8,
  /** Per second in a smoke bomb's cloud, and to all inside it when it bursts. */
  BOMB: 14,
  BOMB_HIT: 30,
  /** Your push move landing on one. */
  PUSH: 30,
  /** A bump: per m/s of closing speed. */
  BUMP: 1.6,
};

export interface Arsenal {
  ammo: Record<Arm, number>;
  /** The power the button fires (null with no ammo at all). */
  pick: Arm | null;
  /** When each last fired (s). */
  firedAt: Record<Arm, number>;
}

const zero = (v: number) => ({ laser: v, shot: v, bomb: v, shark: v, smoke: v, shield: v });

export const EMPTY_ARSENAL: Arsenal = { ammo: zero(0), pick: null, firedAt: zero(-99) };

/** A power gained: its ammo added up to its most, and picked if nothing was. */
export function grant(a: Arsenal, arm: Arm): Arsenal {
  const ammo = { ...a.ammo, [arm]: Math.min(ARM[arm].max, a.ammo[arm] + ARM[arm].grab) };
  return { ...a, ammo, pick: a.pick && a.ammo[a.pick] > 0 ? a.pick : arm };
}

/** The next power with ammo, after the picked one (the Z key). */
export function nextArm(a: Arsenal): Arsenal {
  const held = ARMS.filter((x) => a.ammo[x] > 0);
  if (!held.length) return { ...a, pick: null };
  const i = a.pick ? held.indexOf(a.pick) : -1;
  return { ...a, pick: held[(i + 1) % held.length] };
}

/** Fires the picked power at t: one ammo spent, the next power picked once it runs out. Null if
 * there is nothing to fire or it is still cooling. */
export function fire(a: Arsenal, t: number): { a: Arsenal; arm: Arm } | null {
  const arm = a.pick;
  if (!arm || a.ammo[arm] <= 0 || t - a.firedAt[arm] < ARM[arm].cooldown) return null;
  const ammo = { ...a.ammo, [arm]: a.ammo[arm] - 1 };
  let next: Arsenal = { ammo, pick: arm, firedAt: { ...a.firedAt, [arm]: t } };
  if (ammo[arm] <= 0) next = nextArm({ ...next, pick: arm });
  return { a: next, arm };
}

/* ── The fire orbs on the road ─────────────────────────────── */

/** One stands each EVERY m, AHEAD of the start line, at one of three places across; how near (m,
 * along and across) grabs it, how high it floats, how long it takes to come back once taken (s). */
export const ORB = { EVERY: 520, FROM: 260, ACROSS: 5, GRAB: 3.2, GRAB_U: 2.8, UP: 1.3, BACK: 25 };

export interface Orb {
  k: number;
  s: number;
  u: number;
}

/** A small integer hash, the same on every machine. */
function mix(a: number, b: number): number {
  let h = (Math.imul(a | 0, 0x9e3779b1) ^ Math.imul(b | 0, 0x85ebca77)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
  return (h ^ (h >>> 13)) >>> 0;
}

/** The orbs from s0 to s1 (`skip` true where none may stand: a jump's gap). */
export function orbsBetween(s0: number, s1: number, skip?: (s: number) => boolean): Orb[] {
  const out: Orb[] = [];
  const first = Math.max(0, Math.ceil((s0 - ORB.FROM) / ORB.EVERY));
  for (let k = first; ORB.FROM + k * ORB.EVERY <= s1; k++) {
    const s = ORB.FROM + k * ORB.EVERY;
    if (skip?.(s)) continue;
    out.push({ k, s, u: ((mix(k, 7) % 3) - 1) * ORB.ACROSS });
  }
  return out;
}

/** Whether a racer at (s, u) grabs the orb. */
export function grabs(o: Orb, s: number, u: number): boolean {
  return Math.abs(s - o.s) < ORB.GRAB && Math.abs(u - o.u) < ORB.GRAB_U;
}

/** What orb k gives (taken for the n-th time): every power, the shield and the smoke a little
 * rarer. Always the same for the same orb and grab. */
const WEIGHTS: [Arm, number][] = [
  ['laser', 3],
  ['shot', 3],
  ['bomb', 2],
  ['shark', 2],
  ['smoke', 2],
  ['shield', 2],
];
export function orbGives(k: number, n: number): Arm {
  const total = WEIGHTS.reduce((a, [, w]) => a + w, 0);
  let r = mix(k, n + 101) % total;
  for (const [arm, w] of WEIGHTS) {
    if (r < w) return arm;
    r -= w;
  }
  return 'laser';
}

/* ── The roller ────────────────────────────────────────────── */

/** The casino roller: how long it spins (s), how many symbols pass, and how long it shows what it
 * landed on (s). It slows as it goes, each symbol a click. */
export const ROLL = { SPIN: 1.4, PASS: 18, SHOW: 1.6 };

/** How far through its symbols the roller is `since` s after a grab (0 to PASS, easing out), and
 * how many clicks so far. */
export function rollAt(since: number): { pos: number; clicks: number; done: boolean } {
  const k = Math.min(1, Math.max(0, since / ROLL.SPIN));
  const pos = ROLL.PASS * (1 - (1 - k) ** 3);
  return { pos, clicks: Math.floor(pos), done: k >= 1 };
}

/** The symbol showing at roller position `pos`, landing on `result` at the end. */
export function rollSymbol(pos: number, result: Arm): Arm {
  const i = ARMS.indexOf(result);
  const back = Math.round(ROLL.PASS - pos);
  return ARMS[(((i - back) % ARMS.length) + ARMS.length) % ARMS.length];
}

/* ── What each attack hits ─────────────────────────────────── */

/** The laser: a straight beam ahead along the road, out to REACH m; it hits the nearest racer in
 * front within WIDE m of your line. */
export const LASER = { REACH: 260, WIDE: 3.2, SHOW: 0.25 };

export interface Target {
  /** Its gap ahead of you along the road (m) and its offset across from your line (m). */
  ds: number;
  du: number;
}

/** Which racer the laser hits (an index into `targets`), or -1. */
export function laserHit(targets: readonly Target[]): number {
  let best = -1;
  for (let i = 0; i < targets.length; i++) {
    const { ds, du } = targets[i];
    if (ds < 1 || ds > LASER.REACH || Math.abs(du) > LASER.WIDE + ds * 0.004) continue;
    if (best < 0 || ds < targets[best].ds) best = i;
  }
  return best;
}

/** The explosive shot: flies ahead along the road at SPEED m/s faster than you, bursts within NEAR
 * m of a racer or after LIFE s, and its blast takes life from all within RADIUS m. */
export const SHOT = { SPEED: 90, NEAR: 4, LIFE: 3, RADIUS: 9 };

/** The smoke bomb (2026-12-06: "a smoke bomb like the orange smoke bubbles from the pyres at the
 * start; it attacks someone in front of you, but then you have to pass through the smoke"): lobbed
 * at the nearest racer ahead within SEEK m, SPEED m/s faster than you on an arc ARC m high; it bursts
 * on them (within NEAR m) or after LIFE s, into a cloud R m round that hangs CLOUD s. A rival in it
 * loses DAMAGE.BOMB life a second and SLOW of its speed a second; you, driving through after,
 * YOU_SLOW (less: you threw it). */
export const BOMB = {
  SEEK: 420,
  SPEED: 75,
  ARC: 9,
  NEAR: 4,
  LIFE: 4,
  R: 9,
  CLOUD: 7,
  SLOW: 0.55,
  YOU_SLOW: 0.25,
  /** The share of speed the burst knocks off those it catches. */
  JOLT: 0.3,
  PUFFS: 48,
};

/** Whether (ds, du) m from a cloud's middle is inside it. */
export function inCloud(ds: number, du: number): boolean {
  return Math.hypot(ds, du) < BOMB.R;
}

/** Puff j of a bomb's cloud `tau` s after it burst: its offset from the middle (along, across, up,
 * m), its size (m) and its heat (1 orange-yellow to 0 dark red), or null once gone. Like the start
 * pyres' bursts, but it billows out and then hangs, thinning, for the cloud's life. */
export function cloudPuff(
  j: number,
  tau: number,
): { a: number; c: number; z: number; size: number; heat: number } | null {
  const h = (n: number) => {
    const x = Math.sin(j * 127.1 + n * 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  const life = BOMB.CLOUD * (0.75 + 0.25 * h(1));
  if (tau < 0 || tau > life) return null;
  const k = tau / life;
  const yaw = h(2) * Math.PI * 2;
  const reach = BOMB.R * (0.25 + 0.75 * Math.sqrt(h(3)));
  const out = reach * (1 - Math.exp(-tau * 3));
  return {
    a: Math.cos(yaw) * out + Math.sin(tau * 0.7 + j) * 0.4,
    c: Math.sin(yaw) * out,
    z: 0.6 + h(4) * 3.5 * (1 - Math.exp(-tau * 2)) + 0.25 * tau,
    size: (1.1 + 1.6 * h(5)) * Math.min(1, tau * 5) * (1 - k * k * 0.7),
    heat: Math.max(0, 1 - tau * 0.9) * 0.6 + 0.4 * (1 - k),
  };
}

/** The dust shark: skims the road to the nearest racer ahead within SEEK m, SPEED m/s faster than
 * you, for at most LIFE s; it bites within BITE m. */
export const SHARK = { SEEK: 600, SPEED: 70, LIFE: 6, BITE: 2.5 };

/** The nearest racer ahead the shark goes for (an index), or -1. */
export function sharkTarget(targets: readonly Target[]): number {
  let best = -1;
  for (let i = 0; i < targets.length; i++) {
    const { ds } = targets[i];
    if (ds < 2 || ds > SHARK.SEEK) continue;
    if (best < 0 || ds < targets[best].ds) best = i;
  }
  return best;
}

/** The smoke trail: each charge lays puffs behind you for LAST s; a puff stays LIFE s, as wide as
 * WIDE m; a racer in it loses SLOW of its speed each second and DAMAGE.SMOKE life. */
export const SMOKE = { LAST: 3, LIFE: 6, WIDE: 4.5, SLOW: 0.35, EVERY: 0.06 };

/** The force shield: on for LAST s; while on, a rival's laser glances off and a bump throws only
 * them. */
export const SHIELD = { LAST: 6 };

/** The rivals fire back: a racer behind you within REACH m and lined up within WIDE m takes a shot
 * every EVERY s or so; it knocks SLOW of your speed unless you are shielded. */
export const RIVAL_LASER = { REACH: 140, WIDE: 3, EVERY: 11, SLOW: 0.18 };

/** Whether racer i (by a 0–1 draw for this second) fires at you: behind you, near, lined up. */
export function rivalFires(gap: number, du: number, draw: number): boolean {
  return (
    gap < -6 &&
    gap > -RIVAL_LASER.REACH &&
    Math.abs(du) < RIVAL_LASER.WIDE &&
    draw < 1 / RIVAL_LASER.EVERY
  );
}

/** Life after a hit (never below 0). */
export function hurt(life: number, damage: number): number {
  return Math.max(0, life - damage);
}

/** The life a bump takes: from its closing speed (m/s). */
export function bumpDamage(closing: number): number {
  return closing > 3 ? DAMAGE.BUMP * closing : 0;
}
