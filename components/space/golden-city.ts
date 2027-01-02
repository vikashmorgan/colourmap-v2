/**
 * The dome city on Mars in full gold (docs/specs/drive-space.md, "The dome city"). Asked
 * 2026-12-25, of its glass domes and the glass balls floating over it: "do them in full gold …
 * a bit geometric, triangles shape … those balls of gold, kind of, and those domes of gold".
 *
 * Each is a geodesic shell: flat gold triangles that each catch the low sun their own way, held in
 * paler gold bars, with round warm windows let into some of them. The tones are the oasis's own.
 */

import * as THREE from 'three';
import { DOME_FLOOR, MARS_BUBBLES, MARS_DOMES } from '@/lib/art/mars-city';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { copperSkin, Forge, GOLD, GOLD_SHINE, halos, nearAndFar, type Shade } from './copper';
import { porthole, windowFloor } from './flat-domes';
import { AIR, inAir } from './mars-air';

const TAU = Math.PI * 2;
const HALF = Math.PI / 2;
const UP = new THREE.Vector3(0, 1, 0);

/**
 * A ball of gold triangles `r` across the middle, about its own centre: `n` triangles along each
 * side of the twenty great ones it is made from. Whatever lies wholly below `cut` is left out, and so is
 * what lies wholly above `top`, where a dome is open.
 */
export function goldShell(
  f: Forge,
  r: number,
  n: number,
  cut = Number.NEGATIVE_INFINITY,
  top = Number.POSITIVE_INFINITY,
) {
  const p = new THREE.IcosahedronGeometry(r, n - 1).attributes.position;
  const at = (i: number) => new THREE.Vector3().fromBufferAttribute(p, i);
  const each = n * n;
  const bars = new Map<string, [THREE.Vector3, THREE.Vector3]>();
  const name = (v: THREE.Vector3) =>
    v
      .toArray()
      .map((x) => Math.round((x / r) * 1000) + 0)
      .join();
  const plates: number[] = [];
  for (let face = 0; face < p.count / 3 / each; face++) {
    const tris = Array.from({ length: each }, (_, i) =>
      [0, 1, 2].map((k) => at((face * each + i) * 3 + k)),
    );
    const mids = tris.map(([a, b, c]) => a.clone().add(b).add(c).divideScalar(3));
    const heart = mids.reduce((s, m) => s.add(m), new THREE.Vector3()).setLength(r);
    // The three plates round each great triangle's heart plate have the windows, so they make a
    // pattern that is the same all over the ball.
    const near = mids
      .map((m, i) => ({ i, d: m.distanceTo(heart) }))
      .sort((a, b) => a.d - b.d)
      .map((q) => q.i);
    const windows = new Set(near.slice(n > 2 ? 1 : 0, n > 2 ? 4 : 1));
    for (const [i, [a, b, c]] of tris.entries()) {
      if (Math.max(a.y, b.y, c.y) < cut || Math.min(a.y, b.y, c.y) > top) continue;
      plates.push(...a.toArray(), ...b.toArray(), ...c.toArray());
      for (const [u, v] of [
        [a, b],
        [b, c],
        [c, a],
      ]) {
        const key = [name(u), name(v)].sort().join('|');
        if (!bars.has(key)) bars.set(key, [u, v]);
      }
      if (!windows.has(i) || Math.min(a.y, b.y, c.y) < cut || Math.max(a.y, b.y, c.y) > top)
        continue;
      const out = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
      const side = out.clone().cross(UP).normalize();
      const turn = new THREE.Quaternion().setFromRotationMatrix(
        new THREE.Matrix4().makeBasis(out, side.clone().cross(out), side),
      );
      const wide = a.distanceTo(b);
      f.at(mids[i].x, mids[i].y, mids[i].z, turn, () => porthole(f, wide * 0.17));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(plates, 3));
  g.computeVertexNormals();
  // Each triangle is one plate of its own: no seam runs across it.
  const uv = new Float32Array((plates.length / 3) * 2);
  for (let i = 0; i < uv.length / 6; i++)
    uv.set(
      [0.3, 0.4, 1.7, 0.4, 1, 2.6].map((v, k) => v + (k % 2 ? 0 : 2 * i)),
      i * 6,
    );
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  f.add(g, 'copper');
  for (const [a, b] of bars.values()) f.bar(a, b, r * 0.011, 'sand');
}

/** A golden dome on the sand: a floor of round windows (two on the greatest), and the shell. */
export function goldDome(f: Forge, r: number) {
  const h = r * DOME_FLOOR;
  if (r > 200) {
    windowFloor(f, r * 1.06, h * 0.5, 40);
    f.at(0, h * 0.5, 0, 0, () => windowFloor(f, r * 1.02, h * 0.5, 36));
  } else windowFloor(f, r * 1.03, h, 24);
  goldShell(f, r, r > 200 ? 6 : 4, h * 0.9);
  // A small lantern on its crown.
  f.shaft([r * 0.13, r * 0.11, r * 0.04], [0, r * 0.985, 0], 'burnt', { seg: 24 });
  f.shaft([r * 0.075, r * 0.075, r * 0.06], [0, r * 1.02, 0], 'window', { seg: 18 });
  f.round(6, () => f.box([r * 0.014, r * 0.06, r * 0.014], [r * 0.08, r * 1.02, 0], 'sand'));
  f.turned(Forge.curve(r * 0.1, 0.7, 0, HALF, 8), [0, r * 1.08, 0], 'copper', { seg: 24 });
  f.lamp(0, r * 1.05, 0, r * 0.4, 0.9, r * 0.4);
}

/** A golden ball in the air: the shell, a belt of light, and a collar below for its glass tube. */
export function goldBall(f: Forge, r: number) {
  goldShell(f, r, 4);
  f.hoop(r * 1.012, r * 0.028, 0, 'sand', 0, TAU, 56);
  f.hoop(r * 1.036, r * 0.009, 0, 'neon', 0, TAU, 56);
  f.shaft([r * 0.17, r * 0.27, r * 0.14], [0, -r * 1.08, 0], 'burnt', { seg: 24 });
  f.hoop(r * 0.2, r * 0.018, -r * 1.06, 'neon', 0, TAU, 24);
  f.shaft([r * 0.2, r * 0.13, r * 0.06], [0, r * 0.97, 0], 'burnt', { seg: 24 });
  f.shaft([r * 0.03, r * 0.006, r * 0.42], [0, r * 1.02, 0], 'sand', { seg: 6 });
  f.lamp(0, -r * 1.15, 0, r * 0.9, 0.9, r * 0.6);
  f.round(6, () => f.lamp(r * 1.25, 0, 0, r * 0.7, 0.6, 0));
}

export interface GoldenCity {
  group: THREE.Group;
  /** The floating balls, each at its own height in `userData.home`. */
  balls: THREE.Group[];
}

/** Every dome and ball of the dome city, measured from the Mars floor. */
export function goldenCity(): GoldenCity {
  const group = new THREE.Group();
  const sun = new THREE.Vector3(...MARS_LIGHT);
  const skin = inAir(copperSkin('gilt'), { key: 'golden-city' });
  skin.envMapIntensity = GOLD_SHINE;
  const dress = (m: THREE.Material) => {
    if (!m.userData.air) inAir(m, { key: `golden-${m.type}` });
  };
  const make = (r: number, build: (f: Forge) => void, shades: Shade[] = []) => {
    const g = new THREE.Group();
    const { works, spills } = nearAndFar(
      build,
      sun,
      shades,
      skin,
      new THREE.Vector3(),
      r,
      dress,
      GOLD,
    );
    g.add(works, halos(spills, AIR.uAirT));
    group.add(g);
    return g;
  };
  // The domes stand still, so they are one piece.
  const far = Math.max(
    ...MARS_DOMES.map((d) => Math.hypot(d.x - MARS_DOMES[0].x, d.z - MARS_DOMES[0].z) + d.r),
  );
  const [{ x, z }] = MARS_DOMES;
  const domes = make(
    far,
    (f) => {
      for (const d of MARS_DOMES) f.at(d.x - x, 0, d.z - z, d.r, () => goldDome(f, d.r));
    },
    MARS_DOMES.map((d): Shade => [d.x - x, 0, d.z - z, d.r * 0.8]),
  );
  domes.position.set(x, 0, z);
  domes.userData.goldDomes = MARS_DOMES.length;
  const balls = MARS_BUBBLES.map((b, i) => {
    const g = make(b.r, (f) => f.at(0, 0, 0, i * 1.3, () => goldBall(f, b.r)));
    g.position.set(...b.pos);
    g.userData.goldBall = true;
    g.userData.home = b.pos[1];
    return g;
  });
  return { group, balls };
}
