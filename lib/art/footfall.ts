/**
 * Where two feet are as somebody walks (docs/specs/drive-mothership.md, "Feet on the ground"). Asked
 * 2026-12-26: "Work on the ways the boots, the feet, and how it connects to the sand a little bit".
 *
 * A foot that is down stays where it landed, in the world, while the body goes on over it; the other
 * one swings past it to the place where it will be needed. The pace comes from the way really gone,
 * so nothing slides at any speed. Numbers only: components/space/walker.ts bends the legs to it.
 *
 * Faster than a leg can walk it runs (`run`), and faster still it sprints (`sprint`): between two
 * steps both feet are off the ground, the heel comes up behind, the knee comes through high, and the
 * body flies a little (`rise`). Asked 2026-12-27: "his whole legs are tense and moving the whole leg
 * forward … he goes like sprinting and he does long jumps".
 */

import { mix } from './lizard';

export interface Foot {
  /** The middle of its sole, under the ankle, in the world. While it is down, this does not move. */
  at: [number, number, number];
  yaw: number;
  /** Radians: + the heel is up and it stands on its ball, − the toes are up. */
  pitch: number;
  /** Which way the ground under it faces. */
  up: [number, number, number];
  down: boolean;
  /** How far it is pressed into soft ground, 0 to 1. */
  press: number;
}

/** A foot that has just come down, or just left the ground. */
export interface Footstep {
  kind: 'land' | 'lift';
  /** 0 left, 1 right. */
  foot: 0 | 1;
  at: [number, number, number];
  yaw: number;
}

interface Swing {
  /** How far through its swing it was when it left, and is now. */
  from: number;
  s: number;
  /** Where it set out from, how high over the ground, and how its foot was then. */
  at: [number, number, number];
  high: number;
  yaw: number;
  pitch: number;
}

/** Under this it stands (m/s). */
const STILL = 0.15;
/** Where a stroll turns into a quick walk, walking into running, and running into a sprint: from, to. The speed a leg swings at on
 * its own, √(g × leg), is 1, so that somebody big starts to run later. */
const BRISK = [0.6, 1.05] as const;
const RUNS = [1.05, 1.7] as const;
const SPRINTS = [1.9, 3] as const;
/** How far the body goes up and down as it runs, and how much more in a sprint (for a leg of 1 m). */
const BOUNCE = { run: 0.035, sprint: 0.07 };
/** How high the heel comes up behind (for a leg of 1 m). */
const KICK = { run: 0.27, sprint: 0.2 };
/** In the air a leg trails further behind, and then reaches further out in front (for a leg of 1 m). */
const OPEN = { run: 0.05, sprint: 0.14 };
/** The faster he goes, the further back the feet work: they land nearly under him and push off well
 * behind, so that the body is ahead of the legs (added up, for a leg of 1 m). */
const BEHIND = { brisk: 0.12, run: 0.05, sprint: 0.055 };
/** Further than this in one go is a jump to another place, not a step (m); so is facing about. */
const LEAP = 2.5;
/** Where the loose foot rests: forward and out (for a leg of 1 m), and its toes turned out. */
const REST = { ahead: 0.13, out: 0.05, toes: 0.32 };
/** Seconds a step takes that only brings a foot back under the body. */
const TIDY = 0.34;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => x * x * (3 - 2 * x);
const between = (x: number, [a, b]: readonly [number, number]) => smooth(clamp((x - a) / (b - a)));
/** How a running foot is turned through its swing: off the toes, the sole up behind, then level. */
const ROLL = [
  [0, 0.95],
  [0.3, 1.45],
  [0.62, 0.55],
  [0.86, -0.12],
  [1, -0.05],
] as const;
function rollAt(k: number) {
  const i = Math.max(
    1,
    ROLL.findIndex(([at]) => at >= k),
  );
  const [[a, from], [b, to]] = [ROLL[i - 1], ROLL[i]];
  return mix(from, to, smooth(clamp((k - a) / (b - a))));
}

export class Footfall {
  readonly feet: [Foot, Foot];
  /** Radians round one left and right step, for the arms: the left foot is furthest back at π/2. */
  beat = 0;
  /** 0 stands, 1 walks. */
  pace = 0;
  /** 0 walks, 1 runs: and on from there, 1 is a full sprint. Backwards it does neither. */
  run = 0;
  /** 0 strolls, 1 walks quickly or runs. */
  brisk = 0;
  sprint = 0;
  /** How far the body is over or under the middle of its bounce now (m). */
  rise = 0;
  /** Standing after a walk, the foot that rests a little out in front; the other has the weight. */
  loose: 0 | 1 | null = null;
  private swings: [Swing | null, Swing | null] = [null, null];
  /** Which way the ground faces where each foot stands. */
  private slope: [number, number, number][] = [
    [0, 1, 0],
    [0, 1, 0],
  ];
  private cycle = 0;
  private last: [number, number] | null = null;
  /** How fast they really go (m/s). */
  speed = 0;
  private facing = 0;
  private way: [number, number] = [0, 1];
  private walking = false;
  private lead: 0 | 1 = 0;

  constructor(
    /** How long the leg is, and how far each foot lands from the middle (m). */
    private leg: number,
    private wide: number,
  ) {
    const foot = (): Foot => ({
      at: [0, 0, 0],
      yaw: 0,
      pitch: 0,
      up: [0, 1, 0],
      down: true,
      press: 1,
    });
    this.feet = [foot(), foot()];
  }

  /** Metres for one left and one right step: longer when it goes faster. */
  private stride() {
    return this.leg * (0.75 + 0.5 * Math.min(this.speed, 7) + 0.36 * Math.max(0, this.speed - 7));
  }

  /** The floor it stands on has moved, and taken it along: that is no step. */
  carried(dx: number, dz: number) {
    if (this.last) this.last = [this.last[0] + dx, this.last[1] + dz];
    for (const { at } of [...this.feet, ...this.swings.filter((s) => s !== null)]) {
      at[0] += dx;
      at[2] += dz;
    }
  }

  /** The body is now at x, z, facing yaw. Gives back the feet that landed or left. */
  go(
    x: number,
    z: number,
    yaw: number,
    dt: number,
    floor: (x: number, z: number) => number,
  ): Footstep[] {
    const steps: Footstep[] = [];
    const gone = this.last
      ? Math.hypot(x - this.last[0], z - this.last[1])
      : Number.POSITIVE_INFINITY;
    const turned = Math.cos(yaw - this.facing) < 0;
    this.facing = yaw;
    if (gone > LEAP || turned) {
      this.stand(x, z, yaw, floor);
      return steps;
    }
    if (dt <= 0) return steps;
    const [px, pz] = this.last as [number, number];
    this.last = [x, z];
    this.speed += (gone / dt - this.speed) * Math.min(1, dt * 14);
    if (gone > 1e-5) this.way = [(x - px) / gone, (z - pz) / gone];
    const moving = this.speed > STILL && gone / dt > STILL * 0.5;
    this.pace +=
      ((moving ? clamp(this.speed / (this.leg * 0.9)) : 0) - this.pace) * Math.min(1, dt * 7);

    const forward = this.way[0] * Math.sin(yaw) + this.way[1] * Math.cos(yaw) > 0;
    const swift = forward && moving ? this.speed / Math.sqrt(9.8 * this.leg) : 0;
    const settle = Math.min(1, dt * 9);
    this.brisk += (between(swift, BRISK) - this.brisk) * settle;
    this.run += (between(swift, RUNS) - this.run) * settle;
    this.sprint += (between(swift, SPRINTS) - this.sprint) * settle;

    const long = this.stride();
    // The part of a stride a foot is down for: never further than the leg can reach.
    const duty = Math.min(0.6, (mix(0.92, 1.08, this.sprint) * this.leg) / long);
    const behind =
      this.leg * (BEHIND.brisk * this.brisk + BEHIND.run * this.run + BEHIND.sprint * this.sprint);
    const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
    const side = (i: number) => (i === 0 ? 1 : -1);
    const eased = (i: number) => (!moving && this.loose === i ? 1 : 0);
    const home = (i: number): [number, number] => {
      const w = side(i) * (this.wide + eased(i) * REST.out * this.leg);
      const on = eased(i) * REST.ahead * this.leg;
      return [x + c * w + s * on, z - s * w + c * on];
    };
    const off = (i: number) => {
      const [hx, hz] = home(i);
      const { at } = this.feet[i];
      return Math.hypot(at[0] - hx, at[2] - hz);
    };

    if (moving) {
      if (!this.walking) this.start(duty, off, floor);
      this.loose = null;
      this.cycle = (this.cycle + gone / long) % 1;
      this.beat = this.cycle * Math.PI * 2 - Math.PI / 2;
      // Lowest in the middle of each step, highest half way between two.
      const bounce = BOUNCE.run * this.run + BOUNCE.sprint * this.sprint;
      this.rise = -this.leg * bounce * Math.cos((this.cycle - duty / 2) * Math.PI * 4);
    } else if (this.walking) {
      // Coming to a halt, the foot in the air, or the one in front, will be the loose one.
      const ahead = (i: number) => this.feet[i].at[0] * s + this.feet[i].at[2] * c;
      const air = this.swings.findIndex(Boolean);
      this.loose = (air < 0 ? ahead(1) > ahead(0) : air === 1) ? 1 : 0;
      // A foot in the air heads for its place from where it is.
      this.swings.forEach((q, i) => {
        if (q) this.swing(i, 0, floor);
      });
    }
    if (!moving) this.rise *= Math.exp(-dt * 12);
    this.walking = moving;

    for (const i of [0, 1] as const) {
      const foot = this.feet[i];
      const u = (this.cycle + i * 0.5) % 1;
      let to = home(i);
      const aim = yaw + eased(i) * side(i) * REST.toes;
      let s1: number;
      if (moving) {
        const air = u >= duty;
        s1 = air ? (u - duty) / (1 - duty) : 1;
        // Where the body will be when it lands, and half of what it then goes over it.
        const ahead = (air ? 1 - u : 0) * long + (duty * long) / 2 - (air ? 0 : u * long) - behind;
        to = [to[0] + this.way[0] * ahead, to[1] + this.way[1] * ahead];
        if (air && !this.swings[i]) this.lift(i, s1, steps, floor);
      } else {
        const askew = Math.abs(Math.sin((foot.yaw - aim) / 2)) > 0.2;
        const other = this.swings[1 - i];
        if (!this.swings[i] && !other && (off(i) > this.leg * 0.09 || askew))
          this.lift(i, 0, steps, floor);
        s1 = (this.swings[i]?.s ?? 1) + dt / TIDY;
      }

      const swing = this.swings[i];
      if (swing) {
        if (s1 >= 1 || (moving && u < duty)) {
          this.swings[i] = null;
          foot.at = [to[0], floor(...to), to[1]];
          foot.yaw = aim;
          foot.down = true;
          this.slope[i] = facing(floor, ...to);
          steps.push({ kind: 'land', foot: i, at: [...foot.at], yaw: aim });
        } else {
          swing.s = Math.max(swing.s, s1);
          const k = clamp((swing.s - swing.from) / (1 - swing.from));
          // Running, it stays with the body: it trails, then reaches, never further than the leg does.
          const e = mix(smooth(k), mix(k, smooth(k), duty), this.run);
          const open =
            -this.leg *
            (OPEN.run * this.run + OPEN.sprint * this.sprint) *
            Math.sin(Math.PI * 2 * k) *
            (k > 0.5 ? 0.6 : 1);
          const fx = mix(swing.at[0], to[0], e) + this.way[0] * open;
          const fz = mix(swing.at[2], to[1], e) + this.way[1] * open;
          const high = this.leg * (0.05 + 0.04 * this.pace);
          const kick = this.leg * (KICK.run * this.run + KICK.sprint * this.sprint);
          // Up quickly, forward, and gently down; over whatever ground it passes.
          foot.at = [
            fx,
            floor(fx, fz) +
              swing.high * (1 - e) +
              high * Math.sin(Math.PI * k ** 0.7) +
              kick * Math.sin(Math.PI * k ** 0.8) ** 1.3,
            fz,
          ];
          const turn = Math.atan2(Math.sin(aim - swing.yaw), Math.cos(aim - swing.yaw));
          foot.yaw = swing.yaw + turn * e;
          const [up, toes] = moving ? [0.6, -0.26] : [0.18, 0];
          const walked =
            k < 0.5
              ? mix(swing.pitch || up * this.pace, 0, smooth(k * 2))
              : mix(0, toes * this.pace, smooth(k * 2 - 1));
          foot.pitch = mix(walked, rollAt(k), this.run);
          foot.press *= Math.exp(-dt * 20);
        }
      } else {
        // The toes come down after the heel, and the heel lifts first.
        const push = Math.min(0.17, duty * mix(1, 0.6, this.run));
        const heel = moving
          ? this.pace * mix(0.6, 0.95, this.run) * smooth(clamp((u - duty + push) / push))
          : 0;
        foot.pitch = heel || foot.pitch * Math.exp(-dt * 16);
        foot.press += (1 - foot.press) * Math.min(1, dt * 16);
        const [a, b] = [foot.up, this.slope[i]];
        const k = Math.min(1, dt * 18);
        foot.up = [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
      }
    }
    return steps;
  }

  /** Both feet under the body. */
  stand(x: number, z: number, yaw: number, floor: (x: number, z: number) => number) {
    this.last = [x, z];
    this.facing = yaw;
    this.speed = this.pace = this.brisk = this.run = this.sprint = this.rise = 0;
    this.walking = false;
    this.loose = null;
    this.swings = [null, null];
    this.feet.forEach((foot, i) => {
      const w = i === 0 ? this.wide : -this.wide;
      const [fx, fz] = [x + Math.cos(yaw) * w, z - Math.sin(yaw) * w];
      Object.assign(foot, { yaw, pitch: 0, down: true, press: 1, up: facing(floor, fx, fz) });
      this.slope[i] = foot.up;
      foot.at = [fx, floor(fx, fz), fz];
    });
  }

  /** Sets off: a foot in the air goes on, else the one that is further back leaves first. */
  private start(duty: number, off: (i: number) => number, floor: (x: number, z: number) => number) {
    const air = this.swings.findIndex(Boolean);
    if (air < 0 && Math.abs(off(0) - off(1)) < 0.02) this.lead = this.lead ? 0 : 1;
    else if (air < 0) this.lead = off(0) > off(1) ? 0 : 1;
    const i = air < 0 ? this.lead : air;
    // The other one stands under the body: it is half way through its time on the ground.
    const u = air < 0 ? duty / 2 + 0.5 : duty + (1 - duty) * 0.3;
    if (air >= 0) this.swing(air, 0.3, floor);
    this.cycle = (u - i * 0.5 + 1) % 1;
  }

  private lift(i: 0 | 1, from: number, steps: Footstep[], floor: (x: number, z: number) => number) {
    const foot = this.feet[i];
    this.swing(i, from, floor);
    foot.down = false;
    steps.push({ kind: 'lift', foot: i, at: [...foot.at], yaw: foot.yaw });
  }

  /** From where the foot is now, it swings. */
  private swing(i: number, from: number, floor: (x: number, z: number) => number) {
    const { at, yaw, pitch } = this.feet[i];
    const high = at[1] - floor(at[0], at[2]);
    this.swings[i] = { from, s: from, at: [...at], high, yaw, pitch };
  }
}

/** Which way the ground faces at a place, over about the length of a foot. */
function facing(
  floor: (x: number, z: number) => number,
  x: number,
  z: number,
): [number, number, number] {
  const e = 0.14;
  const dx = (floor(x - e, z) - floor(x + e, z)) / (2 * e);
  const dz = (floor(x, z - e) - floor(x, z + e)) / (2 * e);
  const l = Math.hypot(dx, 1, dz);
  return [dx / l, 1 / l, dz / l];
}
