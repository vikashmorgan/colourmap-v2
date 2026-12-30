/**
 * The scorpions of the Mars dunes (docs/specs/drive-lizard.md, "Scorpions"). Pure rules: no three.js.
 *
 * One hides deep in the sand with only the tip of its sting out. Come near and it tunnels at you,
 * bursts out, and hunts you with its claws and its tail. They keep out of the waves: any quiet
 * stretch of desert may hold one.
 */

import type { Foe, Land, Vec2 } from './lizard-ride';
import type { Vec3 } from './space-crabs';

/** How deep it hides: just the tip of its sting stands out of the sand (m). */
export const UNDER = 4.6;
/** It feels you from this near, or loses patience after `patience` seconds. */
export const WAKE = { near: 45, patience: 7 };
/** Under the sand: how fast, how near it comes up, and the longest it digs. */
export const TUNNEL = { speed: 20, near: 11, time: 4 };
/** Out of the sand: how long it takes, and how high it is thrown over it. */
export const RISE = { time: 0.7, high: 1.5 };
/** It keeps `near` off, and whatever runs into it shoves it `wide` away. It works its way round to
 * `side` radians off your nose, so that you see it come. Further round than `back` it does not strike,
 * and after `lost` seconds there it goes under, to come up ahead. */
export const HUNT = {
  speed: 12,
  turn: 3.2,
  near: 4.5,
  wide: 3,
  round: 22,
  side: 0.8,
  back: 1.7,
  lost: 1.2,
};
/** One snip of the claws, landing `at` of the way in, then `every` seconds of circling. */
export const SNIP = { time: 0.55, at: 0.5, reach: 5.5, cost: 8, every: 0.9 };
/**
 * The tail: it draws back for `wind` seconds with its eye on one place, then stabs there. Whoever
 * has moved `wide` away from it is safe. Then it stands `stuck`, or `missed` when it met only sand:
 * its sting is deep in it, and every shot at it counts twice. It lets `every` seconds pass.
 */
export const STING = {
  wind: 0.75,
  stab: 0.16,
  stuck: 0.9,
  missed: 1.7,
  reach: 10,
  wide: 2.6,
  every: 2.6,
  cost: 18,
};
/** How far its sting reaches ahead of its middle as it stabs (m). */
export const STAB = 3.2;
/** Hurt below this much of its life it digs in, once, and comes up somewhere else. */
const FLEE = 0.5;
const DIVE = 0.55;
/** Once under it goes deeper, sting and all, and comes up this far ahead of you (m). */
const DEEPER = 2.5;
const AGAIN = { near: 36, far: 50, wide: 0.5 };

/** The first hides this many seconds into a ride, and the next this long after one is gone. */
export const FIRST_DEN = 11;
export const NEXT_DEN = { ride: 26, game: 15 };
/** How far ahead of you one hides (m), and how far to the side (radians). */
const DEN = { near: 58, far: 92, wide: 0.55 };

/** How many may be about at once. */
export const densOf = (game: boolean, wave: number) => (!game || wave < 3 ? 1 : wave < 6 ? 2 : 3);

export type ScorpionAct = 'lurk' | 'tunnel' | 'burst' | 'hunt' | 'snip' | 'sting' | 'dive';
export interface Scorpion {
  act: ScorpionAct;
  /** Seconds until it may sting again, and snip again. */
  cool: number;
  rest: number;
  /** Where the tail will come down. */
  mark: Vec2;
  /** Seconds it has been behind your back. */
  behind: number;
  /** It has dug in once to get away. */
  fled: boolean;
  /** The life it began with. */
  full: number;
  /** Its last sting met only sand. */
  missed: boolean;
}
export type ScorpionWhat = 'stir' | 'burst' | 'stab' | 'dive';

/** What it knows of you, and what it may do to you. */
export interface Prey {
  /** The part of you, or of what you ride, that is nearest to it. */
  pos: Vec2;
  /** Where you sit or stand, and the way you face. */
  you: { pos: Vec2; yaw: number };
  /** How fast you go, over the sand (m/s). */
  vel: Vec2;
  /** You are on the ground, where it can reach you. */
  low: boolean;
  /** How far out from your middle you begin (m). */
  girth: number;
  /** There is no more to hunt. */
  over: boolean;
  /** How much quicker than usual it is. */
  haste: number;
  bite(cost: number): void;
  tell(what: ScorpionWhat, pos: Vec3): void;
  rand(): number;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export const newScorpion = (full: number): Scorpion => ({
  act: 'lurk',
  cool: 0,
  rest: 0,
  mark: [0, 0],
  behind: 0,
  fled: false,
  full,
  missed: false,
});

/** A place ahead of you for one to hide: in sand, never in rock. Null when there is none. */
export function denFor(
  you: { pos: Vec2; yaw: number },
  land: Land,
  rand: () => number,
  where = DEN,
): Vec2 | null {
  for (let i = 0; i < 6; i++) {
    const a = you.yaw + (rand() - 0.5) * 2 * where.wide;
    const d = where.near + rand() * (where.far - where.near);
    const to: Vec2 = [you.pos[0] + Math.sin(a) * d, you.pos[1] + Math.cos(a) * d];
    const at = land.hold(to, 3);
    // Where it was pushed aside something stands in the way.
    if (Math.hypot(at[0] - to[0], at[1] - to[1]) > 0.01) continue;
    if (land.sand?.(...at) ?? true) return at;
  }
  return null;
}

/** How far its middle is over the sand, `t` seconds into coming up. */
export const riseAt = (t: number) => {
  const u = clamp(t / RISE.time, 0, 1);
  return -UNDER * (1 - u) ** 2 + RISE.high * Math.sin(Math.PI * u ** 1.5);
};

/** How long its sting stays where it came down (s). */
export const stuckFor = (s: Scorpion) => (s.missed ? STING.missed : STING.stuck);
/** Its sting is in the sand, and it cannot get away: now. */
export const stuck = (c: Pick<Foe, 'since'>, s: Scorpion) =>
  s.act === 'sting' && c.since > STING.wind + STING.stab;

const STATE: Record<ScorpionAct, Foe['state']> = {
  lurk: 'drop',
  tunnel: 'drop',
  burst: 'drop',
  dive: 'drop',
  hunt: 'run',
  snip: 'snap',
  sting: 'snap',
};

function turnTo(c: Foe, s: Scorpion, act: ScorpionAct) {
  s.act = act;
  c.state = STATE[act];
  c.since = 0;
  // Under the sand nothing hits it.
  c.calm = act === 'lurk' || act === 'tunnel' || act === 'dive';
}

/** One step of a living scorpion. */
export function stepScorpion(c: Foe, s: Scorpion, land: Land, prey: Prey, dt: number) {
  const was = c.since;
  c.since += dt;
  c.hurt = Math.max(0, c.hurt - dt * 6);
  s.cool = Math.max(0, s.cool - dt);
  s.rest = Math.max(0, s.rest - dt);
  const [dx, dz] = [prey.pos[0] - c.pos[0], prey.pos[1] - c.pos[1]];
  const d = Math.hypot(dx, dz) || 1;
  const here = (): Vec3 => [c.pos[0], land.floor(...c.pos), c.pos[1]];
  const past = (t: number) => was < t && c.since >= t;
  const face = (to: Vec2, rate: number) => {
    const off = wrap(Math.atan2(to[0] - c.pos[0], to[1] - c.pos[1]) - c.yaw);
    c.yaw = wrap(c.yaw + clamp(off, -rate * dt, rate * dt));
  };
  const go = (vx: number, vz: number) => {
    c.pos = land.hold([c.pos[0] + vx * dt, c.pos[1] + vz * dt], 1.8, c.y);
  };
  const { you } = prey;
  const way = Math.atan2(c.pos[0] - you.pos[0], c.pos[1] - you.pos[1]);
  // How far round from your nose it is, + to your left.
  const off = wrap(way - you.yaw);
  s.behind = Math.abs(off) > HUNT.back ? s.behind + dt : 0;
  let over = 0;
  switch (s.act) {
    case 'lurk':
      over = -UNDER;
      if (prey.over || (d > WAKE.near && c.since < WAKE.patience)) break;
      turnTo(c, s, 'tunnel');
      prey.tell('stir', here());
      break;
    case 'tunnel': {
      over = -UNDER;
      // It makes for where you will be, and comes up in time to be met.
      const speed = Math.hypot(...prey.vel);
      const lead = Math.min(0.8, d / 40);
      const to: Vec2 = [prey.pos[0] + prey.vel[0] * lead, prey.pos[1] + prey.vel[1] * lead];
      const far = Math.hypot(to[0] - c.pos[0], to[1] - c.pos[1]) || 1;
      face(to, 6);
      if (far > 5)
        go(
          ((to[0] - c.pos[0]) / far) * TUNNEL.speed * prey.haste,
          ((to[1] - c.pos[1]) / far) * TUNNEL.speed * prey.haste,
        );
      if (prey.over) turnTo(c, s, 'lurk');
      else if (
        c.since > TUNNEL.time ||
        (c.since > 0.8 && d < TUNNEL.near + speed * RISE.time * 0.6)
      ) {
        turnTo(c, s, 'burst');
        prey.tell('burst', here());
      }
      break;
    }
    case 'burst':
      face(prey.pos, 4);
      over = riseAt(c.since);
      if (c.since >= RISE.time) turnTo(c, s, 'hunt');
      break;
    case 'dive':
      over = -(UNDER + DEEPER) * Math.min(1, c.since / DIVE) ** 2;
      if (c.since < DIVE) break;
      c.pos = denFor(prey.you, land, prey.rand, AGAIN) ?? c.pos;
      turnTo(c, s, prey.over ? 'lurk' : 'tunnel');
      break;
    case 'hunt': {
      const hurt = !s.fled && c.hp < s.full * FLEE;
      if (prey.over || hurt || s.behind > HUNT.lost) {
        s.fled ||= hurt;
        turnTo(c, s, 'dive');
        prey.tell('dive', here());
        break;
      }
      face(prey.pos, HUNT.turn * prey.haste);
      const ahead = s.behind === 0 && Math.abs(wrap(Math.atan2(dx, dz) - c.yaw)) < 0.6;
      const near = d - prey.girth;
      if (ahead && s.cool === 0 && near < STING.reach) {
        // Half of the way you are going: run on and it misses, stop and it does not.
        const k = STING.wind * 0.5;
        s.mark = [prey.pos[0] + prey.vel[0] * k, prey.pos[1] + prey.vel[1] * k];
        turnTo(c, s, 'sting');
      } else if (ahead && s.rest === 0 && near < SNIP.reach) turnTo(c, s, 'snip');
      else {
        const v = (near < HUNT.near ? -0.4 : 1) * HUNT.speed * prey.haste;
        const to = (off < 0 ? -1 : 1) * HUNT.side;
        const round =
          near < HUNT.round ? clamp((to - off) * 2, -1, 1) * HUNT.speed * 0.8 * prey.haste : 0;
        const [sin, cos] = [Math.sin(c.yaw), Math.cos(c.yaw)];
        go(
          sin * v + Math.cos(way) * round + c.push[0],
          cos * v - Math.sin(way) * round + c.push[1],
        );
      }
      break;
    }
    case 'snip':
      face(prey.pos, HUNT.turn);
      if (past(SNIP.time * SNIP.at) && prey.low && d - prey.girth < SNIP.reach + 0.8)
        prey.bite(SNIP.cost);
      if (c.since >= SNIP.time) {
        s.rest = SNIP.every / prey.haste;
        turnTo(c, s, 'hunt');
      }
      break;
    case 'sting': {
      const hit = STING.wind + STING.stab;
      if (c.since < hit) {
        face(s.mark, 5);
        // In the stab it throws itself forward, so that the sting comes down on the mark.
        const far = Math.hypot(s.mark[0] - c.pos[0], s.mark[1] - c.pos[1]);
        if (c.since > STING.wind - 0.1 && far > STAB) {
          const v = Math.min((far - STAB) / Math.max(dt, hit - c.since), 45);
          go(Math.sin(c.yaw) * v, Math.cos(c.yaw) * v);
        }
      }
      if (past(hit)) {
        const at: Vec2 = [c.pos[0] + Math.sin(c.yaw) * STAB, c.pos[1] + Math.cos(c.yaw) * STAB];
        prey.tell('stab', [at[0], land.floor(...at), at[1]]);
        const off = Math.hypot(prey.pos[0] - at[0], prey.pos[1] - at[1]);
        s.missed = !(prey.low && off < STING.wide + prey.girth);
        if (!s.missed) prey.bite(STING.cost);
      }
      if (c.since >= hit + stuckFor(s)) {
        s.cool = STING.every / prey.haste;
        turnTo(c, s, 'hunt');
      }
      break;
    }
  }
  if (c.state !== 'drop') {
    const [ox, oz] = [c.pos[0] - prey.pos[0], c.pos[1] - prey.pos[1]];
    const off = Math.hypot(ox, oz) || 1;
    const k = (HUNT.wide + prey.girth) / off;
    if (k > 1 && prey.low)
      c.pos = land.hold([prey.pos[0] + ox * k, prey.pos[1] + oz * k], 1.8, c.y);
  }
  c.y = land.floor(...c.pos) + over;
  const fade = Math.exp(-6 * dt);
  c.push = [c.push[0] * fade, c.push[1] * fade];
}
