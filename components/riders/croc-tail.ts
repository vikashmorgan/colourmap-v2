/**
 * The tail of the lizard who races (docs/specs/drive-bike-racers.md). Asked 2026-12-29: "Better tail game
 * for croc": it is heavy, and swings like it. It lies over the back wheel of the bike in an S, its end up.
 * In a bend it goes out to the other side and then whips past; on the flame it is pulled out straight; in a
 * jump it rises, and it slaps down after.
 */

import type * as THREE from 'three';
import { LINKS } from '@/components/blade/lizard-man';

/** What pulls at it. */
export interface Pull {
  /** How far its rider hangs into the bend: -1 to 1. */
  out: number;
  /** How far its hips are tipped forward (rad): the tail keeps to the ground, not to them. */
  tip: number;
  /** How fast it goes up (m/s). */
  rise: number;
  /** 0 to 1: how hard the bike pulls away. */
  haste: number;
}

/** Each joint is a spring; toward the end they are looser, so the end is late and goes too far. */
const STIFF = 95;
const DAMP = 5.2;
const STEP = 1 / 120;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

export class CrocTail {
  /** Turned to the side and up, joint by joint (rad), and how fast. */
  readonly side: number[] = Array(LINKS).fill(0);
  readonly up: number[] = Array(LINKS).fill(0);
  private sideV: number[] = Array(LINKS).fill(0);
  private upV: number[] = Array(LINKS).fill(0);
  private t = 0;

  /** Where each joint would come to rest. */
  private goal(i: number, { out, tip, rise, haste }: Pull): [number, number] {
    const u = i / (LINKS - 1);
    const loose = 1 - 0.55 * haste;
    // A slow wave runs down it all the time, wider toward its end.
    const wave = Math.sin(this.t * 2.6 - i * 0.62) * (0.035 + 0.13 * u) * loose;
    const side = 0.17 * out * (1 - 0.35 * u) + wave;
    // Up over the seat, down behind it, and its end up again.
    const rest = i === 0 ? 0.12 - tip : i < 3 ? 0.07 : i < 6 ? -0.2 * loose : 0.42 * loose * u;
    return [side, rest - clamp(rise, -6, 6) * 0.02];
  }

  step(dt: number, pull: Pull) {
    let left = clamp(dt, 0, 0.1);
    while (left > 1e-6) {
      const h = Math.min(left, STEP);
      left -= h;
      this.t += h;
      for (let i = 0; i < LINKS; i++) {
        const [side, up] = this.goal(i, pull);
        const k = STIFF * (1 - (0.72 * i) / LINKS);
        this.sideV[i] += (k * (side - this.side[i]) - DAMP * this.sideV[i]) * h;
        this.upV[i] += (k * (up - this.up[i]) - DAMP * 1.5 * this.upV[i]) * h;
        this.side[i] = clamp(this.side[i] + this.sideV[i] * h, -0.6, 0.6);
        this.up[i] = clamp(this.up[i] + this.upV[i] * h, -0.8, 1.2);
      }
    }
  }

  /** At rest at once, for whoever is seen for the first time. */
  settle(pull: Pull) {
    for (let i = 0; i < LINKS; i++) {
      [this.side[i], this.up[i]] = this.goal(i, pull);
      this.sideV[i] = this.upV[i] = 0;
    }
  }

  pose(links: THREE.Object3D[]) {
    links.forEach((link, i) => {
      link.rotation.set(this.up[i], this.side[i], 0);
    });
  }
}
