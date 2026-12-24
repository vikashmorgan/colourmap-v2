/**
 * The alien swarm (docs/specs/drive-space.md; asked 2026-12-21: "a ball of light … and the stuff
 * around could be like some sort of alien intelligence that has like these light shapes … you go
 * into a tunnel that goes through them, but then at some moment they turn against you … you have
 * to shoot a lot of tiny ships that are easy to take down").
 *
 * A ball of light off the side of the field, its drones (small rings of light) holding a slow
 * turning tunnel that leads to it. Calm, they are scenery you fly through. Shoot one, or linger
 * after meeting them, and they turn: a moment of warning, then every drone hunts you, weaving
 * round you and firing small bolts; one hit downs each. Clear them all and the ball dims; a while
 * later it wakes, calm again. Plain numbers only: components/space/swarm.ts draws it.
 */

import {
  add,
  type Battle,
  type Bolt,
  blastAround,
  dist,
  len,
  norm,
  playerOf,
  scale,
  segmentHits,
  sub,
  type Vec3,
  WORLD,
} from './space';
import { WAVE_REACH } from './space-arms';

export type SwarmMood = 'calm' | 'turning' | 'hostile' | 'gone';

export interface Drone {
  pos: Vec3;
  alive: boolean;
  /** Seconds until it may fire again (hostile). */
  cool: number;
}

export interface Swarm {
  /** The ball of light, and the way its tunnel opens (a unit vector from the ball outward). */
  core: Vec3;
  axis: Vec3;
  mood: SwarmMood;
  drones: Drone[];
  /** Whether you have come near; seconds left before they turn on their own; mood seconds. */
  met: boolean;
  fuse: number;
  moodTime: number;
  /** Drones you have downed. */
  downed: number;
}

/* ── Numbers ───────────────────────────────────────────────── */

export const SWARM_AT: Vec3 = [650 * WORLD, 420 * WORLD, -420 * WORLD];
/** The tunnel: rings of drones out from the ball, their spacing, radius and drones per ring. */
export const TUNNEL_RINGS = 6;
export const RING_GAP = 45;
export const RING_FIRST = 70;
export const RING_RADIUS = 44;
export const PER_RING = 8;
export const DRONES = TUNNEL_RINGS * PER_RING;
/** You have met them within this distance of the ball; they turn this long after. */
export const MEET_RANGE = 380;
export const FUSE = 14;
/** The warning before they attack, and the wait before the ball wakes again once cleared. */
export const TURNING = 2.2;
export const REWAKE = 45;
/** A drone: how near a bolt must pass, its speed, how close it weaves round you, its gun. */
export const DRONE_RADIUS = 3.4;
export const DRONE_SPEED = 92;
export const DRONE_ORBIT = 34;
export const DRONE_RANGE = 220;
export const DRONE_COOL = 3.2;
export const DRONE_DMG = 3;
export const DRONE_BOLT = 300;

/* ── Building ──────────────────────────────────────────────── */

/** Where a calm drone sits in the tunnel at a moment (the rings turn, each its own way). */
export function tunnelSlot(s: Pick<Swarm, 'core' | 'axis'>, i: number, t: number): Vec3 {
  const ring = Math.floor(i / PER_RING);
  const k = i % PER_RING;
  const along = RING_FIRST + ring * RING_GAP;
  const spin = (ring % 2 === 0 ? 1 : -1) * 0.25 * t;
  const a = (k / PER_RING) * Math.PI * 2 + spin + ring * 0.3;
  // Two directions square to the axis.
  const up: Vec3 = Math.abs(s.axis[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const u = norm(cross(s.axis, up));
  const v = cross(u, s.axis);
  const r = RING_RADIUS * (1 - ring * 0.06);
  return add(
    add(s.core, scale(s.axis, along)),
    add(scale(u, Math.cos(a) * r), scale(v, Math.sin(a) * r)),
  );
}

const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

/** A calm swarm, its tunnel opening toward the middle of the field. */
export function newSwarm(core: Vec3 = SWARM_AT): Swarm {
  const s: Swarm = {
    core: [...core],
    axis: norm(scale(core, -1)),
    mood: 'calm',
    drones: [],
    met: false,
    fuse: FUSE,
    moodTime: 0,
    downed: 0,
  };
  for (let i = 0; i < DRONES; i++) {
    s.drones.push({
      pos: tunnelSlot(s, i, 0),
      alive: true,
      cool: DRONE_COOL * (0.5 + (i % 5) * 0.2),
    });
  }
  return s;
}

export const dronesLeft = (s: Swarm) => s.drones.filter((d) => d.alive).length;

/* ── A step ────────────────────────────────────────────────── */

function setMood(b: Battle, s: Swarm, mood: SwarmMood) {
  s.mood = mood;
  s.moodTime = 0;
  if (mood === 'turning')
    b.events.push({
      type: 'radio',
      who: 'base',
      text: 'The lights are changing. They are turning on you!',
    });
  if (mood === 'gone')
    b.events.push({
      type: 'radio',
      who: 'commander',
      text: 'Swarm cleared. The light is going quiet.',
    });
  if (mood === 'calm')
    b.events.push({
      type: 'radio',
      who: 'base',
      text: 'The ball of light is waking again. Calm, for now.',
    });
}

export function stepSwarm(b: Battle, s: Swarm, dt: number) {
  s.moodTime += dt;
  const you = playerOf(b);
  if (s.mood === 'calm') {
    s.drones.forEach((d, i) => {
      d.pos = tunnelSlot(s, i, b.time);
    });
    if (!s.met && you.alive && dist(you.pos, s.core) < MEET_RANGE) {
      s.met = true;
      b.events.push({
        type: 'radio',
        who: 'base',
        text: 'Unknown lights ahead. They seem peaceful. Fly through, gently.',
      });
    }
    if (s.met) {
      s.fuse -= dt;
      if (s.fuse <= 0) setMood(b, s, 'turning');
    }
  } else if (s.mood === 'turning') {
    // They shiver in place, then break.
    s.drones.forEach((d, i) => {
      const slot = tunnelSlot(s, i, b.time);
      const j = Math.sin(b.time * 30 + i) * 1.5;
      d.pos = [slot[0] + j, slot[1] - j, slot[2] + j];
    });
    if (s.moodTime >= TURNING) setMood(b, s, 'hostile');
  } else if (s.mood === 'hostile') {
    s.drones.forEach((d, i) => {
      if (!d.alive) return;
      // Each weaves round you on its own little orbit.
      const a = b.time * 1.3 + i * 0.7;
      const goal = you.alive
        ? add(you.pos, [
            Math.cos(a) * DRONE_ORBIT,
            Math.sin(a * 1.3) * DRONE_ORBIT * 0.6,
            Math.sin(a) * DRONE_ORBIT,
          ])
        : s.core;
      const to = sub(goal, d.pos);
      const l = len(to);
      if (l > 0.5) d.pos = add(d.pos, scale(to, Math.min(1, (DRONE_SPEED * dt) / l)));
      d.cool -= dt;
      if (you.alive && d.cool <= 0 && dist(d.pos, you.pos) < DRONE_RANGE) {
        d.cool = DRONE_COOL;
        const bolt: Bolt = {
          pos: [...d.pos],
          vel: scale(norm(sub(you.pos, d.pos)), DRONE_BOLT),
          side: 'raider',
          life: 1.2,
          dmg: DRONE_DMG,
          heavy: false,
          mine: false,
        };
        b.bolts.push(bolt);
      }
    });
    if (dronesLeft(s) === 0) setMood(b, s, 'gone');
  } else if (s.mood === 'gone' && s.moodTime >= REWAKE) {
    const fresh = newSwarm(s.core);
    s.drones = fresh.drones;
    s.met = false;
    s.fuse = FUSE;
    setMood(b, s, 'calm');
  }
  hitDrones(b, s, dt);
}

/** Your bolts against the drones: a hit downs one, and wakes a calm swarm into turning. */
function hitDrones(b: Battle, s: Swarm, dt: number) {
  if (s.mood === 'gone') return;
  // Your Shockwave takes every drone in its reach.
  const wave = b.events.find((e) => e.type === 'shockwave');
  if (wave?.type === 'shockwave')
    for (const d of s.drones) {
      if (!d.alive || dist(d.pos, wave.pos) > WAVE_REACH) continue;
      d.alive = false;
      s.downed++;
      if (s.mood === 'calm') setMood(b, s, 'turning');
    }
  const keep: Bolt[] = [];
  for (const bolt of b.bolts) {
    if (bolt.side !== 'ember') {
      keep.push(bolt);
      continue;
    }
    const from = sub(bolt.pos, scale(bolt.vel, dt));
    const on = (x: { pos: Vec3 }) => segmentHits(from, bolt.pos, x.pos, DRONE_RADIUS);
    let hit = s.drones.filter((x) => x.alive && on(x));
    // A lance goes on through every drone in its line; anything else stops at the first.
    if (!bolt.struck) hit = hit.slice(0, 1);
    if (hit.length === 0 || bolt.struck) keep.push(bolt);
    if (hit.length === 0) continue;
    // A Nova shell takes the whole pack round it.
    const { blast } = bolt;
    if (blast) {
      blastAround(b, bolt);
      hit = s.drones.filter((x) => x.alive && (hit.includes(x) || dist(x.pos, bolt.pos) < blast));
    }
    for (const d of hit) {
      d.alive = false;
      s.downed++;
      b.events.push({ type: 'boom', pos: [...d.pos], big: false, kind: 'sputnik' });
    }
    if (s.mood === 'calm') setMood(b, s, 'turning');
  }
  b.bolts = keep;
}
