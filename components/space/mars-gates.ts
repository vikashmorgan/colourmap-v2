/**
 * The great gates on Mars (docs/specs/drive-space.md, "Mars: the great gates"). Asked 2026-12-22:
 * "big arcs or huge like gates … made of stone, and the metallic gate … a thing I can pass
 * through", and "the use of textures, of metals, of glasses and rocks … and the use of neons".
 *
 * Rebuilt 2026-12-24 ("Round 24"): "improve … where there's a mixture of rocks … and buildings,
 * like those gates", in the copper domes' own metal and rock. Three makes, one plan each in
 * lib/art/mars-city.ts (MARS_GATES), from all rock to nearly all copper:
 * - stone: one arch of rock grown out of the ground, two copper collars on it;
 * - forged: two legs of rock and a copper crown bitten into them;
 * - metal: a copper ring standing out of a split boulder.
 * Conduits run up every one, and the pulse in them beats with the ore in the stone.
 *
 * Built at the origin facing +z, like a hoop, so the scene places it and spinHoop (props.ts)
 * lights it: the neon pieces carry the same userData as a hoop's (segment, glow).
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { MarsGate } from '@/lib/art/mars-city';
import { GATE_FOOT } from '@/lib/art/mars-city';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { GATE_NEON } from './amber';
import { bakeLight, copperSkin, Forge, halos, rockSkin, type Shade, type Tone } from './copper';
import { bandDome, porthole, portholeDome, whips } from './flat-domes';
import { AIR, inAir } from './mars-air';
import { HOOP_SEGMENTS } from './props';

function neon(k = 1.6): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    color: new THREE.Color(GATE_NEON).multiplyScalar(k),
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
}

const TAU = Math.PI * 2;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Soft noise over a place, -1..1: a few slow waves laid across each other. */
const swell = (x: number, y: number, z: number, s: number) =>
  Math.sin(x * 1.1 + s) * Math.sin(y * 1.3 + s * 2) * 0.5 +
  Math.sin(x * 2.3 - z * 1.7 + s * 3) * Math.sin(y * 2.1 + z * 1.9) * 0.32 +
  Math.sin(x * 4.7 + y * 3.9 + s) * Math.sin(z * 4.1 - y * 2.7 + s) * 0.18;

/**
 * An arch of rock, all one piece, as wind leaves one standing (asked 2026-12-24: "don't make like
 * pieces of rocks added together, but make one coherent arc of rock"). Its beds run round with it,
 * it swells and thins slowly, and at the foot it spreads into the ground with no seam. Ore shows on
 * its inner face. `arc` is the part that is stone (angles from +x, up is +y).
 */
export function rockRing(gate: MarsGate, seed: number, arc: [number, number] = [0, TAU]) {
  const [a0, a1] = arc;
  const whole = a1 - a0 > TAU - 0.01;
  const { r, thick } = gate;
  const n = Math.round(((a1 - a0) * r) / (thick * 0.17));
  const around = 30;
  const ground = -(r + thick + GATE_FOOT);
  const pos: number[] = [];
  const near: number[] = [];
  const ore: number[] = [];
  for (let i = 0; i < (whole ? n : n + 1); i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    const [ca, sa] = [Math.cos(a), Math.sin(a)];
    // Toward the ground it grows into its own hill.
    const low = Math.max(0, -sa - 0.25) / 0.75;
    const slow = swell(ca * 1.6, sa * 1.6, 0, seed);
    const t = thick * (1.14 + 0.5 * slow + 1.7 * low ** 1.6);
    const deep = thick * (0.72 + 0.2 * swell(ca * 2.1, sa * 2.1, 3, seed + 4) + 1.9 * low ** 1.5);
    const side = thick * 0.16 * Math.sin(a * 2 + seed) * (1 - low);
    for (let j = 0; j < around; j++) {
      const b = (j / around) * TAU;
      const [cb, sb] = [Math.cos(b), Math.sin(b)];
      const sq = 1 / Math.max(Math.abs(cb), Math.abs(sb)) ** 0.4;
      // Beds: hard ones stand out in long ribs round the arch, soft ones are worn in between.
      const lie = sb * 5.2 + cb * 1.4 + 0.5 * Math.sin(a * 3 + seed) + 0.25 * Math.sin(a * 7);
      const bed = Math.abs(Math.sin(lie)) ** 0.6;
      const lump = swell((ca * r) / thick, (sa * r) / thick, sb * 1.6 + cb, seed + 9);
      const k = sq * (0.84 + 0.2 * bed + 0.16 * lump);
      const R = Math.max(r * 1.012, r + t / 2 + (cb * k * t) / 2);
      let [x, y] = [ca * R, sa * R];
      let z = sb * k * deep + side;
      // Below, its outer side runs out into the sand on every hand, as a hill does.
      const up = Math.max(0, (y - ground) / (r * 0.8));
      if (up < 1) {
        const run = (1 - up) ** 2 * ((cb + 1) / 2);
        x *= 1 + 0.75 * run;
        z *= 1 + 0.9 * run;
        y = Math.max(y, ground - thick * 0.5);
      }
      pos.push(x, y, z);
      near.push(0.42 + 0.58 * bed);
      ore.push(Math.max(0, -cb * 1.6 - 0.35) * (0.45 + 0.55 * Math.max(0, lump + 0.4)));
    }
  }
  const index: number[] = [];
  const cols = whole ? n : n + 1;
  for (let i = 0; i < (whole ? cols : cols - 1); i++)
    for (let j = 0; j < around; j++) {
      const [p, q] = [i * around + j, i * around + ((j + 1) % around)];
      const next = ((i + 1) % cols) * around;
      const [u, v] = [next + j, next + ((j + 1) % around)];
      index.push(p, u, q, q, u, v);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return { geo: g, near, ore };
}

/** Part of a plated copper ring round the way through (angles from +x, up is +y). */
export function copperRing(
  f: Forge,
  R: number,
  t: number,
  paint: Tone,
  [a0, a1] = [0, TAU],
  deep = 1.5,
) {
  const seg = Math.max(8, Math.round((a1 - a0) * 13));
  const g = new THREE.TorusGeometry(R, t, 10, seg, a1 - a0);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, uv.getX(i) * Math.round((R * (a1 - a0)) / (t * 0.9)), uv.getY(i) * 6);
  g.rotateZ(a0);
  g.scale(1, 1, deep);
  g.computeVertexNormals();
  f.add(g, paint);
}

/** Something built out from the ring at an angle: its +x points away from the middle. */
const turnedTo = (a: number) => new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), a);
function out(f: Forge, a: number, R: number, build: () => void) {
  f.at(Math.cos(a) * R, Math.sin(a) * R, 0, turnedTo(a), build);
}

/** A copper sleeve gripping the ring: a round collar with two lips and a warm window each face. */
function clamp(f: Forge, a: number, gate: MarsGate, grip: number) {
  const t = gate.thick;
  // Set out a little, so it never narrows the way through.
  out(f, a, gate.r + grip * 0.93, () => {
    const w = t * 0.62;
    f.turned(
      [
        [grip * 0.99, -w],
        [grip * 1.05, -w],
        [grip * 1.05, -w],
        [grip * 1.05, -w * 0.7],
        [grip, -w * 0.62],
        [grip, w * 0.62],
        [grip * 1.05, w * 0.7],
        [grip * 1.05, w],
        [grip * 1.05, w],
        [grip * 0.99, w],
      ],
      [0, 0, 0],
      'copper',
      { seg: 24, plate: t * 0.32 },
    );
    for (const y of [-1, 1]) f.hoop(grip * 1.03, t * 0.05, y * w * 0.66, 'sand', 0, TAU, 24);
    f.hoop(grip * 1.02, t * 0.025, 0, 'neon', 0, TAU, 24);
    for (const s of [-1, 1]) {
      f.at(0, 0, s * grip, (-s * Math.PI) / 2, () => porthole(f, t * 0.2));
      f.lamp(0, 0, s * (grip + t * 0.6), t * 2.6, 1, 0);
    }
    f.at(grip, 0, 0, turnedTo(-Math.PI / 2), () => bandDome(f, t * 0.42));
  });
}

/** Points round the ring at a radius and a depth, for a conduit to run through. */
const run = (R: number, z: number, a0: number, a1: number, n = 14): [number, number, number][] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [Math.cos(a) * R, Math.sin(a) * R, z];
  });

/** The neon round the opening: a band of short arcs that chase round, and a glow that flares. */
function neonBand(g: THREE.Group, r: number, z: number) {
  const arc = (Math.PI * 2) / HOOP_SEGMENTS;
  for (let k = 0; k < HOOP_SEGMENTS; k++) {
    for (const side of [-1, 1]) {
      const seg = new THREE.Mesh(new THREE.TorusGeometry(r, 1.5, 6, 12, arc * 0.7), neon(2.2));
      seg.rotation.z = k * arc;
      seg.position.z = side * z;
      seg.userData.segment = k;
      g.add(seg);
    }
  }
  const glow = new THREE.Mesh(new THREE.TorusGeometry(r, 3.2, 8, 72), neon(1.1));
  (glow.material as THREE.MeshBasicMaterial).opacity = 0;
  glow.userData.glow = true;
  g.add(glow);
}

/** A great gate of the given make, built at the origin facing +z. */
export function marsArchGate(gate: MarsGate, seed = 5): THREE.Group {
  const g = new THREE.Group();
  const f = new Forge();
  const { r, thick: t } = gate;
  const sun = V(...MARS_LIGHT).applyAxisAngle(V(0, 1, 0), -gate.yaw);
  const ground = -(r + t + GATE_FOOT);
  // Where the stone ends and the copper takes over: all stone, stone legs, or a stone foot.
  const top: Record<MarsGate['kind'], number> = { stone: 0, forged: 1.75, metal: 3.9 };
  const half = top[gate.kind] / 2;
  const [c0, c1] = [Math.PI / 2 - half, Math.PI / 2 + half];
  if (gate.kind === 'stone') {
    // Two copper collars, high on the shoulders; the rest is bare rock.
    for (const a of [0.62, 2.3]) clamp(f, a, gate, t * 0.86);
  } else {
    const R = r + t * 0.56;
    copperRing(f, R, t * 0.42, 'copper', [c0, c1], 1.35);
    // Lips inside and out, and ribs across it.
    for (const s of [-1, 1]) {
      copperRing(f, r + t * 0.12, t * 0.1, 'sand', [c0, c1], 1);
      const lip = new THREE.TorusGeometry(R, t * 0.07, 6, 60, c1 - c0);
      lip.rotateZ(c0);
      lip.translate(0, 0, s * t * 0.56);
      f.add(lip, 'sand');
    }
    const n = Math.round((c1 - c0) * 5);
    for (let i = 1; i < n; i++)
      out(f, c0 + ((c1 - c0) * i) / n, R, () => {
        f.box([t * 1.02, t * 0.16, t * 1.28], [0, -t * 0.08, 0], 'burnt', { plate: t * 0.3 });
        if (i % 2)
          for (const s of [-1, 1])
            f.at(0, t * 0.62, s * t * 0.5, (-s * Math.PI) / 2, () => porthole(f, t * 0.15));
      });
    // Heavy jaws where copper bites into stone.
    for (const a of [c0, c1]) clamp(f, a, gate, t * 0.84);
    // A control house on the crown, with its antennas.
    out(f, Math.PI / 2, r + t * 0.98, () =>
      f.at(0, 0, 0, turnedTo(-Math.PI / 2), () => {
        portholeDome(f, t * 1.05, 10);
        f.at(t * 1.5, -t * 0.2, 0, 0.5, () => whips(f, t * 1.6));
      }),
    );
  }
  // Conduits up both faces, out of the ground on either side, carrying the pulse round.
  for (const z of [-1, 1]) {
    const R = r + t * (gate.kind === 'stone' ? 0.95 : 0.9);
    const d = z * t * (gate.kind === 'stone' ? 0.95 : 0.74);
    for (const s of [-1, 1]) {
      const from = -Math.PI / 2 + s * 0.75;
      const feet: [number, number, number][] = [
        [s * r * 0.98, ground - 4, z * t * 2.1],
        [s * r * 0.86, ground + t * 0.7, z * t * 1.7],
      ];
      f.conduit([...feet, ...run(R, d, from, -Math.PI / 2 + s * (Math.PI - 0.04), 12)], t * 0.075, {
        every: t * 1.6,
      });
    }
  }
  const shades: Shade[] = [];
  const rock = inAir(rockSkin(0x8f5636), { key: 'cliff' });
  const stones: THREE.BufferGeometry[] = [];
  const arc: [number, number] = gate.kind === 'stone' ? [0, TAU] : [c1 - 0.03, c0 + 0.03 + TAU];
  const ring = rockRing(gate, seed, arc);
  bakeLight(ring.geo, sun, shades, f.spills, (i) => ring.ore[i]);
  const bake = ring.geo.attributes.aBake;
  ring.near.forEach((k, i) => {
    bake.setX(i, bake.getX(i) * k);
    bake.setY(i, bake.getY(i) * (0.35 + 0.65 * k));
  });
  stones.push(ring.geo);
  const stone = new THREE.Mesh(mergeGeometries(stones) as THREE.BufferGeometry, rock);
  for (const q of stones) q.dispose();
  stone.userData.rock = true;
  g.add(stone);
  const works = f.finish(sun, shades, f.spills, copperSkin());
  for (const m of [...works.children] as THREE.Mesh[]) {
    inAir(m.material as THREE.Material, { key: 'gate' });
    g.add(m);
  }
  g.add(halos(f.spills, AIR.uAirT));
  // Every make carries the warm neon on both faces of its opening.
  neonBand(g, r + 0.8, t * 0.5);
  g.userData.gate = gate.kind;
  return g;
}
