/**
 * How a fighter walks, runs and stands (docs/specs/drive-blade.md). Pure: no three.js.
 *
 * Asked 2026-12-25: "Improve … body poses and walking". A foot that is down stays where it is on the
 * floor until its turn comes to lift, whatever the body does over it; the hips ride over the feet,
 * turn with the leg in front and lean into the way they go, and the shoulders answer them.
 */

import type { Vec2 } from './blade-duel';

/**
 * Walks with a character of their own, for when nobody is in reach. Asked 2026-12-25: "the main
 * character has a funny walk and main boss as well we need to develop these funky walks"; "do
 * different types of funky walks … a bit like a cowboy, or a bit like loose … or in a funny way like
 * you did at the start … categorized and kept as different walking styles".
 * `strut`: bouncy and pleased with itself. `prowl`: slow and slinky, one foot across the other.
 * `cowboy`: bow-legged and wide, in no hurry. `loose`: everything hangs and swings.
 */
export type Manner = 'strut' | 'prowl' | 'cowboy' | 'loose';
/** Every way to walk there is; the first one is the plain walk, funny as it was at the start. */
export type WalkStyle = 'first' | Manner;
export const WALK_STYLES: WalkStyle[] = ['first', 'cowboy', 'loose', 'strut', 'prowl'];

/** How big each part of a manner is, on top of the plain walk (metres and radians, size 1). */
const MANNERS: Record<Manner, MannerSize> = {
  strut: {
    bounce: 0.05,
    sink: 0.05,
    sway: 0.05,
    roll: 0.17,
    dip: 0.2,
    twist: 0.24,
    lean: -0.07,
    nod: 0.2,
    tilt: 0.1,
    poke: 0.055,
    lift: 0.15,
    wide: 0.05,
    toes: 0.22,
    arm: 0.75,
    bow: 0,
  },
  prowl: {
    bounce: 0.022,
    sink: 0.09,
    sway: 0.1,
    roll: 0.24,
    dip: 0.13,
    twist: 0.32,
    lean: -0.15,
    nod: -0.05,
    tilt: 0.24,
    poke: 0.02,
    lift: 0.2,
    wide: -0.15,
    toes: 0.05,
    arm: 0.5,
    bow: 0,
  },
  cowboy: {
    bounce: 0.012,
    sink: 0.07,
    sway: 0.075,
    roll: 0.1,
    dip: 0.24,
    twist: 0.12,
    lean: -0.13,
    nod: 0.05,
    tilt: 0.07,
    poke: 0.01,
    lift: 0.03,
    wide: 0.13,
    toes: 0.42,
    arm: 0.1,
    bow: 1.1,
  },
  loose: {
    bounce: 0.06,
    sink: 0.11,
    sway: 0.085,
    roll: 0.2,
    dip: 0.3,
    twist: 0.45,
    lean: 0.03,
    nod: 0.34,
    tilt: 0.3,
    poke: 0.05,
    lift: 0.1,
    wide: 0.02,
    toes: 0.18,
    arm: 1.7,
    bow: 0.25,
  },
};
interface MannerSize {
  /** Up and down twice a round, and how deep in the knees it stays. */
  bounce: number;
  sink: number;
  /** The hips from side to side, and tipping; the shoulders dipping against them, and turning. */
  sway: number;
  roll: number;
  dip: number;
  twist: number;
  lean: number;
  /** The head: nodding on the beat, tipping over, and out ahead like a pigeon's. */
  nod: number;
  tilt: number;
  poke: number;
  /** A foot: how much higher it goes, how much wider it is set down, how far its toes turn out. */
  lift: number;
  wide: number;
  toes: number;
  arm: number;
  /** The knees out to the sides. */
  bow: number;
}

/** A foot, in the arena's metres. */
export interface Sole {
  at: Vec2;
  /** The way it points (radians, like a fighter's yaw). */
  yaw: number;
  /** How high the ankle is over where it stands. */
  lift: number;
  /** Heel up (+), toes up (-), in radians. */
  pitch: number;
  /** Standing on the floor. */
  down: boolean;
  from: Vec2;
  yaw0: number;
  pitch0: number;
  /** How far through its step it is (0..1), and how long a step not in stride takes (s). */
  u: number;
  time: number;
}

/** What walking does to the rest of the body (its own metres and radians). */
export interface Ride {
  /** How much of a walk this is (0 standing, 1 going), and how much of that is a run. */
  on: number;
  run: number;
  /** Round once for two steps; the left foot comes down at 0. */
  phase: number;
  /** The hips: up, to the right, turned to the right, tipped to the right. */
  up: number;
  right: number;
  hips: number;
  roll: number;
  /** The shoulders against them, turned to the right. */
  chest: number;
  /** All of it, leaning the way it goes: forward, and to the right. */
  lean: number;
  tip: number;
  /** An arm that swings free: forward (+) or back (-). */
  arm: number;
  /** The shoulders tipping to the right on their own; the head nodding, tipping, and out ahead. */
  dip: number;
  nod: number;
  tilt: number;
  poke: number;
  /** The knees out to the sides. */
  bow: number;
  /** How much of a manner is in it (0..1), rounds walked so, and how many of them a second. */
  funk: number;
  rounds: number;
  rate: number;
}

export interface Going {
  pos: Vec2;
  vel: Vec2;
  /** The way the body faces. */
  face: number;
  size: number;
  /** Where the feet belong when it is not walking: left, right. */
  stand: [Vec2, Vec2];
  /** Free to walk; a cut plants its feet where it wants them, and quickly. */
  free: boolean;
  /** Walks in its own manner, while it has the room for it. */
  manner?: Manner | null;
}

const TAU = Math.PI * 2;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const smooth = (u: number) => u * u * (3 - 2 * u);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const mix = (a: number, b: number, u: number) => a + (b - a) * u;
const part = (x: number) => x - Math.floor(x);

/** Slower than this it only shifts its feet (m/s). */
export const STROLL = 0.6;
/** Two steps, one with each foot, at this speed: how far (for a body of size 1), how long. */
export const strideOf = (speed: number) => 0.74 + 0.36 * speed;
/** The share of its round a foot is down: a walk always has one on the floor, a run does not. */
export const dutyOf = (run: number) => 0.62 - 0.25 * run;
export const runOf = (speed: number) => clamp((speed - 2.4) / 2.8, 0, 1);

export class Gait {
  readonly feet: [Sole, Sole];
  readonly ride: Ride = {
    on: 0,
    run: 0,
    phase: 0,
    up: 0,
    right: 0,
    hips: 0,
    roll: 0,
    chest: 0,
    lean: 0,
    tip: 0,
    arm: 0,
    dip: 0,
    nod: 0,
    tilt: 0,
    poke: 0,
    bow: 0,
    funk: 0,
    rounds: 0,
    rate: 0,
  };
  /** The manner it is in, or was in last, while that dies away. */
  private manner: MannerSize = MANNERS.strut;
  private going = false;
  private vel: Vec2 = [0, 0];
  private rush: Vec2 = [0, 0];
  /** How far the hips turn toward the way it goes, and whether it goes backward. */
  private toward = 0;
  private backing = false;

  constructor() {
    const sole = (): Sole => ({
      at: [0, 0],
      yaw: 0,
      lift: 0,
      pitch: 0,
      down: true,
      from: [0, 0],
      yaw0: 0,
      pitch0: 0,
      u: 1,
      time: 0.16,
    });
    this.feet = [sole(), sole()];
  }

  /** Puts both feet where they belong at once (off the floor, or just come into the world). */
  set(g: Going) {
    this.feet.forEach((s, i) => {
      s.at = [...g.stand[i]];
      s.yaw = g.face + (i === 0 ? 0.22 : -0.22);
      s.lift = 0;
      s.pitch = 0;
      s.u = 1;
      s.down = true;
    });
    this.going = false;
  }

  step(g: Going, dt: number): Ride {
    const r = this.ride;
    const speed = Math.hypot(g.vel[0], g.vel[1]);
    if (g.manner) this.manner = MANNERS[g.manner];
    const funky = g.free && g.manner && speed > STROLL ? 1 : 0;
    r.funk += (funky - r.funk) * (1 - Math.exp(-(funky ? 5 : 11) * dt));
    const go = g.free && speed > (this.going ? STROLL * 0.7 : STROLL);
    const run = runOf(speed);
    const duty = dutyOf(run);
    const time = Math.min(1.05, (strideOf(speed) * g.size) / Math.max(0.1, speed));
    const [sin, cos] = [Math.sin(g.face), Math.cos(g.face)];
    const ahead = g.vel[0] * sin + g.vel[1] * cos;
    const right = -g.vel[0] * cos + g.vel[1] * sin;
    if (go && !this.going) this.start(g, duty);
    this.going = go;
    r.rate = go ? 1 / time : 0;
    r.rounds = funky ? r.rounds + dt * r.rate : 0;
    if (go) {
      r.phase = part(r.phase + dt / time);
      const way = Math.atan2(right, ahead);
      if (Math.abs(way) > 1.9) this.backing = true;
      else if (Math.abs(way) < 1.3) this.backing = false;
      const turn = this.backing ? wrap(way + Math.PI) : way;
      this.toward += (clamp(turn * 0.55, -0.8, 0.8) - this.toward) * (1 - Math.exp(-10 * dt));
    } else this.toward *= Math.exp(-9 * dt);
    this.feet.forEach((s, i) => {
      if (go) this.stride(s, i, g, { speed, run, duty, time, ahead });
      else this.shift(s, i, g, dt);
    });
    this.carry(g, dt, { speed, run, duty, ahead, right });
    return r;
  }

  /** Off it goes with the foot that is farther behind. */
  private start(g: Going, duty: number) {
    const behind = (s: Sole) =>
      (s.at[0] - g.pos[0]) * g.vel[0] + (s.at[1] - g.pos[1]) * g.vel[1] - (s.down ? 0 : 99);
    const first = behind(this.feet[0]) < behind(this.feet[1]) ? 0 : 1;
    this.ride.phase = part(duty + (first === 0 ? 0 : 0.5));
  }

  private yawOf(g: Going, i: number) {
    const out = 0.1 + this.manner.toes * this.ride.funk;
    return g.face - this.toward * 1.2 + (i === 0 ? out : -out);
  }

  private stride(
    s: Sole,
    i: number,
    g: Going,
    w: { speed: number; run: number; duty: number; time: number; ahead: number },
  ) {
    const k = part(this.ride.phase + i * 0.5);
    const push = mix(0.62, 1, w.run);
    // Going backward or sideways a foot is set down flatter.
    const front = clamp(w.ahead / Math.max(0.1, w.speed), -0.35, 1);
    const reach = clamp(w.speed / 2, 0.35, 1);
    if (k < w.duty) {
      if (!s.down) {
        s.down = true;
        s.u = 1;
        s.lift = 0;
        s.pitch0 = s.pitch;
      }
      const u = k / w.duty;
      const heel = clamp((u - 0.55) / 0.45, 0, 1) ** 1.6;
      s.pitch = s.pitch0 * (1 - clamp(u / 0.18, 0, 1)) + heel * push * front * reach;
      return;
    }
    if (s.down) {
      s.down = false;
      s.from = [...s.at];
      s.yaw0 = s.yaw;
      s.pitch0 = s.pitch;
    }
    s.u = (k - w.duty) / (1 - w.duty);
    const left = (1 - s.u) * (1 - w.duty) * w.time;
    // It comes down ahead by as much as the body goes over it before the middle of the stand.
    const lead = left + w.duty * w.time * mix(0.5, 0.42, w.run);
    const { funk } = this.ride;
    const apart = mix(0.1, 0.055, w.run) + this.manner.wide * funk * (1 - w.run * 0.5);
    const wide = (i === 0 ? -1 : 1) * g.size * apart;
    const to: Vec2 = [
      g.pos[0] + g.vel[0] * lead - Math.cos(g.face) * wide,
      g.pos[1] + g.vel[1] * lead + Math.sin(g.face) * wide,
    ];
    const e = smooth(s.u);
    s.at = [mix(s.from[0], to[0], e), mix(s.from[1], to[1], e)];
    s.yaw = s.yaw0 + wrap(this.yawOf(g, i) - s.yaw0) * e;
    // A runner's heel comes up behind first; a walker's foot only clears the floor.
    s.lift =
      g.size *
      (mix(0.075, 0.3, w.run) + this.manner.lift * funk * (1 - w.run * 0.6)) *
      reach *
      Math.sin(Math.PI * s.u ** 0.72);
    s.pitch = mix(s.pitch0, -0.32 * front * reach, smooth(clamp(s.u * 1.15, 0, 1)));
  }

  /** Not walking: a foot steps over to where the body needs it, one after the other. */
  private shift(s: Sole, i: number, g: Going, dt: number) {
    const want = g.stand[i];
    const yaw = g.face + (i === 0 ? 0.16 : -0.42);
    const off = Math.hypot(s.at[0] - want[0], s.at[1] - want[1]);
    const other = this.feet[1 - i];
    const far = Math.hypot(other.at[0] - g.stand[1 - i][0], other.at[1] - g.stand[1 - i][1]);
    if (s.down) {
      s.pitch *= Math.exp(-14 * dt);
      const late = off > 0.75;
      const wrung = Math.abs(wrap(s.yaw - yaw)) > 0.6;
      if ((off > 0.2 || wrung) && (other.down || late) && (off >= far || late || wrung)) {
        s.down = false;
        s.from = [...s.at];
        s.yaw0 = s.yaw;
        s.pitch0 = s.pitch;
        s.u = 0;
        s.time = g.free ? 0.2 : 0.11;
      } else return;
    }
    s.u = Math.min(1, s.u + dt / s.time);
    const e = smooth(s.u);
    const k = clamp(dt / s.time / Math.max(1e-3, 1 - s.u + dt / s.time), 0, 1);
    // From wherever it is, so a stride cut short is carried on.
    s.at = [mix(s.at[0], want[0], Math.max(k, e * e)), mix(s.at[1], want[1], Math.max(k, e * e))];
    s.yaw += wrap(yaw - s.yaw) * Math.max(k, e * e);
    s.lift = Math.max(
      s.lift * (1 - k),
      g.size * Math.min(0.12, 0.04 + off * 0.16) * Math.sin(Math.PI * s.u),
    );
    s.pitch = mix(s.pitch, 0, k);
    if (s.u >= 1) {
      s.down = true;
      s.lift = 0;
    }
  }

  /** What the legs do to everything over them. */
  private carry(
    g: Going,
    dt: number,
    w: { speed: number; run: number; duty: number; ahead: number; right: number },
  ) {
    const r = this.ride;
    const soft = 1 - Math.exp(-11 * dt);
    r.on += ((this.going ? clamp(w.speed / 1.6, 0.3, 1) : 0) - r.on) * soft;
    r.run += ((this.going ? w.run : 0) - r.run) * soft;
    const round = r.phase * TAU;
    // The middle of the left foot's stand: a walker is highest there, a runner lowest.
    const mid = round - w.duty * Math.PI;
    r.up = r.on * (mix(0.02, -0.05, r.run) * Math.cos(2 * mid) - mix(0.02, 0.07, r.run));
    r.right = -r.on * mix(0.035, 0.015, r.run) * Math.cos(mid);
    r.roll = r.on * mix(0.05, 0.07, r.run) * Math.cos(mid);
    const swing = r.on * mix(0.13, 0.24, r.run) * Math.cos(round);
    r.hips = swing + this.toward;
    r.chest = -swing * mix(0.7, 1.1, r.run);
    r.arm = -r.on * Math.cos(round);
    // Its own manner, on the same beat: every part of it answers the foot that stands.
    const m = this.manner;
    const k = r.funk * r.on;
    const beat = Math.cos(2 * mid);
    const side = Math.cos(mid);
    r.up += k * (m.bounce * beat - m.sink);
    r.right -= k * m.sway * side;
    r.roll += k * m.roll * side;
    r.hips += k * m.twist * Math.cos(round);
    r.chest -= k * m.twist * 1.25 * Math.cos(round);
    r.dip = -k * m.dip * side;
    r.arm *= 1 + k * m.arm;
    r.nod = k * m.nod * Math.cos(2 * mid + 0.9);
    r.poke = k * m.poke * Math.cos(2 * mid + 0.9);
    r.bow = k * m.bow;
    r.tilt = k * m.tilt * side;
    // Leaning: into the way it goes, more while it picks up speed, back while it stops.
    if (dt > 1e-4) {
      const quick = 1 - Math.exp(-9 * dt);
      for (const i of [0, 1]) {
        this.rush[i] += ((g.vel[i] - this.vel[i]) / dt - this.rush[i]) * quick;
        this.vel[i] = g.vel[i];
      }
    }
    const [sin, cos] = [Math.sin(g.face), Math.cos(g.face)];
    const free = g.free ? 1 : 0.35;
    const lean = w.ahead * 0.034 + (this.rush[0] * sin + this.rush[1] * cos) * 0.009;
    const tip = w.right * 0.022 + (-this.rush[0] * cos + this.rush[1] * sin) * 0.007;
    r.lean += (clamp(lean, -0.24, 0.38) * free + m.lean * k - r.lean) * soft;
    r.tip += (clamp(tip, -0.26, 0.26) * free - r.tip) * soft;
  }
}
