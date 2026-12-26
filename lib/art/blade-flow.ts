/**
 * How a fighter gets from one movement into the next (docs/specs/drive-blade.md). Pure: no three.js.
 *
 * Asked 2026-12-25: "that proper lightsaber continuous movement kind of feeling". A body never jumps
 * to its new movement and never stops first: whatever it was doing, and however fast, is carried
 * into what comes next and dies away inside it.
 */

import type { Pose, V3 } from './blade-moves';

const NUMBERS = ['twist', 'lean', 'side', 'turn', 'drop', 'tuck'] as const;

const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const scale = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const size = (a: V3) => Math.hypot(...a);
const near = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** The turn that takes one direction to another: its axis, as long as its angle (radians). */
export function turnFrom(a: V3, b: V3): V3 {
  const axis = cross(a, b);
  const s = size(axis);
  const angle = Math.atan2(s, dot(a, b));
  if (s > 1e-6) return scale(axis, angle / s);
  if (angle < 1) return [0, 0, 0];
  // Straight back: any way round will do.
  const side: V3 = Math.abs(a[1]) < 0.9 ? cross(a, [0, 1, 0]) : cross(a, [1, 0, 0]);
  return scale(side, angle / size(side));
}

/** A direction after such a turn. */
export function turned(v: V3, by: V3): V3 {
  const angle = size(by);
  if (angle < 1e-7) return v;
  const k = scale(by, 1 / angle);
  const c = Math.cos(angle);
  const out = add(add(scale(v, c), cross(k, v), Math.sin(angle)), k, dot(k, v) * (1 - c));
  return scale(out, 1 / size(out));
}

/** A blade swinging this fast (radians a second) goes on round rather than back. */
const CARRY = 3;
/** It only goes the long way when the short way is this far anyway (radians). */
const FAR = 1.75;

export class Flow {
  /** The body as it is now. */
  pose: Pose;
  private key = '';
  /** How far it still is from the new movement, and how fast that changes. */
  private x: number[] = Array(12).fill(0);
  private v: number[] = Array(12).fill(0);
  /** How fast the body itself moves: hilt, the numbers, the blade's turn. */
  private speed: number[] = Array(12).fill(0);

  constructor(start: Pose) {
    this.pose = start;
  }

  /**
   * One step. `to` is the movement now called for, `ahead` seconds from now; `key` names it, and
   * another name begins the handing over; `rate` is how quickly the old one dies away (1/s).
   * `dead`: it was stopped short, and carries nothing on.
   */
  step(to: (ahead: number) => Pose, key: string, dt: number, rate: number, dead = false): Pose {
    const want = to(0);
    if (key !== this.key) {
      this.key = key;
      const h = 1 / 240;
      const next = to(h);
      const going = apart(want, next).map((d) => d / h);
      this.x = apart(want, this.pose);
      this.v = this.speed.map((s, i) => (dead ? 0 : s) - going[i]);
      const left = this.x.slice(9) as V3;
      const far = size(left);
      const swing = this.speed.slice(9) as V3;
      if (!dead && far > FAR && dot(swing, left) / far > CARRY) {
        const round = scale(left, (far - Math.PI * 2) / far);
        this.x.splice(9, 3, ...round);
      }
    }
    if (dt <= 0) return this.pose;
    const fade = Math.exp(-rate * dt);
    for (let i = 0; i < this.x.length; i++) {
      const pull = this.v[i] + rate * this.x[i];
      this.x[i] = (this.x[i] + pull * dt) * fade;
      this.v[i] = (this.v[i] - rate * pull * dt) * fade;
    }
    const was = this.pose;
    const x = this.x;
    this.pose = {
      ...want,
      hilt: add(want.hilt, x.slice(0, 3) as V3),
      blade: turned(want.blade, x.slice(9) as V3),
    };
    NUMBERS.forEach((n, i) => {
      this.pose[n] = want[n] + x[3 + i];
    });
    this.pose.drop = Math.max(0, this.pose.drop);
    this.pose.tuck = Math.max(0, Math.min(1, this.pose.tuck));
    this.speed = apart(was, this.pose).map((d) => d / dt);
    return this.pose;
  }

  /** Knocks the blade `way` (right, up, ahead), `k` hard: it gives, the chest after it, and comes back. */
  jolt(way: V3, k: number) {
    this.v[3] += way[0] * 3 * k;
    this.v[4] += way[2] * 6 * k;
    const spin = cross(this.pose.blade, way);
    for (let i = 0; i < 3; i++) {
      this.v[i] += way[i] * 1.5 * k;
      this.v[9 + i] += spin[i] * 14 * k;
    }
  }
}

/** What it takes to get from one pose to another: hilt, the numbers, the blade's turn. */
function apart(a: Pose, b: Pose): number[] {
  return [
    ...add(b.hilt, a.hilt, -1),
    ...NUMBERS.map((n) => (n === 'turn' ? near(b[n] - a[n]) : b[n] - a[n])),
    ...turnFrom(a.blade, b.blade),
  ];
}
