/**
 * Ram, who shoves (docs/specs/drive-bike-racers.md): the biggest of the riders. The one idea on him is
 * his horns: two exhaust pipes, curled as a ram's are, embers in their mouths.
 */

import * as THREE from 'three';
import { port } from '@/components/canyon/glass';
import type { RobotChoice } from '@/components/mothership/rebel-robot';
import { ease, mix, sheet } from '@/components/mothership/tailor';
import { mesh } from '@/components/pirates/paint';
import { finish, type RobotHead } from '@/components/robots/head';
import { hang, pipe, type Site, shop, type Tone, turned } from '@/components/robots/kit';
import { NECKS } from '@/components/robots/necks';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const TURN = Math.PI * 2;

export const RAM: Tone = {
  plate: '#8d4a2a',
  second: '#4a3428',
  dark: '#2a1f19',
  trim: '#a08a6c',
  pad: '#3a281c',
  light: null,
  painted: true,
};

/** How far round a horn goes (radians), and how wide its pipe is at its root and at its mouth (m). */
const ROUND = 5.9;
const PIPE = [0.052, 0.03];

/** The middle of the pipe, `u` of the way along: out of the side of the head, up, back, under, forward, out. */
export function horn(side: number, u: number): THREE.Vector3 {
  const a = 1.1 + u * ROUND;
  const r = 0.085 + 0.03 * u;
  return V(
    side * (0.05 + 0.1 * u + 0.12 * u ** 3),
    0.03 - 0.03 * u + Math.sin(a) * r,
    -0.04 + Math.cos(a) * r,
  );
}

/** A ribbed pipe along the horn, open at its mouth. */
function widening(side: number, [nu, nv]: [number, number]) {
  const line = new THREE.CatmullRomCurve3(Array.from({ length: 40 }, (_, i) => horn(side, i / 39)));
  const f = line.computeFrenetFrames(nv);
  const pos: number[] = [];
  const index: number[] = [];
  for (let j = 0; j <= nv; j++) {
    const u = j / nv;
    const at = line.getPointAt(u);
    // Ribbed, as a horn is; and a lip at its mouth.
    const rib = 1 + 0.07 * Math.max(0, Math.sin(u * 95)) + 0.3 * Math.max(0, (u - 0.965) / 0.035);
    const r = (PIPE[0] + (PIPE[1] - PIPE[0]) * u) * rib;
    for (let i = 0; i <= nu; i++) {
      const a = (i / nu) * Math.PI * 2;
      const p = at
        .clone()
        .addScaledVector(f.normals[j], Math.cos(a) * r)
        .addScaledVector(f.binormals[j], Math.sin(a) * r);
      pos.push(p.x, p.y, p.z);
      if (i === nu || j === nv) continue;
      const k = j * (nu + 1) + i;
      index.push(k, k + 1, k + nu + 1, k + 1, k + nu + 2, k + nu + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return { g, end: line.getPointAt(1), way: line.getTangentAt(1) };
}

/** Down the middle of the face: from the back of the crown, over the brow, to the nose. */
const FACE = new THREE.CatmullRomCurve3([
  V(0, 0.03, -0.13),
  V(0, 0.062, -0.05),
  V(0, 0.035, 0.05),
  V(0, -0.045, 0.135),
  V(0, -0.105, 0.185),
]);
/** On the skull: `a` round from the top, `v` from the back to the nose, `off` above the paint. */
const on = (a: number, v: number, off = 0) => {
  const at = FACE.getPoint(v);
  const way = FACE.getTangent(v);
  const up = V(0, way.z, -way.y);
  const round = Math.sqrt(Math.max(0, 1 - (1 - Math.min(1, v / 0.42)) ** 2.4));
  const r = round * mix(0.112, 0.058, ease(v, 0.35, 0.92)) + off;
  // Broad across the brow, and flat down the nose.
  const c = Math.cos(a);
  const s = Math.sin(a);
  const flat = 1 - 0.14 * Math.max(0, c) ** 4 * ease(v, 0.3, 0.6);
  return at.add(V(s * r * 0.92, 0, 0)).addScaledVector(up, c * r * flat);
};

function head(env: THREE.Texture | null, fine: boolean): RobotHead {
  const g = new THREE.Group();
  const s: Site = { p: shop(env, fine), g, t: RAM };
  const { p, t } = s;
  mesh(
    sheet(
      (u, v) => on(u * TURN, v),
      [p.n(72), p.n(64)],
      { base: t.plate, dye: (u) => (Math.abs(u - 0.5) < 0.2 ? t.second : t.plate) },
      true,
    ),
    p.skin(true),
    g,
  );
  // The nose is what he pushes with: a thick iron plate, slots to breathe in it.
  const nose = hang(g, FACE.getPoint(1), FACE.getTangent(1));
  turned(
    s,
    nose,
    [
      [0.05, -0.045],
      [0.067, -0.03],
      [0.068, 0.004],
      [0.058, 0.016],
      [0, 0.018],
    ],
    p.worn(t.dark),
    44,
  );
  for (const y of [-0.022, 0, 0.022])
    pipe(s, nose, [V(-0.03, y, 0.018), V(0, y, 0.0185), V(0.03, y, 0.018)], 0.0045, p.worn(t.trim));
  // A strip of iron down the middle of the brow, bolted on.
  for (const x of [-0.012, 0, 0.012])
    pipe(
      s,
      g,
      Array.from({ length: 14 }, (_, i) => on(x * 9, mix(0.24, 0.9, i / 13), 0.002)),
      0.0062,
      p.worn(t.dark),
    );
  for (const x of [1, -1]) {
    const eye = on(x * 1.12, 0.6, -0.004);
    port(s, hang(g, eye, V(x * 0.8, 0.25, 0.75)), 0.027, p.black());
  }
  const steel = p.worn('#9a8a72', false, 0.36).clone();
  steel.side = THREE.DoubleSide;
  for (const x of [1, -1]) {
    const { g: geo, end, way } = widening(x, [p.n(28), p.n(190)]);
    mesh(geo, steel, g);
    // The fire at the bottom of it.
    const mouth = hang(g, end.clone().addScaledVector(way, -0.02), way);
    mesh(new THREE.CircleGeometry(PIPE[1], p.n(28)), p.glow('#ff7a2c', 1.7), mouth);
  }
  NECKS.bellows(s, g);
  g.scale.setScalar(1.12);
  return finish(g);
}

export const ram: RobotChoice = {
  own: { tone: RAM, head },
  body: 'shield',
  poncho: 'dust',
  hands: 'two paints',
  discs: false,
  cut: 'boots',
  cloth: 'dark',
};
