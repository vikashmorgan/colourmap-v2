/**
 * Drive: the ship's powers in play (lib/art/ship-powers.ts, docs/specs/drive-powers.md). Holds the
 * energy, the loadout (school, ranks, mastery), and everything a power leaves in the world: bolts
 * and beams for a moment, fireballs in flight, the ring, the flamethrower, the blaze, the drone,
 * burning road, and the rivals burning or stunned. Each frame it works out who is hit and hands the
 * engine the damage and the bursts to blow, and what to draw (components/drive/powers-view.ts).
 */

import {
  BLAZE,
  BOLT,
  blazeRam,
  boltChain,
  DRONE,
  droneTarget,
  ENERGY,
  FIREBALL,
  FLAME,
  gainXp,
  inFlame,
  inRing,
  type Loadout,
  nextSchool,
  POWER,
  type PowerId,
  PRISM,
  powerAt,
  prismHits,
  RAIL,
  type Rank,
  RING,
  railHits,
  ready,
  regen,
  SCHOOL,
  type School,
  SHOCK,
  type Slot,
  START_LOADOUT,
  STUN,
  shockTargets,
  type Target,
} from '@/lib/art/ship-powers';
import { heightAt, pointAt, type Track } from '@/lib/art/track';
import { speedOf } from '@/lib/art/vehicle';
import type { Racer } from './arsenal-run';

type P = { x: number; y: number; z: number };

export interface PowersStep {
  hits: { i: number; damage: number }[];
  bursts: { x: number; y: number; z: number; power: number; colour: string }[];
  /** Extra push forward for your ship this frame (m/s², the blaze from rank 2). */
  thrust: number;
}

export interface PowersFrame {
  /** Bolts, arcs and beams: from, to, how far through their life (0–1), jagged or straight. */
  zaps: {
    a: P;
    b: P;
    k: number;
    jag: boolean;
    colour: string;
    glow: string;
    width: number;
    drone?: boolean;
  }[];
  ring: (P & { r: number; k: number; hx: number; hy: number }) | null;
  fireballs: (P & { hx: number; hy: number })[];
  flame:
    | (P & { hx: number; hy: number; reach: number; spread: number; vx: number; vy: number })
    | null;
  blaze: (P & { vx: number; vy: number; k: number }) | null;
  drone: P | null;
  patches: (P & { r: number; k: number })[];
  burning: P[];
  stunned: P[];
}

export const EMPTY_POWERS_FRAME: PowersFrame = {
  zaps: [],
  ring: null,
  fireballs: [],
  flame: null,
  blaze: null,
  drone: null,
  patches: [],
  burning: [],
  stunned: [],
};

/** One end of a bolt or beam: your ship, a rival (by index), or a place on the road. */
type End = 'you' | number | { s: number; u: number; up: number };

interface Zap {
  a: End;
  b: End;
  at: number;
  show: number;
  jag: boolean;
  school: School;
  width: number;
  drone?: boolean;
}

interface Ball {
  s: number;
  u: number;
  speed: number;
  drift: number;
  age: number;
  target: number;
  rank: Rank;
}

const zeroTimes = (): Record<PowerId, number> => ({
  bolt: -99,
  shock: -99,
  ring: -99,
  fireball: -99,
  flame: -99,
  blaze: -99,
  rail: -99,
  prism: -99,
  drone: -99,
});

export class PowersRun {
  energy: number = ENERGY.MAX;
  loadout: Loadout = START_LOADOUT;
  firedAt = zeroTimes();
  ringUntil = -99;
  flameUntil = -99;
  blazeUntil = -99;
  droneUntil = -99;
  private droneLast = -99;
  private ringRank: Rank = 1;
  private flameRank: Rank = 1;
  private blazeRank: Rank = 1;
  private droneRank: Rank = 1;
  private zaps: Zap[] = [];
  private balls: Ball[] = [];
  private patches: { s: number; u: number; at: number }[] = [];
  private burns = new Map<number, number>();
  private stuns = new Map<number, number>();
  private rams = new Map<number, number>();
  private novaDue = false;

  reset() {
    this.energy = ENERGY.MAX;
    this.firedAt = zeroTimes();
    this.ringUntil = this.flameUntil = this.blazeUntil = this.droneUntil = -99;
    this.droneLast = -99;
    this.zaps = [];
    this.balls = [];
    this.patches = [];
    this.burns.clear();
    this.stuns.clear();
    this.rams.clear();
    this.novaDue = false;
  }

  setLoadout(l: Loadout) {
    this.loadout = l;
  }

  switchSchool() {
    this.loadout = { ...this.loadout, school: nextSchool(this.loadout.school) };
  }

  /** Until when rival lasers glance off (the storm ring from rank 3), or -99. */
  guardUntil(): number {
    return RING.guards(this.ringRank) ? this.ringUntil : -99;
  }

  /** Until when power p's lasting effect holds (the ring, the flamethrower, the blaze, the drone),
   * or -99 for the instant ones. */
  activeUntil(p: PowerId): number {
    if (p === 'ring') return this.ringUntil;
    if (p === 'flame') return this.flameUntil;
    if (p === 'blaze') return this.blazeUntil;
    if (p === 'drone') return this.droneUntil;
    return -99;
  }

  ablaze(t: number): boolean {
    return t < this.blazeUntil;
  }

  private credit(school: School, damage: number) {
    this.loadout = gainXp(this.loadout, school, damage);
  }

  private hit(out: { i: number; damage: number }[], i: number, damage: number, school: School) {
    if (damage <= 0) return;
    out.push({ i, damage });
    this.credit(school, damage);
  }

  /** A ram on rival i (the bump's own life `base`): while ablaze, the blaze's, at most every half
   * second for each rival. */
  ram(i: number, base: number, t: number): number {
    if (!this.ablaze(t)) return base;
    if (t - (this.rams.get(i) ?? -99) < 0.5) return 0;
    this.rams.set(i, t);
    const d = blazeRam(base, this.blazeRank);
    this.credit('fire', d);
    return d;
  }

  /** J, K or L: fires that key's power of your school. Hits landed at once, or null if it can't. */
  fire(
    slot: Slot,
    t: number,
    you: Racer,
    rivals: readonly Racer[],
  ): { power: PowerId; hits: { i: number; damage: number }[] } | null {
    const p = powerAt(this.loadout.school, slot);
    if (!ready(p, this.energy, this.firedAt[p], t)) return null;
    this.energy -= POWER[p].cost;
    this.firedAt[p] = t;
    const rank = this.loadout.ranks[p];
    const school = POWER[p].school;
    const targets: Target[] = rivals.map((r) => ({ ds: r.s - you.s, du: r.u - you.u }));
    const hits: { i: number; damage: number }[] = [];
    const zap = (a: End, b: End, show: number, jag: boolean, width: number) =>
      this.zaps.push({ a, b, at: t, show, jag, school, width });
    if (p === 'bolt') {
      const chain = boltChain(targets, rank);
      if (!chain.length) zap('you', { s: you.s + 90, u: you.u, up: 0.2 }, BOLT.SHOW, true, 1);
      chain.forEach((i, n) => {
        zap(n === 0 ? 'you' : chain[n - 1], i, BOLT.SHOW, true, 1);
        this.hit(hits, i, BOLT.damage(rank), school);
        if (BOLT.stun(rank)) this.stuns.set(i, t + BOLT.stun(rank));
      });
    } else if (p === 'shock') {
      const near = shockTargets(targets, rank);
      if (!near.length)
        for (const side of [-1, 1])
          zap(
            'you',
            { s: you.s + 2, u: you.u + side * SHOCK.across(rank), up: 0.3 },
            SHOCK.SHOW,
            true,
            0.8,
          );
      for (const i of near) {
        zap('you', i, SHOCK.SHOW, true, 1.1);
        this.hit(hits, i, SHOCK.damage(rank), school);
        if (SHOCK.stun(rank)) this.stuns.set(i, t + SHOCK.stun(rank));
      }
    } else if (p === 'ring') {
      this.ringRank = rank;
      this.ringUntil = t + RING.last(rank);
    } else if (p === 'fireball') {
      const speed = speedOf(you.v) + FIREBALL.SPEED;
      for (const drift of FIREBALL.fan(rank))
        this.balls.push({ s: you.s + 3, u: you.u, speed, drift, age: 0, target: -1, rank });
      if (FIREBALL.homes(rank)) {
        const order = targets
          .map((x, i) => ({ i, ds: x.ds }))
          .filter((x) => x.ds > 2 && x.ds < 400)
          .sort((a, b) => a.ds - b.ds);
        const fresh = this.balls.slice(-FIREBALL.fan(rank).length);
        fresh.forEach((b, n) => {
          b.target = order.length ? order[n % order.length].i : -1;
        });
      }
    } else if (p === 'flame') {
      this.flameRank = rank;
      this.flameUntil = t + FLAME.last(rank);
    } else if (p === 'blaze') {
      this.blazeRank = rank;
      this.blazeUntil = t + BLAZE.last(rank);
      this.novaDue = BLAZE.nova(rank);
    } else if (p === 'rail') {
      zap('you', { s: you.s + RAIL.REACH, u: you.u, up: 0.7 }, RAIL.SHOW, false, 1.2);
      for (const i of railHits(targets)) {
        this.hit(hits, i, RAIL.damage(rank), school);
        if (RAIL.slows(rank)) this.stuns.set(i, t + 1);
      }
    } else if (p === 'prism') {
      const fan = PRISM.fan(rank);
      prismHits(targets, rank).forEach((i, n) => {
        if (i >= 0) {
          zap('you', i, PRISM.SHOW, false, 0.8);
          this.hit(hits, i, PRISM.damage(rank), school);
        } else {
          const ds = PRISM.REACH * 0.6;
          zap('you', { s: you.s + ds, u: you.u + ds * fan[n], up: 0.7 }, PRISM.SHOW, false, 0.8);
        }
      });
    } else if (p === 'drone') {
      this.droneRank = rank;
      this.droneUntil = t + DRONE.last(rank);
      this.droneLast = t;
    }
    return { power: p, hits };
  }

  /** One frame. */
  step(dt: number, t: number, track: Track, you: Racer, rivals: readonly Racer[]): PowersStep {
    const out: PowersStep = { hits: [], bursts: [], thrust: 0 };
    this.energy = regen(this.energy, dt);
    const targets: Target[] = rivals.map((r) => ({ ds: r.s - you.s, du: r.u - you.u }));
    const at = (s: number, u: number, up: number) => {
      const q = pointAt(track, Math.max(0, s), u);
      return { x: q.x, y: q.y, z: heightAt(track, Math.max(0, s), u) + up };
    };
    const slow = (r: Racer, share: number) => {
      const k = Math.max(0, 1 - share * dt);
      r.v.vx *= k;
      r.v.vy *= k;
    };
    // The storm ring: life a second to all inside; from rank 2, a shove back.
    if (t < this.ringUntil) {
      targets.forEach((x, i) => {
        if (!inRing(x, this.ringRank)) return;
        this.hit(out.hits, i, RING.dps(this.ringRank) * dt, 'electric');
        if (RING.shove(this.ringRank)) slow(rivals[i], 0.8);
      });
    }
    // The flamethrower: life a second in the cone; from rank 2 they keep burning.
    if (t < this.flameUntil) {
      targets.forEach((x, i) => {
        if (!inFlame(x, this.flameRank)) return;
        this.hit(out.hits, i, FLAME.DPS * dt, 'fire');
        if (FLAME.burns(this.flameRank)) this.burns.set(i, t + FLAME.BURN.LAST);
      });
    }
    for (const [i, until] of this.burns) {
      if (t >= until || !rivals[i]) this.burns.delete(i);
      else this.hit(out.hits, i, FLAME.BURN.DPS * dt, 'fire');
    }
    for (const [i, until] of this.stuns) {
      if (t >= until || !rivals[i]) this.stuns.delete(i);
      else slow(rivals[i], STUN.SLOW);
    }
    // The blaze: from rank 2 a push; at rank 3, the nova when it ends.
    if (t < this.blazeUntil) out.thrust = BLAZE.speed(this.blazeRank) * 50;
    else if (this.novaDue) {
      this.novaDue = false;
      targets.forEach((x, i) => {
        if (Math.hypot(x.ds, x.du) < BLAZE.NOVA.R) this.hit(out.hits, i, BLAZE.NOVA.DAMAGE, 'fire');
      });
      out.bursts.push({ ...at(you.s, you.u, 1), power: 0.9, colour: SCHOOL.fire.glow });
    }
    // The drone: lasers the nearest ahead on its beat.
    if (t < this.droneUntil && t - this.droneLast >= DRONE.every(this.droneRank)) {
      this.droneLast = t;
      const i = droneTarget(targets);
      if (i >= 0) {
        this.zaps.push({
          a: 'you',
          b: i,
          at: t,
          show: DRONE.SHOW,
          jag: false,
          school: 'laser',
          width: 0.5,
          drone: true,
        });
        this.hit(out.hits, i, DRONE.DAMAGE, 'laser');
      }
    }
    // Fireballs in flight: burst on a racer, or after their life.
    this.balls = this.balls.filter((b) => {
      b.age += dt;
      b.s += b.speed * dt;
      const tg = b.target >= 0 ? rivals[b.target] : undefined;
      if (tg) b.u += Math.sign(tg.u - b.u) * Math.min(Math.abs(tg.u - b.u), 14 * dt);
      else b.u += b.drift * dt;
      const near = rivals.some(
        (r) => Math.abs(r.s - b.s) < FIREBALL.NEAR && Math.abs(r.u - b.u) < FIREBALL.NEAR,
      );
      if (!near && b.age < FIREBALL.LIFE) return true;
      rivals.forEach((r, i) => {
        if (Math.hypot(r.s - b.s, r.u - b.u) < FIREBALL.radius(b.rank))
          this.hit(out.hits, i, FIREBALL.DAMAGE, 'fire');
      });
      out.bursts.push({ ...at(b.s, b.u, 1.2), power: 0.55, colour: SCHOOL.fire.glow });
      if (FIREBALL.homes(b.rank)) this.patches.push({ s: b.s, u: b.u, at: t });
      return false;
    });
    // Burning road.
    this.patches = this.patches.filter((p) => t - p.at < FIREBALL.PATCH.LAST);
    for (const p of this.patches)
      rivals.forEach((r, i) => {
        if (Math.hypot(r.s - p.s, r.u - p.u) < FIREBALL.PATCH.R)
          this.hit(out.hits, i, FIREBALL.PATCH.DPS * dt, 'fire');
      });
    // Sparks where bolts and beams land, the frame they're made.
    for (const z of this.zaps)
      if (z.at === t && typeof z.b === 'number' && rivals[z.b]) {
        const r = rivals[z.b];
        out.bursts.push({
          x: r.v.x,
          y: r.v.y,
          z: r.v.z + 0.8,
          power: 0.25,
          colour: SCHOOL[z.school].glow,
        });
      }
    this.zaps = this.zaps.filter((z) => t - z.at < z.show);
    return out;
  }

  /** What to draw. */
  frame(t: number, track: Track, you: Racer, rivals: readonly Racer[]): PowersFrame {
    const at = (s: number, u: number, up: number) => {
      const q = pointAt(track, Math.max(0, s), u);
      return { x: q.x, y: q.y, z: heightAt(track, Math.max(0, s), u) + up };
    };
    const heading = (s: number, u: number) => {
      const a = pointAt(track, Math.max(0, s), u);
      const b = pointAt(track, Math.max(0, s) + 1, u);
      const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      return { hx: (b.x - a.x) / l, hy: (b.y - a.y) / l };
    };
    const hull = (r: Racer, up = 0.7): P => ({ x: r.v.x, y: r.v.y, z: r.v.z + up });
    const end = (e: End): P | null =>
      e === 'you'
        ? hull(you)
        : typeof e === 'number'
          ? rivals[e]
            ? hull(rivals[e])
            : null
          : at(e.s, e.u, e.up);
    const f: PowersFrame = {
      ...EMPTY_POWERS_FRAME,
      zaps: [],
      fireballs: [],
      patches: [],
      burning: [],
      stunned: [],
    };
    for (const z of this.zaps) {
      const a = end(z.a);
      const b = end(z.b);
      if (!a || !b) continue;
      const sc = SCHOOL[z.school];
      f.zaps.push({
        a,
        b,
        k: (t - z.at) / z.show,
        jag: z.jag,
        colour: sc.colour,
        glow: sc.glow,
        width: z.width,
        drone: z.drone,
      });
    }
    if (t < this.ringUntil)
      f.ring = {
        ...hull(you, 0.4),
        ...heading(you.s, you.u),
        r: RING.radius(this.ringRank),
        k: Math.min(1, this.ringUntil - t),
      };
    for (const b of this.balls) f.fireballs.push({ ...at(b.s, b.u, 1.2), ...heading(b.s, b.u) });
    if (t < this.flameUntil)
      f.flame = {
        ...hull(you, 0.6),
        ...heading(you.s, you.u),
        reach: FLAME.reach(this.flameRank),
        spread: FLAME.spread(this.flameRank),
        vx: you.v.vx,
        vy: you.v.vy,
      };
    if (t < this.blazeUntil)
      f.blaze = {
        ...hull(you, 0.4),
        vx: you.v.vx,
        vy: you.v.vy,
        k: Math.min(1, this.blazeUntil - t),
      };
    if (t < this.droneUntil) {
      const a = t * 3.2;
      const { hx, hy } = heading(you.s, you.u);
      f.drone = {
        x: you.v.x + (Math.cos(a) * hx - Math.sin(a) * hy) * DRONE.ORBIT,
        y: you.v.y + (Math.cos(a) * hy + Math.sin(a) * hx) * DRONE.ORBIT,
        z: you.v.z + 1.6 + Math.sin(t * 5) * 0.25,
      };
      // The drone's beams start at the drone.
      for (const z of f.zaps) if (z.drone) z.a = f.drone;
    }
    for (const p of this.patches)
      f.patches.push({
        ...at(p.s, p.u, 0.1),
        r: FIREBALL.PATCH.R,
        k: (t - p.at) / FIREBALL.PATCH.LAST,
      });
    for (const i of this.burns.keys()) if (rivals[i]) f.burning.push(hull(rivals[i], 0.6));
    for (const i of this.stuns.keys()) if (rivals[i]) f.stunned.push(hull(rivals[i], 0.8));
    return f;
  }
}
