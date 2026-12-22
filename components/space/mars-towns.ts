/**
 * The cliff city, the crater city and the mesa towns, drawn from the plan in
 * lib/art/mars-towns.ts (docs/specs/drive-space.md, "Mars: the cliff city, the crater city and
 * the mesa towns"). Rock, worn metal, glass and warm neon (asked 2026-12-22: "that mix of like
 * rocks and structures and glass … the use of neons as well … and natural rocky elements"): the
 * rock is the land's own banded strata, the walls wear the Mars cladding with lit windows, the
 * glass is tinted amber, and the neon is the gates' warm orange, never yellow. What stands still
 * is merged (bake.ts); the lamps on the tips blink.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  bridgeEnds,
  CLIFF_HOMES,
  CLIFF_SAUCERS,
  CRATER_RIM,
  CRATER_SPIRE,
  CRATER_TERRACES,
  CRATER_TOWERS,
  MARS_CLIFF,
  MARS_CRATER,
  MARS_MESAS,
  MESA_BRIDGES,
  MESA_FLARE,
  MESA_TOWERS,
  saucerOut,
} from '@/lib/art/mars-towns';
import { AMBER } from './amber';
import { bakeStill } from './bake';
import { inAir } from './mars-air';
import { GATE_NEON } from './mars-gates';
import { chance, strata } from './mars-land';
import { type Lamp, lampField } from './mars-life';
import { skin } from './mars-skin';

export interface MarsTownsView {
  group: THREE.Group;
}

interface Kit {
  rock: THREE.Material;
  tower: THREE.Material;
  town: THREE.Material;
  iron: THREE.Material;
  glass: THREE.Material;
  neon: THREE.Material;
}

/** Rough rock: a box or a drum with its points pushed about, shared corners moving together. */
export function rough(geo: THREE.BufferGeometry, amp: number, seed: number): THREE.BufferGeometry {
  const flat = geo.toNonIndexed();
  geo.dispose();
  flat.deleteAttribute('uv');
  const p = flat.attributes.position;
  const r = chance(seed);
  const shove = new Map<string, [number, number, number]>();
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(1)},${p.getY(i).toFixed(1)},${p.getZ(i).toFixed(1)}`;
    let s = shove.get(key);
    if (!s) {
      // The foot stays on the floor; the rest wanders.
      const keep = p.getY(i) <= 0.01 ? 0 : 1;
      s = [(r() - 0.5) * amp, (r() - 0.5) * amp * 0.5 * keep, (r() - 0.5) * amp];
      shove.set(key, s);
    }
    p.setXYZ(i, p.getX(i) + s[0], p.getY(i) + s[1], p.getZ(i) + s[2]);
  }
  flat.computeVertexNormals();
  return flat;
}

function at(geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  return m;
}

/** A thin bar between two points. */
function bar(a: THREE.Vector3, b: THREE.Vector3, t: number, mat: THREE.Material) {
  const d = b.clone().sub(a);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(t, t, d.length(), 6), mat);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return m;
}

/** A tower with lit windows, thin neon up two corners and round its roof, a lamp on top. */
function tower(
  g: THREE.Group,
  k: Kit,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  lamps: Lamp[],
) {
  g.add(at(new THREE.BoxGeometry(w, h, w), mat, x, y + h / 2, z));
  for (const s of [-1, 1])
    g.add(at(new THREE.BoxGeometry(1.4, h, 1.4), k.neon, x + (s * w) / 2, y + h / 2, z + w / 2));
  g.add(at(new THREE.BoxGeometry(w + 1.6, 1.4, w + 1.6), k.neon, x, y + h, z));
  lamps.push({ at: [x, y + h + 4, z], colour: '#ff4a2a', size: 9, blink: 2 + (x % 3) * 0.4 });
}

/** A saucer home: a disc with a lit rim, a band of glass and a lid. */
function saucer(g: THREE.Group, k: Kit, x: number, y: number, z: number, r: number) {
  g.add(at(new THREE.CylinderGeometry(r, r * 0.7, r * 0.22, 32), k.iron, x, y, z));
  g.add(
    at(
      new THREE.CylinderGeometry(r * 0.82, r * 0.82, r * 0.12, 32, 1, true),
      k.glass,
      x,
      y + r * 0.17,
      z,
    ),
  );
  g.add(at(new THREE.CylinderGeometry(r * 0.7, r * 0.8, r * 0.1, 32), k.iron, x, y + r * 0.28, z));
  const rim = at(new THREE.TorusGeometry(r, r * 0.025, 6, 48), k.neon, x, y + r * 0.11, z);
  rim.rotation.x = Math.PI / 2;
  g.add(rim);
}

/* ── The cliff city ─────────────────────────────────────────── */

function cliffCity(g: THREE.Group, k: Kit, lamps: Lamp[]) {
  const c = MARS_CLIFF;
  const long = c.z1 - c.z0;
  // The wall in stacked slabs, each rough, so its top is ragged and its face never flat.
  const n = 6;
  for (let i = 0; i < n; i++) {
    const zl = long / n;
    const h = c.high * (0.94 + 0.12 * Math.sin(i * 2.3));
    const geo = new THREE.BoxGeometry(c.deep + 40, h, zl + 30, 4, 6, 6);
    geo.translate(0, h / 2, 0);
    g.add(at(rough(geo, 34, 90 + i), k.rock, c.x - c.deep / 2 - 10, 0, c.z0 + zl * (i + 0.5)));
  }
  // Homes cut into the face: a glass front set in, a ledge below with a lit rail.
  for (const h of CLIFF_HOMES) {
    const fx = c.x + 6;
    g.add(at(new THREE.BoxGeometry(14, h.h, h.w), k.glass, fx - 4, h.y, h.z));
    g.add(at(new THREE.BoxGeometry(1, 1, h.w), k.neon, fx + 3, h.y + h.h / 2, h.z));
    g.add(at(new THREE.BoxGeometry(34, 3, h.w + 10), k.iron, fx + 12, h.y - h.h / 2 - 2, h.z));
    g.add(at(new THREE.BoxGeometry(1, 1, h.w + 10), k.neon, fx + 28, h.y - h.h / 2 + 6, h.z));
  }
  // Saucers out on arms, each with a lamp below.
  for (const s of CLIFF_SAUCERS) {
    const sx = c.x + saucerOut(s);
    g.add(
      bar(
        new THREE.Vector3(c.x - 4, s.y - s.r * 0.8, s.z),
        new THREE.Vector3(sx, s.y, s.z),
        5,
        k.iron,
      ),
    );
    saucer(g, k, sx, s.y, s.z, s.r);
    lamps.push({ at: [sx, s.y - s.r * 0.15, s.z], colour: AMBER.edge, size: 14 });
  }
}

/* ── The crater city ────────────────────────────────────────── */

function craterCity(g: THREE.Group, k: Kit, lamps: Lamp[]) {
  const c = MARS_CRATER;
  // The rim: rough blocks of rock round the ring, leaning out.
  CRATER_RIM.forEach((b, i) => {
    const R = c.rim + c.thick / 2;
    const geo = new THREE.BoxGeometry(c.thick, b.h, (Math.PI * 2 * R) / 30 + 40, 3, 5, 3);
    geo.translate(0, b.h / 2, 0);
    const m = at(
      rough(geo, 30, 200 + i),
      k.rock,
      c.x + Math.cos(b.a) * R,
      0,
      c.z + Math.sin(b.a) * R,
    );
    m.rotation.y = -b.a;
    g.add(m);
  });
  // The tunnel in: a metal ring in the gap, lit rings inside it.
  const gx = Math.cos(c.gate);
  const gz = Math.sin(c.gate);
  for (let j = 0; j < 5; j++) {
    const d = c.rim + c.thick * (j / 4);
    const ring = at(
      new THREE.TorusGeometry(j === 0 || j === 4 ? 56 : 50, j === 0 || j === 4 ? 8 : 1.4, 8, 40),
      j === 0 || j === 4 ? k.iron : k.neon,
      c.x + gx * d,
      70,
      c.z + gz * d,
    );
    ring.rotation.y = Math.PI / 2 - c.gate;
    g.add(ring);
  }
  // The terraces: a lip of metal with a neon line on each, stepping down.
  for (const t of CRATER_TERRACES) {
    g.add(at(new THREE.CylinderGeometry(t.r, t.r, 8, 72, 1, true), k.iron, c.x, t.y + 4, c.z));
    const lip = at(new THREE.TorusGeometry(t.r - 1, 0.8, 4, 96), k.neon, c.x, t.y + 9, c.z);
    lip.rotation.x = Math.PI / 2;
    g.add(lip);
  }
  for (const t of CRATER_TOWERS) tower(g, k, k.tower, t.x, t.y, t.z, t.w, t.h, lamps);
  // The spire at the centre, banded in neon, and the glass dome round its foot.
  const s = CRATER_SPIRE;
  g.add(at(new THREE.CylinderGeometry(s.r * 0.35, s.r, s.high, 8), k.iron, c.x, s.high / 2, c.z));
  for (let y = 80; y < s.high - 40; y += 60) {
    const band = at(
      new THREE.TorusGeometry(s.r * (1 - (0.65 * y) / s.high) + 1, 1.3, 6, 32),
      k.neon,
      c.x,
      y,
      c.z,
    );
    band.rotation.x = Math.PI / 2;
    g.add(band);
  }
  lamps.push({ at: [c.x, s.high + 6, c.z], colour: '#ff4a2a', size: 18, blink: 1.6 });
  g.add(
    at(
      new THREE.SphereGeometry(s.dome, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      k.glass,
      c.x,
      -30,
      c.z,
    ),
  );
}

/* ── The mesa towns ─────────────────────────────────────────── */

function mesaTowns(g: THREE.Group, k: Kit, lamps: Lamp[]) {
  MARS_MESAS.forEach((m, i) => {
    const geo = new THREE.CylinderGeometry(m.r, m.r * MESA_FLARE, m.h, 28, 6);
    geo.translate(0, m.h / 2, 0);
    g.add(at(rough(geo, m.r * 0.14, 300 + i), k.rock, m.x, 0, m.z));
    // A paved top, a glass dome and homes cut into the side below the rim.
    g.add(at(new THREE.CylinderGeometry(m.r * 0.86, m.r * 0.86, 6, 40), k.iron, m.x, m.h + 3, m.z));
    g.add(
      at(
        new THREE.SphereGeometry(m.r * 0.28, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2),
        k.glass,
        m.x + m.r * 0.42,
        m.h + 6,
        m.z + m.r * 0.3,
      ),
    );
    for (let j = 0; j < 8; j++) {
      const a = (j / 8) * Math.PI * 2 + i;
      const y = m.h * (0.55 + 0.1 * (j % 3));
      const rr = m.r * (1 + (MESA_FLARE - 1) * (1 - y / m.h)) + 2;
      const home = new THREE.Group();
      home.position.set(m.x + Math.cos(a) * rr, y, m.z + Math.sin(a) * rr);
      home.rotation.y = -a + Math.PI / 2;
      home.add(at(new THREE.BoxGeometry(32, 14, 4), k.glass, 0, 0, 0));
      home.add(at(new THREE.BoxGeometry(34, 1, 1), k.neon, 0, 7.5, 2.5));
      g.add(home);
    }
  });
  for (const t of MESA_TOWERS) {
    const top = MARS_MESAS[t.mesa].h + 6;
    tower(g, k, k.town, t.x, top, t.z, t.w, t.h, lamps);
  }
  // Bridges between them: a deck sagging a little, a lit rail on each side.
  for (const [i, j] of MESA_BRIDGES) {
    const [a, b] = bridgeEnds(i, j).map((p) => new THREE.Vector3(...p));
    const pts: THREE.Vector3[] = [];
    for (let s = 0; s <= 10; s++) {
      const u = s / 10;
      pts.push(
        a
          .clone()
          .lerp(b, u)
          .add(new THREE.Vector3(0, -Math.sin(u * Math.PI) * 26, 0)),
      );
    }
    const side = new THREE.Vector3()
      .subVectors(b, a)
      .cross(new THREE.Vector3(0, 1, 0))
      .normalize();
    for (let s = 0; s < 10; s++) {
      g.add(bar(pts[s], pts[s + 1], 5, k.iron));
      for (const sd of [-1, 1]) {
        const off = side
          .clone()
          .multiplyScalar(sd * 6)
          .add(new THREE.Vector3(0, 7, 0));
        g.add(bar(pts[s].clone().add(off), pts[s + 1].clone().add(off), 0.6, k.neon));
      }
    }
  }
}

/** All three, set on the Mars floor at `ground`. */
export function marsTowns(ground: number): MarsTownsView {
  const raw = new THREE.Group();
  const k: Kit = {
    rock: strata(),
    tower: skin(0x3a2e29, { key: 'tower', windows: 0.36 }),
    town: skin(0x5a4436, { key: 'town', windows: 0.55, size: 0.5 }),
    iron: skin(0x4a3c32, { key: 'iron' }),
    glass: inAir(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(AMBER.edge),
        emissive: new THREE.Color(AMBER.deep),
        emissiveIntensity: 0.45,
        metalness: 0.6,
        roughness: 0.1,
        transparent: true,
        opacity: 0.38,
        depthWrite: false,
      }),
    ),
    neon: new THREE.MeshBasicMaterial({
      color: new THREE.Color(GATE_NEON).multiplyScalar(1.6),
      toneMapped: false,
    }),
  };
  const lamps: Lamp[] = [];
  cliffCity(raw, k, lamps);
  craterCity(raw, k, lamps);
  mesaTowns(raw, k, lamps);
  // The glass is see-through, so bake leaves it be: it is all one material, so merge it here.
  raw.updateMatrixWorld(true);
  const panes: THREE.Mesh[] = [];
  raw.traverse((o) => {
    if (o instanceof THREE.Mesh && o.material === k.glass) panes.push(o);
  });
  const glassGeo = mergeGeometries(
    panes.map((m) => {
      const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(
        m.matrixWorld,
      );
      g.deleteAttribute('uv');
      m.geometry.dispose();
      m.removeFromParent();
      return g;
    }),
  ) as THREE.BufferGeometry;
  const glass = new THREE.Mesh(glassGeo, k.glass);
  glass.userData.glass = panes.length;
  raw.add(glass);
  const group = bakeStill(raw);
  group.add(lampField(lamps));
  group.position.y = ground;
  group.userData.marsTowns = true;
  return { group };
}
