/**
 * The great gates on Mars (docs/specs/drive-space.md, "Mars: the great gates"). Asked 2026-12-22:
 * "big arcs or huge like gates … made of stone, and the metallic gate … a thing I can pass
 * through", and "the use of textures, of metals, of glasses and rocks … and the use of neons".
 *
 * Three makes, one plan each in lib/art/mars-city.ts (MARS_GATES):
 * - stone: a ring of rough-cut blocks on a heap of rock, warm neon set into its inner face;
 * - forged: the stone ring holding a ring of dark metal, ribs clamping the two together;
 * - metal: a ring of plated steel with clamps and a chasing band of neon.
 *
 * Built at the origin facing +z, like a hoop, so the scene places it and spinHoop (props.ts)
 * lights it: the neon pieces carry the same userData as a hoop's (segment, glow).
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { MarsGate } from '@/lib/art/mars-city';
import { GATE_FOOT } from '@/lib/art/mars-city';
import { inAir } from './mars-air';
import { chance, strata } from './mars-land';
import { skin } from './mars-skin';
import { HOOP_SEGMENTS } from './props';

/** The warm neon: an orange that runs to amber, never cold. */
export const GATE_NEON = '#ff8a3a';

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

/** A rough block: a box with its corners pushed about, so no two look cut by a machine. */
function block(w: number, h: number, d: number, r: () => number): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d, 2, 2, 1).toNonIndexed();
  const p = g.attributes.position;
  const shove = new Map<string, [number, number, number]>();
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(2)},${p.getY(i).toFixed(2)},${p.getZ(i).toFixed(2)}`;
    let s = shove.get(key);
    if (!s) {
      s = [(r() - 0.5) * w * 0.16, (r() - 0.5) * h * 0.16, (r() - 0.5) * d * 0.12];
      shove.set(key, s);
    }
    p.setXYZ(i, p.getX(i) + s[0], p.getY(i) + s[1], p.getZ(i) + s[2]);
  }
  g.deleteAttribute('uv');
  g.computeVertexNormals();
  return g;
}

/** The ring of blocks round the opening, each one its own size, and the heap it stands on. */
function stoneRing(gate: MarsGate, seed: number): THREE.Mesh {
  const r = chance(seed);
  const R = gate.r + gate.thick / 2;
  const n = Math.round((Math.PI * 2 * R) / (gate.thick * 1.1));
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const arc = ((Math.PI * 2 * R) / n) * 1.04;
    const g = block(gate.thick * (1 + r() * 0.2), arc, gate.thick * (1.3 + r() * 0.4), r);
    g.rotateZ(a);
    g.translate(Math.cos(a) * R, Math.sin(a) * R, 0);
    parts.push(g);
  }
  // The heap of rock it stands on, sunk into the sand.
  const foot = GATE_FOOT + gate.thick;
  for (let i = 0; i < 7; i++) {
    const s = gate.thick * (0.9 + r() * 0.9);
    const g = new THREE.IcosahedronGeometry(s, 1).toNonIndexed();
    g.deleteAttribute('uv');
    g.scale(1.3, 0.8, 1);
    g.translate((r() - 0.5) * gate.thick * 3, -R - foot * 0.5 - r() * foot * 0.6, (r() - 0.5) * 18);
    parts.push(g);
  }
  const mesh = new THREE.Mesh(mergeGeometries(parts) as THREE.BufferGeometry, strata());
  for (const g of parts) g.dispose();
  return mesh;
}

/** A ring of plated steel: the band, its two lips, and clamps round it. */
function steelRing(r: number, thick: number, clamps: number): THREE.Mesh {
  const parts: THREE.BufferGeometry[] = [];
  const band = new THREE.TorusGeometry(r + thick / 2, thick / 2, 10, 72);
  band.scale(1, 1, 1.6);
  parts.push(band);
  for (const z of [-1, 1]) {
    const lip = new THREE.TorusGeometry(r + thick * 0.2, thick * 0.18, 6, 72);
    lip.translate(0, 0, z * thick * 0.85);
    parts.push(lip);
  }
  for (let i = 0; i < clamps; i++) {
    const a = (i / clamps) * Math.PI * 2;
    const c = new THREE.BoxGeometry(thick * 1.5, thick * 0.6, thick * 2.2);
    c.rotateZ(a);
    c.translate(Math.cos(a) * (r + thick * 0.6), Math.sin(a) * (r + thick * 0.6), 0);
    parts.push(c);
  }
  const flat = parts.map((g) => {
    const f = g.toNonIndexed();
    f.deleteAttribute('uv');
    g.dispose();
    return f;
  });
  const mat = skin(0x5a4e44, { key: 'gate-steel', ribbed: true });
  const mesh = new THREE.Mesh(mergeGeometries(flat) as THREE.BufferGeometry, mat);
  for (const g of flat) g.dispose();
  return mesh;
}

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
  if (gate.kind === 'stone' || gate.kind === 'forged') g.add(stoneRing(gate, seed));
  if (gate.kind === 'forged') {
    // A ring of dark metal set inside the stone, ribs clamping the two together.
    const inner = gate.r + 2;
    g.add(steelRing(inner - 4, 6, 10));
    const ribs: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2 + 0.08;
      const rib = new THREE.BoxGeometry(gate.thick * 1.15, 2.2, gate.thick * 1.6).toNonIndexed();
      rib.deleteAttribute('uv');
      rib.rotateZ(a);
      const at = gate.r + gate.thick * 0.45;
      rib.translate(Math.cos(a) * at, Math.sin(a) * at, 0);
      ribs.push(rib);
    }
    const mat = inAir(
      new THREE.MeshStandardMaterial({ color: 0x4a3c32, metalness: 0.7, roughness: 0.45 }),
    );
    g.add(new THREE.Mesh(mergeGeometries(ribs) as THREE.BufferGeometry, mat));
    for (const r of ribs) r.dispose();
  }
  if (gate.kind === 'metal') {
    g.add(steelRing(gate.r, gate.thick, 16));
    // Its foot: a steel pylon down to the sand.
    const R = gate.r + gate.thick;
    const pylon = new THREE.Mesh(
      new THREE.CylinderGeometry(gate.thick * 0.7, gate.thick * 1.6, GATE_FOOT + gate.thick, 8),
      skin(0x4e443c, { key: 'gate-pylon', ribbed: true }),
    );
    pylon.position.y = -R - (GATE_FOOT + gate.thick) / 2 + gate.thick * 0.5;
    g.add(pylon);
  }
  // Every make carries the warm neon on both faces of its opening.
  neonBand(g, gate.r + 0.8, gate.kind === 'metal' ? gate.thick * 0.9 : gate.thick * 0.7);
  g.userData.gate = gate.kind;
  return g;
}
