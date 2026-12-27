/**
 * The mountain the radio tower stands on (docs/specs/drive-radio-tower.md), in the planet's own
 * stone: beds of rust and cream tipped toward the sun, one path winding up it.
 */

import * as THREE from 'three';
import { BEDDED, marsRock } from '@/components/space/mars-rock';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { noise, PEAK, peakHeight, reachAt } from '@/lib/art/radio-tower';
import { MARS_GROUND } from '@/lib/art/space';

/** Rings from the middle out, and points round each. */
export interface MountainFine {
  round: number;
  rings: number;
}

/** Its heights on a square net, read between the knots: most of what is asked of it is asked often. */
function net(step = 3) {
  const half = PEAK.r + 60;
  const n = Math.ceil((half * 2) / step) + 1;
  const y = new Float32Array(n * n);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) y[j * n + i] = peakHeight(i * step - half, j * step - half).y;
  return (x: number, z: number) => {
    const u = Math.min(n - 1.001, Math.max(0, (x + half) / step));
    const v = Math.min(n - 1.001, Math.max(0, (z + half) / step));
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const [a, b, k] = [u - i, v - j, j * n + i];
    return (y[k] * (1 - a) + y[k + 1] * a) * (1 - b) + (y[k + n] * (1 - a) + y[k + n + 1] * a) * b;
  };
}

export function mountain({ round, rings }: MountainFine = { round: 520, rings: 230 }): THREE.Mesh {
  const row = round + 1;
  const n = row * (rings + 1);
  const pos = new Float32Array(n * 3);
  const uv = new Float32Array(n * 2);
  const bake = new Float32Array(n * 4);
  const high = net();
  const [sx, sy, sz] = MARS_LIGHT;
  const flat = Math.hypot(sx, sz);
  for (let j = 0; j <= rings; j++) {
    const v = j / rings;
    for (let i = 0; i <= round; i++) {
      const a = ((i % round) / round) * Math.PI * 2;
      const r = (reachAt(a) + 26) * (0.1 * v + 0.9 * v ** 1.12);
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const h = peakHeight(x, z);
      const k = j * row + i;
      // How steep it is here: steep stone is bare and bitten, level ground carries sand.
      const e = 2.2;
      const gx = (high(x + e, z) - high(x - e, z)) / (2 * e);
      const gz = (high(x, z + e) - high(x, z - e)) / (2 * e);
      const slope = Math.hypot(gx, gz);
      const bite = THREE.MathUtils.clamp((slope - 0.7) * 0.8, 0, 1) * (1 - h.on);
      const out = bite * 5.5 * (noise(h.y * 0.21 + 3, a * 11) - 0.45);
      const l = slope || 1;
      pos.set([x - (gx / l) * out, h.y, z - (gz / l) * out], k * 3);
      const sand =
        Math.max(h.on, h.flat * 0.8, THREE.MathUtils.smoothstep(0.62 - slope, 0, 0.35)) +
        THREE.MathUtils.smoothstep(12 - h.y, 0, 10);
      uv.set([-(BEDDED + h.y + x * 0.07 - z * 0.035 + 26), Math.min(1, sand)], k * 2);
      // Whether the low sun reaches it, looked for up the slope.
      let sun = 1;
      for (let s = 5; s < 420; s *= 1.32) {
        const over = high(x + (sx / flat) * s, z + (sz / flat) * s) - (h.y + 1.5 + (sy / flat) * s);
        if (over > 0) sun = Math.min(sun, Math.max(0, 1 - over / (1 + s * 0.05)));
        if (sun === 0) break;
      }
      // How much sky it sees: less in the gullies.
      const w = 13;
      const round4 = (high(x + w, z) + high(x - w, z) + high(x, z + w) + high(x, z - w)) / 4;
      const open = THREE.MathUtils.clamp(0.92 - (round4 - h.y) * 0.06, 0.35, 1);
      bake.set([open, sun, 0, 0], k * 4);
    }
  }
  // The edge of a shadow is soft here, not a row of teeth.
  for (let pass = 0; pass < 3; pass++) {
    const was = bake.slice();
    for (let j = 1; j < rings; j++)
      for (let i = 0; i <= round; i++) {
        const side = (d: number) => was[(j * row + ((i + d + round) % round)) * 4 + 1];
        const k = j * row + i;
        const near =
          was[(k - row) * 4 + 1] + was[(k + row) * 4 + 1] + side(-1) + side(1) + side(-2) + side(2);
        bake[k * 4 + 1] = (was[k * 4 + 1] * 2 + near) / 8;
      }
  }
  const idx = new Uint32Array(round * rings * 6);
  let q = 0;
  for (let j = 0; j < rings; j++)
    for (let i = 0; i < round; i++) {
      const k = j * row + i;
      idx.set([k, k + 1, k + row, k + row, k + 1, k + row + 1], q);
      q += 6;
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('aBake', new THREE.BufferAttribute(bake, 4));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, marsRock());
  m.position.set(PEAK.x, MARS_GROUND, PEAK.z);
  m.castShadow = m.receiveShadow = true;
  m.userData.mountain = true;
  return m;
}
