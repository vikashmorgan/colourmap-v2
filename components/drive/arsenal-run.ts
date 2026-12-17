/**
 * Drive: the attacks in play (lib/art/arsenal.ts), on any track with rivals. Holds your powers, the
 * orbs taken, the shots, sharks and smoke in flight, the shield; each frame it works out who is hit
 * and hands the engine the damage, the slowing, the bursts to blow, and what to draw
 * (components/drive/arsenal-view.ts). The racers' life stays on the engine's rivals.
 */

import {
  ARM,
  type Arm,
  type Arsenal,
  BOMB,
  bumpDamage,
  cloudPuff,
  DAMAGE,
  EMPTY_ARSENAL,
  fire,
  grabs,
  grant,
  inCloud,
  LASER,
  laserHit,
  nextArm,
  ORB,
  orbGives,
  orbsBetween,
  RIVAL_LASER,
  rivalFires,
  SHARK,
  SHIELD,
  SHOT,
  SMOKE,
  sharkTarget,
} from '@/lib/art/arsenal';
import { heightAt, pointAt, type Track } from '@/lib/art/track';
import { speedOf, type Vehicle } from '@/lib/art/vehicle';
import { type ArsenalFrame, EMPTY_FRAME } from './arsenal-view';

export interface Racer {
  s: number;
  u: number;
  v: Vehicle;
}

/** What a frame did: life taken from rivals (by index), how much of your speed a rival's laser
 * knocked off (0–1), the bursts to blow (where, how big, what colour). */
export interface ArsenalStep {
  hits: { i: number; damage: number }[];
  slow: number;
  /** How much of your speed to take this frame (driving through your own bomb's cloud). */
  drag: number;
  bursts: { x: number; y: number; z: number; power: number; colour: string }[];
}

interface Flight {
  arm: 'shot' | 'shark' | 'bomb';
  /** A bomb's start (m along) and how far it was lobbed (m), for its arc. */
  from?: number;
  span?: number;
  s: number;
  u: number;
  speed: number;
  age: number;
  target: number;
}

interface Puff {
  s: number;
  u: number;
  born: number;
  seed: number;
}

interface Beam {
  from: Racer | { s: number; u: number; z: number };
  to: { s: number; u: number; z: number };
  at: number;
  colour: string;
  fromYou: boolean;
}

export class ArsenalRun {
  arsenal: Arsenal = EMPTY_ARSENAL;
  /** The last power won from an orb, for the roller: which, and a count that changes each time. */
  roll: { arm: Arm; id: number } | null = null;
  shieldUntil = -99;
  /** Until when rival lasers glance off without the shield's bubble (a ship power: the storm ring
   * from rank 3, components/drive/powers-run.ts). */
  guardUntil = -99;
  /** A rival's laser just hit you (a count that changes each time), for the screen's flash. */
  zapped = 0;
  private taken = new Map<number, { at: number; n: number }>();
  private flights: Flight[] = [];
  private puffs: Puff[] = [];
  private beams: Beam[] = [];
  private smokeUntil = -99;
  private lastPuff = -99;
  /** Smoke bomb clouds hanging on the road: where, and when they burst. */
  private clouds: { s: number; u: number; at: number }[] = [];
  private rolls = 0;

  reset() {
    this.arsenal = EMPTY_ARSENAL;
    this.roll = null;
    this.shieldUntil = -99;
    this.guardUntil = -99;
    this.taken.clear();
    this.flights = [];
    this.puffs = [];
    this.beams = [];
    this.smokeUntil = -99;
    this.clouds = [];
  }

  shielded(t: number): boolean {
    return t < this.shieldUntil;
  }

  /** Z: the next power held. */
  switchArm() {
    this.arsenal = nextArm(this.arsenal);
  }

  /** A power from elsewhere (a gate's weapon pickup). */
  give(arm: Arm) {
    this.arsenal = grant(this.arsenal, arm);
  }

  /** X: fires the picked power. Returns what fired and the hits it landed at once (the laser). */
  fire(
    t: number,
    you: Racer,
    rivals: readonly Racer[],
  ): { arm: Arm; hits: ArsenalStep['hits'] } | null {
    const r = fire(this.arsenal, t);
    if (!r) return null;
    this.arsenal = r.a;
    const hits: ArsenalStep['hits'] = [];
    const targets = rivals.map((x) => ({ ds: x.s - you.s, du: x.u - you.u }));
    const speed = speedOf(you.v);
    if (r.arm === 'laser') {
      const i = laserHit(targets);
      const to =
        i >= 0
          ? { s: rivals[i].s, u: rivals[i].u, z: rivals[i].v.z + 0.7 }
          : { s: you.s + LASER.REACH, u: you.u, z: you.v.z + 0.7 };
      this.beams.push({ from: you, to, at: t, colour: ARM.laser.colour, fromYou: true });
      if (i >= 0) hits.push({ i, damage: DAMAGE.LASER });
    } else if (r.arm === 'shot') {
      this.flights.push({
        arm: 'shot',
        s: you.s + 3,
        u: you.u,
        speed: speed + SHOT.SPEED,
        age: 0,
        target: -1,
      });
    } else if (r.arm === 'bomb') {
      const i = sharkTarget(targets.map((x) => ({ ...x, ds: x.ds <= BOMB.SEEK ? x.ds : 1e9 })));
      const span = i >= 0 ? Math.max(20, targets[i].ds) : 120;
      this.flights.push({
        arm: 'bomb',
        s: you.s + 2,
        u: you.u,
        speed: speed + BOMB.SPEED,
        age: 0,
        target: i,
        from: you.s + 2,
        span,
      });
    } else if (r.arm === 'shark') {
      this.flights.push({
        arm: 'shark',
        s: you.s + 2,
        u: you.u,
        speed: speed + SHARK.SPEED,
        age: 0,
        target: sharkTarget(targets),
      });
    } else if (r.arm === 'smoke') this.smokeUntil = Math.max(this.smokeUntil, t) + SMOKE.LAST;
    else if (r.arm === 'shield') this.shieldUntil = Math.max(this.shieldUntil, t) + SHIELD.LAST;
    return { arm: r.arm, hits };
  }

  /** The life a bump with racer i takes from it: from the closing speed (shielded, twice). */
  bump(closing: number, t: number): number {
    return bumpDamage(closing) * (this.shielded(t) ? 2 : 1);
  }

  /** One frame. `gap` says where no orb may stand. */
  step(
    dt: number,
    t: number,
    track: Track,
    you: Racer,
    rivals: readonly Racer[],
    gap: (s: number) => boolean,
    draw: () => number = Math.random,
  ): ArsenalStep {
    const out: ArsenalStep = { hits: [], slow: 0, drag: 0, bursts: [] };
    // Orbs: drive through one, win a power.
    for (const o of orbsBetween(you.s - 10, you.s + 10, gap)) {
      const was = this.taken.get(o.k);
      if (was && t - was.at < ORB.BACK) continue;
      if (!grabs(o, you.s, you.u)) continue;
      const n = (was?.n ?? 0) + 1;
      this.taken.set(o.k, { at: t, n });
      const arm = orbGives(o.k, n);
      this.arsenal = grant(this.arsenal, arm);
      this.roll = { arm, id: ++this.rolls };
    }
    // Shots and sharks in flight.
    const at = (s: number, u: number, up: number) => {
      const p = pointAt(track, Math.max(0, s), u);
      return { x: p.x, y: p.y, z: heightAt(track, Math.max(0, s), u) + up };
    };
    this.flights = this.flights.filter((f) => {
      f.age += dt;
      f.s += f.speed * dt;
      if (f.arm === 'shark' && f.target >= 0 && rivals[f.target]) {
        const tg = rivals[f.target];
        f.u += Math.sign(tg.u - f.u) * Math.min(Math.abs(tg.u - f.u), 9 * dt);
        if (Math.abs(tg.s - f.s) < SHARK.BITE && Math.abs(tg.u - f.u) < SHARK.BITE) {
          out.hits.push({ i: f.target, damage: DAMAGE.SHARK });
          out.bursts.push({ ...at(f.s, f.u, 0.8), power: 0.35, colour: ARM.shark.colour });
          return false;
        }
        return f.age < SHARK.LIFE;
      }
      if (f.arm === 'shark') return f.age < SHARK.LIFE * 0.5;
      if (f.arm === 'bomb') {
        const tg = f.target >= 0 ? rivals[f.target] : undefined;
        if (tg) f.u += Math.sign(tg.u - f.u) * Math.min(Math.abs(tg.u - f.u), 12 * dt);
        const landed = tg
          ? Math.abs(tg.s - f.s) < BOMB.NEAR && Math.abs(tg.u - f.u) < BOMB.NEAR
          : f.s - (f.from ?? f.s) >= (f.span ?? 0);
        if (landed || f.age >= BOMB.LIFE) {
          rivals.forEach((r, i) => {
            if (!inCloud(r.s - f.s, r.u - f.u)) return;
            out.hits.push({ i, damage: DAMAGE.BOMB_HIT });
            r.v.vx *= 1 - BOMB.JOLT;
            r.v.vy *= 1 - BOMB.JOLT;
          });
          out.bursts.push({ ...at(f.s, f.u, 1), power: 0.3, colour: ARM.bomb.colour });
          this.clouds.push({ s: f.s, u: f.u, at: t });
          if (this.clouds.length > 6) this.clouds.shift();
          return false;
        }
        return true;
      }
      const near = rivals.some(
        (r) => Math.abs(r.s - f.s) < SHOT.NEAR && Math.abs(r.u - f.u) < SHOT.NEAR,
      );
      if (near || f.age >= SHOT.LIFE) {
        rivals.forEach((r, i) => {
          if (Math.hypot(r.s - f.s, r.u - f.u) < SHOT.RADIUS)
            out.hits.push({ i, damage: DAMAGE.SHOT });
        });
        out.bursts.push({ ...at(f.s, f.u, 1.2), power: 0.5, colour: ARM.shot.colour });
        return false;
      }
      return true;
    });
    // The smoke trail: puffs laid behind you; a rival in one slows and loses life.
    if (t < this.smokeUntil && t - this.lastPuff >= SMOKE.EVERY) {
      this.lastPuff = t;
      this.puffs.push({ s: you.s - 4, u: you.u + (draw() - 0.5) * 3, born: t, seed: draw() });
    }
    this.puffs = this.puffs.filter((p) => t - p.born < SMOKE.LIFE);
    rivals.forEach((r, i) => {
      const inside = this.puffs.some(
        (p) => Math.abs(r.s - p.s) < SMOKE.WIDE && Math.abs(r.u - p.u) < SMOKE.WIDE,
      );
      if (!inside) return;
      out.hits.push({ i, damage: DAMAGE.SMOKE * dt });
      const k = 1 - SMOKE.SLOW * dt;
      r.v.vx *= k;
      r.v.vy *= k;
    });
    // Smoke bomb clouds: rivals in one slow and lose life; you, driving through, slow a little.
    this.clouds = this.clouds.filter((c) => t - c.at < BOMB.CLOUD);
    for (const c of this.clouds) {
      rivals.forEach((r, i) => {
        if (!inCloud(r.s - c.s, r.u - c.u)) return;
        out.hits.push({ i, damage: DAMAGE.BOMB * dt });
        const k = 1 - BOMB.SLOW * dt;
        r.v.vx *= k;
        r.v.vy *= k;
      });
      if (inCloud(you.s - c.s, you.u - c.u)) out.drag = Math.max(out.drag, BOMB.YOU_SLOW * dt);
    }
    // The rivals fire back.
    rivals.forEach((r) => {
      if (!rivalFires(r.s - you.s, r.u - you.u, draw() * (1 / dt))) return;
      this.beams.push({
        from: r,
        to: { s: you.s, u: you.u, z: you.v.z + 0.7 },
        at: t,
        colour: '#ff3a4a',
        fromYou: false,
      });
      if (!this.shielded(t) && t >= this.guardUntil) {
        out.slow = Math.max(out.slow, RIVAL_LASER.SLOW);
        this.zapped += 1;
      }
    });
    this.beams = this.beams.filter((b) => t - b.at < LASER.SHOW);
    return out;
  }

  /** What to draw, round you (`lives` each rival's life, 0–1). */
  frame(
    t: number,
    track: Track,
    you: Racer,
    rivals: readonly Racer[],
    lives: readonly number[],
    gap: (s: number) => boolean,
  ): ArsenalFrame {
    const f: ArsenalFrame = {
      ...EMPTY_FRAME,
      orbs: [],
      beams: [],
      shots: [],
      sharks: [],
      puffs: [],
      bars: [],
      bombs: [],
      cloud: [],
    };
    const at = (s: number, u: number, up: number) => {
      const p = pointAt(track, Math.max(0, s), u);
      return { x: p.x, y: p.y, z: heightAt(track, Math.max(0, s), u) + up };
    };
    for (const o of orbsBetween(you.s - 40, you.s + 500, gap)) {
      const was = this.taken.get(o.k);
      if (was && t - was.at < ORB.BACK) continue;
      f.orbs.push(at(o.s, o.u, ORB.UP));
    }
    for (const b of this.beams) {
      const a =
        'v' in b.from
          ? { x: b.from.v.x, y: b.from.v.y, z: b.from.v.z + 0.7 }
          : at(b.from.s, b.from.u, 0.7);
      const e = { ...at(b.to.s, b.to.u, 0), z: b.to.z };
      f.beams.push({
        ax: a.x,
        ay: a.y,
        az: a.z,
        bx: e.x,
        by: e.y,
        bz: e.z,
        k: (t - b.at) / LASER.SHOW,
        colour: b.colour,
      });
    }
    for (const fl of this.flights) {
      if (fl.arm === 'bomb') {
        const k = Math.min(1, (fl.s - (fl.from ?? fl.s)) / Math.max(1, fl.span ?? 1));
        f.bombs.push(at(fl.s, fl.u, 1.2 + 4 * BOMB.ARC * k * (1 - k)));
        continue;
      }
      const p = at(fl.s, fl.u, fl.arm === 'shot' ? 1.2 : 0);
      if (fl.arm === 'shot') f.shots.push(p);
      else {
        const ahead = pointAt(track, Math.max(0, fl.s + 2), fl.u);
        f.sharks.push({ ...p, h: Math.atan2(ahead.y - p.y, ahead.x - p.x) });
      }
    }
    for (const p of this.puffs) {
      // Not between you and the chase camera: the trail shows once it is behind it.
      if (you.s - p.s < 12 && you.s - p.s > -2) continue;
      const k = (t - p.born) / SMOKE.LIFE;
      const q = at(p.s, p.u, 0.8 + 2.4 * k);
      f.puffs.push({
        ...q,
        size: (0.9 + 1.6 * Math.min(1, k * 4)) * (0.8 + 0.4 * p.seed) * (1 - 0.6 * k * k),
        k,
      });
    }
    for (const c of this.clouds) {
      if (Math.abs(c.s - you.s) > 600) continue;
      const base = at(c.s, c.u, 0);
      const p0 = pointAt(track, Math.max(0, c.s), c.u);
      const p1 = pointAt(track, Math.max(0, c.s + 1), c.u);
      const hx = p1.x - p0.x;
      const hy = p1.y - p0.y;
      const hl = Math.hypot(hx, hy) || 1;
      for (let j = 0; j < BOMB.PUFFS; j++) {
        const q = cloudPuff(j, t - c.at);
        if (!q) continue;
        f.cloud.push({
          x: base.x + (hx * q.a - hy * q.c) / hl,
          y: base.y + (hy * q.a + hx * q.c) / hl,
          z: base.z + q.z,
          size: q.size,
          heat: q.heat,
        });
      }
    }
    if (this.shielded(t))
      f.shield = {
        x: you.v.x,
        y: you.v.y,
        z: you.v.z,
        k: Math.min(1, (this.shieldUntil - t) / 1.2),
      };
    rivals.forEach((r, i) => {
      if (lives[i] < 1) f.bars.push({ x: r.v.x, y: r.v.y, z: r.v.z, life: lives[i] });
    });
    return f;
  }
}
