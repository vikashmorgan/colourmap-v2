/**
 * Keeps a blade out of heads (docs/specs/drive-blade.md, "Never through a head"). Asked 2026-12-26:
 * "the sword goes through their head, right? It blocks with their head, which is not realistic."
 *
 * A blade that would run through one is moved aside until it runs past it, and while its swing takes it
 * to the other side it goes round, over the helmet, instead of jumping across.
 */

import * as THREE from 'three';

export interface Ball {
  at: THREE.Vector3;
  r: number;
}

/** How fast it goes round a head (radians a second), and how fast it comes back in line (1/s). */
const ROUND = 26;
const BACK = 22;
/** Nearer the fist than this the whole hilt moves aside; farther out the blade turns on it (m). */
const NEAR = 0.6;

interface Aside {
  way: THREE.Vector3;
  far: number;
}

/** One blade's way past the heads near it. */
export class Clear {
  private kept: Aside[] = [];

  /**
   * Moves a hilt and the way it points until the light between `from` and `to` (m along it) is
   * clear of every ball.
   */
  step(at: THREE.Vector3, dir: THREE.Vector3, from: number, to: number, balls: Ball[], dt: number) {
    this.kept.length = Math.min(this.kept.length, balls.length);
    balls.forEach((ball, i) => {
      const along = ball.at.clone().sub(at).dot(dir);
      const s = Math.max(from, Math.min(to, along));
      const off = at.clone().addScaledVector(dir, s).sub(ball.at);
      const d = off.length();
      this.kept[i] ??= { way: new THREE.Vector3(), far: 0 };
      const k = this.kept[i];
      const inside = d < ball.r;
      if (inside) {
        // The way out: as it came in, and round from there toward where the swing would have it.
        const out = off.clone().addScaledVector(dir, -off.dot(dir));
        if (out.lengthSq() < 1e-8) out.set(0, 1, 0).addScaledVector(dir, -dir.y);
        out.normalize();
        if (k.far < 1e-3) k.way.copy(out);
        else turn(k.way, out, dir, ROUND * dt);
        k.far = ball.r - off.dot(k.way);
      } else k.far *= Math.exp(-BACK * dt);
      if (k.far < 1e-3) {
        k.far = 0;
        return;
      }
      const hold = Math.max(0, Math.min(1, 1.5 - Math.abs(s) / NEAR));
      at.addScaledVector(k.way, k.far * hold);
      if (Math.abs(s) > 0.05 && hold < 1)
        dir
          .multiplyScalar(Math.abs(s))
          .addScaledVector(k.way, k.far * (1 - hold) * Math.sign(s))
          .normalize();
    });
  }
}

/** Turns `way` toward `to` round the axis `dir`, by `most` radians at most; it stays square to it. */
function turn(way: THREE.Vector3, to: THREE.Vector3, dir: THREE.Vector3, most: number) {
  way.addScaledVector(dir, -way.dot(dir));
  if (way.lengthSq() < 1e-8) way.copy(to);
  way.normalize();
  const across = new THREE.Vector3().crossVectors(way, to);
  const angle = Math.atan2(across.dot(dir), way.dot(to));
  way.applyAxisAngle(dir, Math.max(-most, Math.min(most, angle)));
}
