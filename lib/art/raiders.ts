/**
 * The Scavengers as what comes at you on foot (docs/specs/drive-story.md, "How they fight"): men with
 * bats, wrenches and chains, one with a gun, Treads with his hammer, and the warlord on the roof of
 * the Red Lamp Station. Everything they do is shown before it lands, so a roll or a step aside
 * answers it. Pure rules: no three.js.
 */

import type { Foe, Land, Vec2 } from './lizard-ride';
import type { CrabSpec, Vec3 } from './space-crabs';

export type RaiderKind = 'scavenger' | 'gunner' | 'treads' | 'warlord';
export const RAIDERS: Record<RaiderKind, CrabSpec> = {
  scavenger: { hp: 18, speed: 6.4, r: 0.9, mid: 1.3, reach: 2.7, shove: 1.8 },
  gunner: { hp: 16, speed: 5.2, r: 0.9, mid: 1.3, reach: 0, shove: 1 },
  treads: { hp: 95, speed: 4.6, r: 1.2, mid: 1.5, reach: 3.6, shove: 5 },
  warlord: { hp: 115, speed: 6, r: 1.2, mid: 1.6, reach: 3.6, shove: 5 },
};
export const isRaider = (v: unknown): v is RaiderKind => typeof v === 'string' && v in RAIDERS;
export const RAIDER_BITE: Record<RaiderKind, number> = {
  scavenger: 9,
  gunner: 14,
  treads: 20,
  warlord: 18,
};

/** A blow: back it goes, and lands `at` of the way in (s). */
export const BLOW: Record<RaiderKind, { time: number; at: number }> = {
  scavenger: { time: 0.85, at: 0.58 },
  gunner: { time: 1, at: 1 },
  treads: { time: 1.35, at: 0.62 },
  warlord: { time: 1, at: 0.58 },
};
/** After a blow he backs off this long; and this many may be at you at once, the others circle. */
const REST: Record<RaiderKind, number> = { scavenger: 1.1, gunner: 0.8, treads: 1.3, warlord: 0.7 };
export const AT_YOU = 2;
const CIRCLE = 7;
/** The gun: how far off he stays, how long the line of his aim is on you, for how much of that it
 * still follows you, how wide of it you are safe, and how long he loads. */
export const PISTOL = {
  near: 9,
  far: 17,
  aim: 1.25,
  follow: 0.72,
  wide: 0.75,
  load: 2.2,
  up: 1.75,
};
/** The big ones leap: from how far, how long they gather, fly, how high, and how wide it lands. */
export const POUNCE = { near: 6.5, far: 15, wind: 0.55, fly: 0.7, high: 3.4, wide: 3.4, every: 6 };
/** Knocked down, he gets up after this long; beaten, he lies there this long (s). */
export const UP_AGAIN = 2.6;
export const DOWN_TIME = 2.4;

export type RaiderAct = 'come' | 'blow' | 'rest' | 'aim' | 'pounce' | 'floored';
export type RaiderWhat = 'aim' | 'shot' | 'miss' | 'swing' | 'slam';
export interface RaiderMind {
  act: RaiderAct;
  /** Seconds until he may come, shoot, or leap again. */
  wait: number;
  leap: number;
  /** Where his gun points, or where his leap comes down. */
  mark: Vec2;
  from: Vec2;
}
export const newRaider = (): RaiderMind => ({
  act: 'come',
  wait: 0,
  leap: 2.5,
  mark: [0, 0],
  from: [0, 0],
});

/** He starts on the ground. */
export function floor(c: Foe) {
  if (!c.raider) return;
  c.raider.act = 'floored';
  c.state = 'back';
  c.since = 0;
}

/** What he knows of you, and what he may do. */
export interface Mark {
  pos: Vec2;
  y: number;
  over: boolean;
  others: Foe[];
  rand(): number;
  bite(cost: number): void;
  tell(what: RaiderWhat, from: Vec3, to: Vec3): void;
}

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** How far `p` lies from the line on from `a` through `b`. */
export function offLine(a: Vec2, b: Vec2, p: Vec2): number {
  const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
  const l = Math.hypot(dx, dz) || 1;
  const [px, pz] = [p[0] - a[0], p[1] - a[1]];
  // Behind the gun nothing is hit.
  if (px * dx + pz * dz < 0) return Number.POSITIVE_INFINITY;
  return Math.abs(px * dz - pz * dx) / l;
}

const isBig = (c: Foe) => c.kind === 'treads' || c.kind === 'warlord';
const busy = (c: Foe) => c.raider?.act === 'blow' || c.raider?.act === 'pounce';

function turnTo(c: Foe, m: RaiderMind, act: RaiderAct) {
  m.act = act;
  c.since = 0;
  c.state =
    act === 'blow' || act === 'aim'
      ? 'snap'
      : act === 'pounce'
        ? 'leap'
        : act === 'come'
          ? 'run'
          : 'back';
}

/** One step of a living Scavenger. */
export function stepRaider(c: Foe, m: RaiderMind, land: Land, you: Mark, dt: number) {
  const kind = c.kind as RaiderKind;
  const spec = RAIDERS[kind];
  const was = c.since;
  c.since += dt;
  c.hurt = Math.max(0, c.hurt - dt * 6);
  m.wait = Math.max(0, m.wait - dt);
  m.leap = Math.max(0, m.leap - dt);
  const [dx, dz] = [you.pos[0] - c.pos[0], you.pos[1] - c.pos[1]];
  const d = Math.hypot(dx, dz) || 1;
  const to: Vec2 = [dx / d, dz / d];
  const past = (t: number) => was < t && c.since >= t;
  const turn = (at: Vec2, rate: number) => {
    const off = wrap(Math.atan2(at[0] - c.pos[0], at[1] - c.pos[1]) - c.yaw);
    c.yaw = wrap(c.yaw + clamp(off, -rate * dt, rate * dt));
  };
  /** Metres a second toward you, and round you. */
  let [go, side] = [0, 0];
  switch (m.act) {
    case 'floored':
      if (c.since > UP_AGAIN) turnTo(c, m, 'come');
      break;
    case 'come': {
      turn(you.pos, 7);
      if (you.over) break;
      if (kind === 'gunner') {
        // He keeps his distance, and stops to shoot.
        go = d > PISTOL.far ? 1 : d < PISTOL.near ? -0.9 : 0;
        side = c.side * 0.5;
        if (m.wait === 0 && d < PISTOL.far + 4) {
          m.mark = [...you.pos];
          turnTo(c, m, 'aim');
          you.tell('aim', muzzle(c), [you.pos[0], you.y + 1.3, you.pos[1]]);
        }
        break;
      }
      if (isBig(c) && m.leap === 0 && d > POUNCE.near && d < POUNCE.far) {
        m.from = [...c.pos];
        // Just short of you: whoever stands still is under it.
        m.mark = [you.pos[0] - to[0] * 0.8, you.pos[1] - to[1] * 0.8];
        turnTo(c, m, 'pounce');
        break;
      }
      const at = you.others.filter((o) => o !== c && busy(o)).length;
      const free = m.wait === 0 && (isBig(c) || at < AT_YOU);
      if (free && d < spec.reach) {
        turnTo(c, m, 'blow');
        you.tell('swing', muzzle(c), [you.pos[0], you.y + 1.3, you.pos[1]]);
        break;
      }
      const near = free ? spec.reach * 0.8 : CIRCLE;
      go = clamp((d - near) * 0.8, -0.6, 1);
      side = free ? 0.25 * c.side : 0.55 * c.side;
      c.turnAt -= dt;
      if (c.turnAt <= 0) {
        c.side = -c.side;
        c.turnAt = 1.2 + you.rand() * 2;
      }
      break;
    }
    case 'blow': {
      const { time, at } = BLOW[kind];
      // Until it falls he still turns with you; then he goes where he swung.
      if (c.since < time * at * 0.7) turn(you.pos, 5);
      if (c.since > time * at * 0.6 && c.since < time * at) go = d > 1.6 ? 0.9 : 0;
      const ahead = Math.abs(wrap(Math.atan2(dx, dz) - c.yaw)) < 0.9;
      if (past(time * at) && ahead && d < spec.reach + 0.4) you.bite(RAIDER_BITE[kind]);
      if (c.since >= time) {
        turnTo(c, m, 'rest');
        m.wait = REST[kind] + you.rand() * 0.8;
      }
      break;
    }
    case 'rest':
      turn(you.pos, 5);
      go = -0.45;
      side = c.side * 0.4;
      if (c.since > REST[kind]) turnTo(c, m, 'come');
      break;
    case 'aim': {
      // The line follows you, then stands still: that is when to move.
      if (c.since < PISTOL.aim * PISTOL.follow) m.mark = [...you.pos];
      turn(m.mark, 9);
      if (you.over) turnTo(c, m, 'come');
      if (c.since < PISTOL.aim) break;
      const hit = offLine(c.pos, m.mark, you.pos) < PISTOL.wide;
      const l = Math.hypot(m.mark[0] - c.pos[0], m.mark[1] - c.pos[1]) || 1;
      const far = hit ? d : 60;
      const end: Vec3 = [
        c.pos[0] + ((m.mark[0] - c.pos[0]) / l) * far,
        you.y + 1.3,
        c.pos[1] + ((m.mark[1] - c.pos[1]) / l) * far,
      ];
      you.tell(hit ? 'shot' : 'miss', muzzle(c), end);
      if (hit) you.bite(RAIDER_BITE.gunner);
      m.wait = PISTOL.load + you.rand();
      turnTo(c, m, 'rest');
      break;
    }
    case 'pounce': {
      const u = clamp((c.since - POUNCE.wind) / POUNCE.fly, 0, 1);
      turn(m.mark, 6);
      c.pos = land.hold(
        [m.from[0] + (m.mark[0] - m.from[0]) * u, m.from[1] + (m.mark[1] - m.from[1]) * u],
        1,
        c.y,
      );
      c.y = land.floor(...c.pos) + POUNCE.high * Math.sin(u * Math.PI);
      if (u < 1) return;
      const flat: Vec3 = [c.pos[0], land.floor(...c.pos), c.pos[1]];
      you.tell('slam', flat, flat);
      if (Math.hypot(you.pos[0] - c.pos[0], you.pos[1] - c.pos[1]) < POUNCE.wide)
        you.bite(RAIDER_BITE[kind]);
      m.leap = POUNCE.every * (0.8 + 0.5 * you.rand());
      m.wait = REST[kind];
      turnTo(c, m, 'rest');
      break;
    }
  }
  // They keep out of each other's way.
  let [ax, az] = [0, 0];
  for (const o of you.others) {
    if (o === c || o.state === 'pop' || !o.raider) continue;
    const [ox, oz] = [c.pos[0] - o.pos[0], c.pos[1] - o.pos[1]];
    const od = Math.hypot(ox, oz);
    const min = 2.3;
    if (od < 0.01 || od >= min) continue;
    ax += (ox / od) * (min - od) * 4;
    az += (oz / od) * (min - od) * 4;
  }
  const v = spec.speed;
  c.pos = land.hold(
    [
      c.pos[0] + ((to[0] * go + to[1] * side) * v + c.push[0] + ax) * dt,
      c.pos[1] + ((to[1] * go - to[0] * side) * v + c.push[1] + az) * dt,
    ],
    0.8,
    c.y,
  );
  c.y = land.floor(...c.pos);
  const fade = Math.exp(-6 * dt);
  c.push = [c.push[0] * fade, c.push[1] * fade];
}

/** Where his gun is: at the end of his arm. */
export function muzzle(c: Pick<Foe, 'pos' | 'y' | 'yaw'>): Vec3 {
  return [c.pos[0] + Math.sin(c.yaw) * 0.9, c.y + PISTOL.up, c.pos[1] + Math.cos(c.yaw) * 0.9];
}
