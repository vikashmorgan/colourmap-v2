/**
 * Your ship in free roam (docs/specs/drive-free-roam.md, "Your ship"). Asked 2026-12-29: "it needs to
 * keep flying at the same height … infinite boost, and when I keep boosting, it goes even faster …
 * and still ability to shoot, just for fun", "to explore fast the whole map and see it from above".
 * It flies by itself from the first moment, keeps the height you leave it at, and goes faster for as
 * long as you hold the boost. Pure: no three.js.
 */

import type { Vec2 } from './lizard-ride';
import { ROAM } from './roam-land';
import type { Sky } from './roam-sky';
import { forwardOf, type Vec3, wrapAngle } from './space';

/** Metres a second: by itself, what the boost kicks it to at once, and the most it works up to. */
export const SHIP_CRUISE = 130;
export const SHIP_KICK = 280;
export const SHIP_TOP = 900;
/** How fast it gets to the kick, and goes on from there (m/s each second). */
const KICK = 320;
const PULL = 80;
/** Past this it breaks the sound barrier, once a boost. */
export const SHIP_SONIC = 343;
/** It goes over what stands in its way by itself, but for when you dived in under LOW metres to fly
 * between things: then only faster than OVER. */
const OVER = 200;
const LOW = 45;

/** The height it takes off to by itself, and the highest it goes over the desert (m). */
export const TAKE_OFF = 60;
export const SHIP_CEILING = 1800;
/** The air it keeps under it, and its half width (m). */
const CLEAR = 11;
const WIDE = 5;

const NOSE = 0.75;
/** Radians a second at cruise, and at its fastest. */
const TURN = { slow: 1.15, fast: 0.8 };
/** Seconds ahead it looks for what stands in the way, and how steep it is ready to climb for it. */
const AHEAD = 1.8;
const STEEP = 0.35;

export const SHIP_GUN = { every: 0.12, speed: 700, life: 2.6 };

export interface ShipPad {
  /** -1 left to 1 right, and -1 dive to 1 climb. */
  x: number;
  y: number;
  boost: boolean;
  fire: boolean;
}
export const HANDS_OFF: ShipPad = { x: 0, y: 0, boost: false, fire: false };

export type ShipEvent =
  | { type: 'boost' | 'sonic' | 'shot' }
  | { type: 'bump'; hard: number }
  | { type: 'hit'; pos: Vec3; far: number };

export interface ShipBolt {
  pos: Vec3;
  vel: Vec3;
  life: number;
}

export interface RoamShip {
  pos: Vec3;
  yaw: number;
  /** The nose, + up; what you ask of it, not the ground it goes over by itself. */
  pitch: number;
  speed: number;
  /** Radians a second, + to the left. */
  turn: number;
  vy: number;
  /** The height it keeps when you let go. */
  level: number;
  /** You dived down among things, and have not climbed out. */
  low: boolean;
  boosting: boolean;
  sonic: boolean;
  cool: number;
  bolts: ShipBolt[];
  events: ShipEvent[];
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const ease = (v: number, to: number, k: number, dt: number) =>
  v + (to - v) * (1 - Math.exp(-k * dt));

export function newShip(sky: Sky, [x, z]: Vec2, yaw: number): RoamShip {
  const floor = sky.land.floor(x, z);
  return {
    pos: [x, floor + CLEAR, z],
    yaw,
    pitch: 0,
    speed: SHIP_CRUISE * 0.5,
    turn: 0,
    vy: 0,
    level: floor + TAKE_OFF,
    low: false,
    boosting: false,
    sonic: false,
    cool: 0,
    bolts: [],
    events: [],
  };
}

/** How high it must be now to be over what lies ahead when it gets there. */
function needed(s: RoamShip, sky: Sky): number {
  const far = s.speed * AHEAD;
  const n = Math.max(4, Math.ceil(far / 20));
  const step = far / n;
  const [dx, dz] = [Math.sin(s.yaw) * step, Math.cos(s.yaw) * step];
  const { land } = sky;
  const deep = sky.deep(s.pos);
  let need = land.floor(s.pos[0], s.pos[2]) + CLEAR;
  if (sky.top(s.pos[0], s.pos[2], WIDE) + WIDE < s.pos[1])
    need = Math.max(need, sky.top(s.pos[0], s.pos[2], WIDE) + CLEAR);
  let at: Vec2 = [s.pos[0], s.pos[2]];
  for (let i = 1; i <= n; i++) {
    at = [at[0] + dx, at[1] + dz];
    // Down in the canyon it will turn along the walls, so they are no ground ahead.
    if (deep) at = land.hold(at, WIDE, s.pos[1]);
    const floor = land.floor(...at);
    const top = !deep && (!s.low || s.speed > OVER) ? sky.top(...at, WIDE) : floor;
    // A tower too tall to get over in time is something to go round.
    const high = top - s.pos[1] > i * step + 60 ? floor : top;
    // Over it a moment before it is there.
    const run = Math.max(0, i * step - s.speed * 0.3);
    need = Math.max(need, high + CLEAR - run * STEEP);
  }
  return need;
}

/** Past the edge of the map it comes round by itself: 0 inside, 1 well out. */
function outside(s: RoamShip, sky: Sky): number {
  const d = Math.hypot(s.pos[0] - ROAM.x, s.pos[2] - ROAM.z);
  return d < ROAM.r || sky.deep(s.pos) ? 0 : clamp((d - ROAM.r) / 400, 0, 1);
}

export function stepShip(s: RoamShip, sky: Sky, pad: ShipPad, dt: number) {
  if (dt <= 0) return;
  const out = outside(s, sky);
  if (pad.boost && !s.boosting) s.events.push({ type: 'boost' });
  s.boosting = pad.boost;
  if (pad.boost && out < 1)
    s.speed = Math.min(SHIP_TOP, s.speed + (s.speed < SHIP_KICK ? KICK : PULL) * dt);
  else s.speed = ease(s.speed, SHIP_CRUISE, out > 0 ? 1.6 : 0.8, dt);
  if (!s.sonic && s.speed > SHIP_SONIC) s.events.push({ type: 'sonic' });
  if (s.speed > SHIP_SONIC) s.sonic = true;
  else if (s.speed < SHIP_KICK) s.sonic = false;

  const fast = clamp((s.speed - SHIP_CRUISE) / (SHIP_TOP - SHIP_CRUISE), 0, 1);
  const most = TURN.slow + (TURN.fast - TURN.slow) * fast;
  const home = wrapAngle(Math.atan2(ROAM.x - s.pos[0], ROAM.z - s.pos[2]) - s.yaw);
  const asked = -clamp(pad.x, -1, 1) * (1 - out) + clamp(home * 1.5, -1, 1) * out;
  s.turn = ease(s.turn, asked * most, 5, dt);
  s.yaw = wrapAngle(s.yaw + s.turn * dt);

  // Near the ceiling the nose comes down by itself.
  const room = sky.land.floor(s.pos[0], s.pos[2]) + SHIP_CEILING - s.pos[1];
  const nose = Math.min(clamp(pad.y, -1, 1) * NOSE, clamp(room / 200, 0, 1) * NOSE);
  s.pitch = ease(s.pitch, nose, 4.5, dt);
  let rise = clamp(Math.sin(s.pitch) * s.speed, -260, 320);
  if (pad.y !== 0 || Math.abs(s.pitch) > 0.04) s.level = s.pos[1];
  else rise += clamp((s.level - s.pos[1]) * 1.1, -50, 40);
  if (pad.y > 0) s.low = false;
  else if (pad.y < 0 && s.pos[1] - sky.land.floor(s.pos[0], s.pos[2]) < LOW) s.low = true;
  const need = needed(s, sky);
  if (s.pos[1] < need) rise = Math.max(rise, Math.min(520, (need - s.pos[1]) * 7));
  // A dive flattens out over the ground instead of hitting it.
  else rise = Math.max(rise, (need - s.pos[1]) * 3);

  // Climbing takes some of its way; skimming the ground with the nose down takes none.
  const go = Math.sqrt(Math.max(0.36 * s.speed ** 2, s.speed ** 2 - rise ** 2));
  const n = Math.max(1, Math.ceil((s.speed * dt) / 9));
  const old = s.pos[1];
  let hard = 0;
  for (let i = 0; i < n; i++) {
    const to: Vec3 = [
      s.pos[0] + (Math.sin(s.yaw) * go * dt) / n,
      s.pos[1] + (rise * dt) / n,
      s.pos[2] + (Math.cos(s.yaw) * go * dt) / n,
    ];
    const at = sky.hold(to, WIDE);
    const [px, pz] = [at[0] - to[0], at[2] - to[2]];
    const push = Math.hypot(px, pz);
    s.pos = at;
    if (push < 0.01) continue;
    // Off a wall it is turned along it, so it never hangs there.
    const into = -(Math.sin(s.yaw) * px + Math.cos(s.yaw) * pz) / push;
    if (into <= 0) continue;
    const away = wrapAngle(Math.atan2(px, pz) - s.yaw);
    s.yaw = wrapAngle(s.yaw + (away < 0 ? -1 : 1) * Math.min(Math.abs(away), 0.05 + 0.3 * into));
    s.speed = Math.max(SHIP_CRUISE * 0.6, s.speed * (1 - 0.12 * into));
    hard = Math.max(hard, into);
  }
  if (hard > 0.35) s.events.push({ type: 'bump', hard });
  s.vy = (s.pos[1] - old) / dt;

  shoot(s, sky, pad.fire, dt);
}

function shoot(s: RoamShip, sky: Sky, fire: boolean, dt: number) {
  s.cool = Math.max(0, s.cool - dt);
  if (fire && s.cool === 0) {
    s.cool = SHIP_GUN.every;
    // Its guns look down a little, the more the higher it is, so that there is something to hit.
    const high = s.pos[1] - sky.land.floor(s.pos[0], s.pos[2]);
    const f = forwardOf(s.yaw, s.pitch);
    const aim = forwardOf(s.yaw, s.pitch - clamp(high / 500, 0.05, 0.55));
    const vel = [0, 1, 2].map((k) => aim[k] * SHIP_GUN.speed + f[k] * s.speed) as Vec3;
    for (const across of [-2.2, 2.2])
      s.bolts.push({
        pos: [
          s.pos[0] + f[0] * 5 + Math.cos(s.yaw) * across,
          s.pos[1] + f[1] * 5,
          s.pos[2] + f[2] * 5 - Math.sin(s.yaw) * across,
        ],
        vel: [...vel],
        life: SHIP_GUN.life,
      });
    s.events.push({ type: 'shot' });
  }
  s.bolts = s.bolts.filter((b) => {
    b.life -= dt;
    const n = Math.max(1, Math.ceil((Math.hypot(...b.vel) * dt) / 10));
    for (let i = 0; i < n; i++) {
      b.pos = [0, 1, 2].map((k) => b.pos[k] + (b.vel[k] * dt) / n) as Vec3;
      const [x, y, z] = sky.hold(b.pos, 0.2);
      if (x === b.pos[0] && y === b.pos[1] && z === b.pos[2]) continue;
      const far = Math.hypot(x - s.pos[0], y - s.pos[1], z - s.pos[2]);
      s.events.push({ type: 'hit', pos: [x, y, z], far });
      return false;
    }
    return b.life > 0;
  });
}

export const takeShipEvents = (s: RoamShip): ShipEvent[] => s.events.splice(0);
