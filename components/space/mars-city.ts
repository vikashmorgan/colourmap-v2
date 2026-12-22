/**
 * The Rebel city on Mars, drawn from the plan in lib/art/mars-city.ts (docs/specs/drive-space.md,
 * "Mars: the gigafactories and the dome city"): the works with the City app's factory shapes and
 * its gate to fly through, atomic cooling towers breathing steam, pipelines on trestles, the five
 * City tower designs built huge in the dust with bridges between them, and out toward the moon the
 * dome city: domes lit from inside, floating bubbles with the same light, glass tubes winding
 * between them and lit roads on the sand. City blocks fill the streets at the towers' feet. Every
 * wall wears the Mars cladding (mars-skin.ts), every lamp, plume and craft is one of a few shared
 * drawings (mars-life.ts), and what stands still is merged (bake.ts).
 */

import * as THREE from 'three';
import { glowSprite } from '@/components/drive/vehicles';
import {
  MARS_ARCH,
  MARS_BLOCKS,
  MARS_BRIDGES,
  MARS_BUBBLES,
  MARS_COOLERS,
  MARS_DOMES,
  MARS_HALLS,
  MARS_OUTCROP,
  MARS_PIPES,
  MARS_SKYWAYS,
  MARS_STREETS,
  MARS_TOWERS,
  MARS_TUBE_LINKS,
  type MarsHall,
  type MarsTower,
  pipeLegs,
  SKYWAY_HALF,
  skywayEnds,
} from '@/lib/art/mars-city';
import { AMBER } from './amber';
import { bakeStill } from './bake';
import { inAir } from './mars-air';
import { GATE_NEON } from './mars-gates';
import { chance, strata } from './mars-land';
import { type Lamp, lampField, plumes, type Stack, searchlights, traffic } from './mars-life';
import { skin } from './mars-skin';
import { rough } from './mars-towns';

export interface MarsCityView {
  group: THREE.Group;
  update(t: number): void;
}

interface Mats {
  rust: THREE.Material;
  iron: THREE.Material;
  /** Tower walls with rows of lit windows, dark and pale. */
  tower: THREE.Material;
  slab: THREE.Material;
  /** The little towers under glass: nearly every window lit. */
  town: THREE.Material;
  concrete: THREE.Material;
  lit: THREE.Material;
  red: THREE.Material;
}

/** A box from its corners. */
function boxFrom(min: THREE.Vector3Tuple, max: THREE.Vector3Tuple, mat: THREE.Material) {
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(max[0] - min[0], max[1] - min[1], max[2] - min[2]),
    mat,
  );
  m.position.set((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
  return m;
}

/** A beam (box or cylinder) between two points. */
function beam(a: THREE.Vector3, b: THREE.Vector3, w: number, h: number, mat: THREE.Material) {
  const l = a.distanceTo(b);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), mat);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.lookAt(b);
  return m;
}

function pipe(a: THREE.Vector3, b: THREE.Vector3, r: number, mat: THREE.Material) {
  const l = a.distanceTo(b);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 14, 1, true), mat);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  return m;
}

/* ── The works ─────────────────────────────────────────────── */

/** A factory hall in one of the City app's shapes. */
function hall(h: MarsHall, k: Mats, stacks: Stack[]): THREE.Group {
  const g = new THREE.Group();
  g.userData.hall = h.kind;
  const [x0, , z0] = h.min;
  const [x1, y1, z1] = h.max;
  const w = x1 - x0;
  const d = z1 - z0;
  if (h.kind === 'sawtooth') {
    // Walls to 60%, then a row of saw teeth, each with a lit glass face.
    g.add(boxFrom([x0, 0, z0], [x1, y1 * 0.6, z1], k.rust));
    const n = 6;
    const tooth = new THREE.Shape();
    const tw = w / n;
    tooth.moveTo(0, 0);
    tooth.lineTo(tw, 0);
    tooth.lineTo(tw, y1 * 0.4);
    tooth.lineTo(0, 0);
    const geo = new THREE.ExtrudeGeometry(tooth, { depth: d, bevelEnabled: false });
    for (let i = 0; i < n; i++) {
      const t = new THREE.Mesh(geo, k.iron);
      t.position.set(x0 + i * tw, y1 * 0.6, z0);
      g.add(t);
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(d * 0.94, y1 * 0.32), k.lit);
      pane.rotation.y = Math.PI / 2;
      pane.position.set(x0 + (i + 1) * tw + 0.3, y1 * 0.6 + y1 * 0.19, (z0 + z1) / 2);
      g.add(pane);
    }
  } else if (h.kind === 'foundry') {
    // A tall shed with a stepped roof, three chimneys and a lit pour door.
    g.add(boxFrom([x0, 0, z0], [x1, y1 * 0.8, z1], k.rust));
    g.add(
      boxFrom([x0 + w * 0.2, y1 * 0.8, z0 + d * 0.1], [x1 - w * 0.2, y1, z1 - d * 0.1], k.iron),
    );
    for (let i = 0; i < 3; i++) {
      const cx = x0 + w * 0.82;
      const cz = z0 + d * (0.25 + i * 0.25);
      const ch = new THREE.Mesh(new THREE.CylinderGeometry(7, 10, y1 * 1.9, 10), k.concrete);
      ch.position.set(cx, (y1 * 1.9) / 2, cz);
      g.add(ch);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(7.6, 7.6, 3, 10), k.red);
      band.position.set(cx, y1 * 1.8, cz);
      g.add(band);
      stacks.push({ at: new THREE.Vector3(cx, y1 * 1.9, cz), steam: false });
    }
    const door = new THREE.Mesh(new THREE.PlaneGeometry(d * 0.3, y1 * 0.45), k.lit);
    door.rotation.y = -Math.PI / 2;
    door.position.set(x0 - 0.3, y1 * 0.23, (z0 + z1) / 2);
    g.add(door);
  } else if (h.kind === 'assembly') {
    // A long low hall under a ribbed vault, a band of lit windows down its length.
    g.add(boxFrom([x0, 0, z0], [x1, y1 * 0.6, z1], k.rust));
    // Half a drum lying along the hall, open side down.
    const drum = new THREE.CylinderGeometry(d / 2, d / 2, w, 24, 1, false, 0, Math.PI);
    const vault = new THREE.Mesh(drum.rotateZ(Math.PI / 2), k.iron);
    vault.scale.y = (y1 * 0.4) / (d / 2);
    vault.position.set((x0 + x1) / 2, y1 * 0.6, (z0 + z1) / 2);
    g.add(vault);
    for (let x = x0 + 20; x < x1; x += 40) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(d / 2, 1.6, 4, 16, Math.PI), k.concrete);
      rib.rotation.y = Math.PI / 2;
      rib.scale.set(1, (y1 * 0.4) / (d / 2), 1);
      rib.position.set(x, y1 * 0.6, (z0 + z1) / 2);
      g.add(rib);
    }
    for (const z of [z0 - 0.3, z1 + 0.3]) {
      const band = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.94, 6), k.lit);
      band.position.set((x0 + x1) / 2, y1 * 0.4, z);
      if (z < z0) band.rotation.y = Math.PI;
      g.add(band);
    }
  } else {
    // Kilns: a row of fat cones on a plinth, each with a glowing mouth and a smoke stack.
    g.add(boxFrom([x0, 0, z0], [x1, y1 * 0.25, z1], k.concrete));
    for (let i = 0; i < 3; i++) {
      const cz = z0 + d * (0.2 + i * 0.3);
      const cone = new THREE.Mesh(new THREE.CylinderGeometry(9, 34, y1 * 0.75, 12), k.rust);
      cone.position.set((x0 + x1) / 2, y1 * 0.25 + (y1 * 0.75) / 2, cz);
      g.add(cone);
      const mouth = new THREE.Mesh(new THREE.CircleGeometry(8, 12), k.lit);
      mouth.rotation.y = -Math.PI / 2;
      mouth.position.set((x0 + x1) / 2 - 27, y1 * 0.4, cz);
      g.add(mouth);
      stacks.push({ at: new THREE.Vector3((x0 + x1) / 2, y1, cz), steam: false });
    }
  }
  return g;
}

/** An atomic plant's cooling tower: a concrete waist, a dark rim, steam rising. */
function cooler(r: number, h: number, mat: THREE.Material, rim: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  g.userData.cooler = true;
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 16; i++) {
    const u = i / 16;
    // A hyperboloid: wide at the foot, narrow at two thirds, flaring a little to the lip.
    const waist = 0.62 + 0.38 * ((u - 0.68) / 0.68) ** 2;
    pts.push(new THREE.Vector2(r * Math.min(1, waist), u * h));
  }
  const shell = new THREE.Mesh(new THREE.LatheGeometry(pts, 32), mat);
  g.add(shell);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(pts[16].x, 2.2, 6, 32), rim);
  lip.rotation.x = Math.PI / 2;
  lip.position.y = h;
  g.add(lip);
  // Struts round the foot, where the air comes in.
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const s = new THREE.Mesh(new THREE.BoxGeometry(2.4, 14, 2.4), rim);
    s.position.set(Math.cos(a) * r * 0.98, 7, Math.sin(a) * r * 0.98);
    g.add(s);
  }
  return g;
}

/* ── The towers ────────────────────────────────────────────── */

function tower(t: MarsTower, k: Mats, lamps: Lamp[]): THREE.Group {
  const g = new THREE.Group();
  g.userData.tower = t.kind;
  const { hx, hz, h } = t;
  if (t.kind === 'twist') {
    // Square slabs, each turned a little more and a little smaller, a lit band between them.
    const n = 40;
    const slab = new THREE.BoxGeometry(hx * 1.6, (h / n) * 0.8, hz * 1.6);
    const band = new THREE.BoxGeometry(hx * 1.5, (h / n) * 0.2, hz * 1.5);
    const slabs = new THREE.InstancedMesh(slab, k.tower, n);
    const bands = new THREE.InstancedMesh(band, k.lit, n);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    for (let i = 0; i < n; i++) {
      const u = i / n;
      const s = 1 - 0.3 * u;
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), u * Math.PI * 0.5);
      m.compose(new THREE.Vector3(0, (i + 0.4) * (h / n), 0), q, new THREE.Vector3(s, 1, s));
      slabs.setMatrixAt(i, m);
      m.compose(new THREE.Vector3(0, (i + 0.9) * (h / n), 0), q, new THREE.Vector3(s, 1, s));
      bands.setMatrixAt(i, m);
    }
    g.add(slabs, bands);
  } else if (t.kind === 'setback') {
    // Four blocks stepping in, fins up their faces, a lit edge round each roof.
    const steps = [
      [0, 0.45, 1],
      [0.45, 0.7, 0.8],
      [0.7, 0.88, 0.6],
      [0.88, 1, 0.42],
    ];
    for (const [a, b, s] of steps) {
      const block = boxFrom([-hx * s, a * h, -hz * s], [hx * s, b * h, hz * s], k.slab);
      g.add(block);
      const edge = boxFrom(
        [-hx * s - 0.6, b * h - 1.2, -hz * s - 0.6],
        [hx * s + 0.6, b * h, hz * s + 0.6],
        k.lit,
      );
      g.add(edge);
      for (const f of [-1, 1]) {
        for (let i = -2; i <= 2; i++) {
          g.add(
            boxFrom(
              [f * hx * s - 1, a * h, i * hz * s * 0.35 - 1],
              [f * hx * s + 1, b * h, i * hz * s * 0.35 + 1],
              k.rust,
            ),
          );
        }
      }
    }
  } else if (t.kind === 'tubes') {
    // A bundle of round shafts of different heights, a lit ring at each top.
    const shafts: [number, number, number, number][] = [
      [0, 0, 0.42, 1],
      [0.55, 0.2, 0.3, 0.8],
      [-0.5, 0.35, 0.32, 0.88],
      [0.1, -0.6, 0.3, 0.7],
      [-0.4, -0.45, 0.26, 0.62],
    ];
    for (const [x, z, r, hh] of shafts) {
      const s = new THREE.Mesh(new THREE.CylinderGeometry(hx * r, hx * r, h * hh, 18), k.tower);
      s.position.set(x * hx, (h * hh) / 2, z * hz);
      g.add(s);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(hx * r, 1.4, 6, 24), k.lit);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(x * hx, h * hh - 6, z * hz);
      g.add(ring);
    }
  } else if (t.kind === 'diagrid') {
    // A dark glass shaft in a lattice of crossing diagonals.
    const core = boxFrom([-hx * 0.92, 0, -hz * 0.92], [hx * 0.92, h, hz * 0.92], k.tower);
    g.add(core);
    const bay = 60;
    const lines: THREE.Matrix4[] = [];
    const dummy = new THREE.Object3D();
    for (const face of [0, 1, 2, 3]) {
      const a = (face * Math.PI) / 2;
      const n = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
      const side = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a));
      for (let y = 0; y < h; y += bay) {
        for (const dir of [-1, 1]) {
          const p0 = n
            .clone()
            .multiplyScalar(hx)
            .add(side.clone().multiplyScalar(-hx * dir))
            .setY(y);
          const p1 = n
            .clone()
            .multiplyScalar(hx)
            .add(side.clone().multiplyScalar(hx * dir))
            .setY(Math.min(h, y + bay));
          dummy.position.copy(p0).add(p1).multiplyScalar(0.5);
          dummy.lookAt(p1);
          dummy.scale.set(1, 1, p0.distanceTo(p1));
          dummy.updateMatrix();
          lines.push(dummy.matrix.clone());
        }
      }
    }
    const lattice = new THREE.InstancedMesh(new THREE.BoxGeometry(3, 3, 1), k.rust, lines.length);
    lines.forEach((m, i) => lattice.setMatrixAt(i, m));
    g.add(lattice);
    for (let y = bay; y < h; y += bay) {
      g.add(boxFrom([-hx - 0.5, y - 1, -hz - 0.5], [hx + 0.5, y + 1, hz + 0.5], k.lit));
    }
  } else {
    // A thin blade with a raked top and a seam of light up its face.
    const s = new THREE.Shape();
    s.moveTo(-hz, 0);
    s.lineTo(hz, 0);
    s.lineTo(hz, h * 0.86);
    s.lineTo(-hz, h);
    s.lineTo(-hz, 0);
    const blade = new THREE.Mesh(
      new THREE.ExtrudeGeometry(s, { depth: hx * 2, bevelEnabled: false }),
      k.slab,
    );
    blade.rotation.y = Math.PI / 2;
    blade.position.x = -hx;
    g.add(blade);
    for (const x of [-hx - 0.4, hx + 0.4]) {
      g.add(boxFrom([x - 0.3, 0, -2], [x + 0.3, h * 0.9, 2], k.lit));
    }
  }
  // A mast on the roof with a red warning lamp, and two more down the corners.
  g.add(boxFrom([-1.4, h * 0.9, -1.4], [1.4, h + 46, 1.4], k.iron));
  lamps.push({ at: [t.x, h + 48, t.z], colour: '#ff3a22', size: 30, blink: 2.6 });
  for (const s of [-1, 1])
    lamps.push({
      at: [t.x + s * hx, h * 0.62, t.z + s * hz],
      colour: '#ff3a22',
      size: 14,
      blink: 3.4,
    });
  g.position.set(t.x, 0, t.z);
  return g;
}

/* ── The city grown ────────────────────────────────────────── */

/**
 * Asked 2026-12-22: "develop the city … that mix of like rocks and structures and glass … and the
 * use of neons". Glass skyways high between towers with neon rails, neon lines down the middle of
 * the streets, and a red rock outcrop the city has built into: glass fronts in its face, lit
 * ledges, a saucer on top.
 */
function grown(group: THREE.Group, k: Mats, glass: THREE.Material, lamps: Lamp[]) {
  for (const w of MARS_SKYWAYS) {
    const [p, q] = skywayEnds(w).map((e) => new THREE.Vector3(...e));
    const tube = beam(p, q, SKYWAY_HALF * 2, SKYWAY_HALF * 1.4, glass);
    tube.userData.skyway = true;
    group.add(tube);
    const side = new THREE.Vector3(q.z - p.z, 0, p.x - q.x).normalize();
    for (const s of [-1, 1])
      for (const dy of [-1, 1]) {
        const off = side
          .clone()
          .multiplyScalar(s * SKYWAY_HALF)
          .setY(dy * SKYWAY_HALF * 0.7);
        group.add(beam(p.clone().add(off), q.clone().add(off), 0.9, 0.9, k.lit));
      }
  }
  // Neon dashes down the middle of each street, where no tower stands.
  const st = MARS_STREETS;
  const dashes: THREE.Matrix4[] = [];
  const o = new THREE.Object3D();
  const open = (x: number, z: number) =>
    !MARS_TOWERS.some((t) => Math.abs(t.x - x) < t.hx + 6 && Math.abs(t.z - z) < t.hz + 6);
  for (let x = st.x0 + st.step / 2; x < st.x1; x += st.step)
    for (let z = st.z0; z < st.z1; z += 24)
      if (open(x, z)) {
        o.position.set(x, 0.8, z);
        o.rotation.set(0, 0, 0);
        o.updateMatrix();
        dashes.push(o.matrix.clone());
      }
  for (let z = st.z0 + st.step / 2; z < st.z1; z += st.step)
    for (let x = st.x0; x < st.x1; x += 24)
      if (open(x, z)) {
        o.position.set(x, 0.8, z);
        o.rotation.set(0, Math.PI / 2, 0);
        o.updateMatrix();
        dashes.push(o.matrix.clone());
      }
  const lines = new THREE.InstancedMesh(new THREE.BoxGeometry(1.6, 0.8, 10), k.lit, dashes.length);
  dashes.forEach((m, i) => lines.setMatrixAt(i, m));
  lines.userData.streetNeon = dashes.length;
  group.add(lines);
  // The outcrop: rough red rock, glass fronts in three rows on its south face, a saucer on top.
  const c = MARS_OUTCROP;
  // A main crag and two lower shoulders, all inside the plan's box, so what you see is what you hit.
  for (const [dx, w, h, d, seed] of [
    [0, 1.5, 1, 1.6, 411],
    [-0.62, 0.7, 0.62, 1.7, 412],
    [0.6, 0.75, 0.48, 1.5, 413],
  ] as const) {
    const geo = new THREE.BoxGeometry(c.hx * w, c.h * h, c.hz * d, 5, 6, 4);
    geo.translate(0, (c.h * h) / 2, 0);
    const rock = new THREE.Mesh(rough(geo, 46, seed), strata());
    rock.position.set(c.x + dx * c.hx, 0, c.z);
    rock.userData.outcrop = true;
    group.add(rock);
  }
  for (const [y, w] of [
    [40, 150],
    [90, 110],
    [140, 70],
  ] as const) {
    // On the south face, toward where the fight starts.
    const fz = c.z - c.hz - 4;
    group.add(boxFrom([c.x - w / 2, y - 14, fz], [c.x + w / 2, y + 14, fz + 10], glass));
    group.add(boxFrom([c.x - w / 2, y + 14, fz - 1], [c.x + w / 2, y + 15, fz], k.lit));
    group.add(
      boxFrom([c.x - w / 2 - 10, y - 18, fz - 12], [c.x + w / 2 + 10, y - 15, fz + 2], k.iron),
    );
  }
  const sy = c.h + 46;
  group.add(boxFrom([c.x - 4, c.h - 10, c.z - 4], [c.x + 4, sy, c.z + 4], k.iron));
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(c.saucer, c.saucer * 0.7, 12, 32), k.iron);
  disc.position.set(c.x, sy, c.z);
  group.add(disc);
  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(c.saucer * 0.8, c.saucer * 0.8, 7, 32, 1, true),
    glass,
  );
  band.position.set(c.x, sy + 9, c.z);
  group.add(band);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(c.saucer, 1.3, 6, 48), k.lit);
  rim.rotation.x = Math.PI / 2;
  rim.position.set(c.x, sy + 6, c.z);
  group.add(rim);
  lamps.push({ at: [c.x, sy + 18, c.z], colour: '#ff3a22', size: 14, blink: 2.2 });
}

/* ── The dome city ─────────────────────────────────────────── */

/**
 * A small city under glass: a spire in the middle and rings of towers stepping down to the rim,
 * with a ring avenue left open between them. `r` is the glass's radius, `at` how high its floor is.
 */
function town(r: number, floor: number, seed: number, k: Mats): THREE.Group {
  const g = new THREE.Group();
  g.userData.town = true;
  const next = chance(seed);
  const wide = Math.sqrt(r * r - floor * floor);
  const box = (x: number, z: number, w: number, d: number, h: number, turn: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), k.town);
    m.position.set(x, floor + h / 2, z);
    m.rotation.y = turn;
    g.add(m);
  };
  // The spire: three steps and a needle.
  for (const [w, h] of [
    [0.13, 0.42],
    [0.09, 0.62],
    [0.05, 0.76],
  ])
    box(0, 0, wide * w, wide * w, wide * h, w * 9);
  for (const [ring, n, tall] of [
    [0.24, 9, 0.42],
    [0.4, 15, 0.31],
    [0.62, 22, 0.2],
    [0.78, 28, 0.11],
  ]) {
    for (let i = 0; i < n; i++) {
      if (next() < 0.12) continue;
      const a = (i / n) * Math.PI * 2 + ring * 5;
      const rr = wide * (ring + (next() - 0.5) * 0.05);
      const w = wide * (0.05 + 0.035 * next());
      box(
        Math.cos(a) * rr,
        Math.sin(a) * rr,
        w,
        w * (0.7 + 0.6 * next()),
        wide * tall * (0.55 + 0.7 * next()),
        -a,
      );
    }
  }
  return g;
}

/**
 * A glass ball (or dome): clear where you look straight in, gathering amber toward its rim, with a
 * fine geodesic frame. The warm light comes from the city inside it.
 */
function litGlass(r: number, dome: boolean): THREE.Group {
  const g = new THREE.Group();
  const uMid = { value: new THREE.Vector3() };
  const glass = inAir(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(AMBER.body),
      emissive: new THREE.Color(AMBER.body),
      emissiveIntensity: 0.5,
      transparent: true,
      opacity: 0.9,
      roughness: 0.3,
      metalness: 0.1,
      depthWrite: false,
    }),
    {
      key: 'glass',
      uniforms: { uMid },
      pars: `uniform vec3 uMid;
        // The frame: great triangles over the ball, each line a bar about a metre wide.
        float frame(vec3 n){
          vec2 q = vec2(atan(n.x, n.z) * 3.8197, asin(clamp(n.y, -1.0, 1.0)) * 5.7296);
          vec3 l = vec3(q.y, q.x + q.y * 0.5, q.x - q.y * 0.5);
          vec3 e = abs(fract(l + 0.5) - 0.5);
          vec3 w = max(fwidth(l), 0.012);
          vec3 b = 1.0 - smoothstep(w * 0.6, w * 1.6, e);
          return max(b.x, max(b.y, b.z)) * smoothstep(0.985, 0.95, abs(n.y));
        }`,
      emissive: `
        vec3 gn = normalize(cross(dFdx(vAirP), dFdy(vAirP)));
        float rim = pow(1.0 - abs(dot(gn, normalize(cameraPosition - vAirP))), 2.4);
        float bars = frame(normalize(vAirP - uMid));
        totalEmissiveRadiance *= 0.35 + 1.5 * rim;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.09, 0.05), bars);
        totalEmissiveRadiance = mix(totalEmissiveRadiance, vec3(0.30, 0.13, 0.04), bars * 0.8);
        diffuseColor.a = clamp(0.07 + 0.62 * rim + 0.6 * bars, 0.0, 0.92);`,
    },
  );
  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(r, 64, 32, 0, Math.PI * 2, 0, dome ? Math.PI / 2 : Math.PI),
    glass,
  );
  shell.userData.litGlass = true;
  // The frame is measured from the ball's own middle, wherever it hangs.
  shell.onBeforeRender = () => {
    shell.getWorldPosition(uMid.value);
  };
  g.add(shell);
  // The glow of the city filling the glass, soft and low.
  const glow = glowSprite(AMBER.body, r * 2.2, dome ? 0.34 : 0.5);
  (glow.material as THREE.SpriteMaterial).fog = false;
  glow.position.y = dome ? r * 0.22 : 0;
  g.add(glow);
  return g;
}

/** A glass tube along a curve, with lit rings along it. */
function glassTube(
  curve: THREE.Curve<THREE.Vector3>,
  r: number,
  ring: THREE.Material,
  glass: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  g.userData.tube = true;
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, r, 10, false), glass);
  g.add(tube);
  const n = 14;
  for (let i = 1; i < n; i++) {
    const u = i / n;
    const p = curve.getPointAt(u);
    const tan = curve.getTangentAt(u);
    const rr = new THREE.Mesh(new THREE.TorusGeometry(r * 1.1, r * 0.12, 4, 16), ring);
    rr.position.copy(p);
    rr.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tan);
    g.add(rr);
  }
  return g;
}

/** Everything of the city, set on the Mars floor at `ground`. */
export function marsCity(ground: number): MarsCityView {
  const group = new THREE.Group();
  group.userData.marsCity = true;
  group.position.y = ground;
  const k: Mats = {
    rust: skin(0x5c3322, { key: 'works', windows: 0.05, ribbed: true }),
    iron: skin(0x382c26, { key: 'iron' }),
    tower: skin(0x3a2e29, { key: 'tower', windows: 0.36 }),
    slab: skin(0x6b5142, { key: 'slab', windows: 0.28 }),
    town: skin(0x5a4436, { key: 'town', windows: 0.55, size: 0.5 }),
    concrete: skin(0x7c6250, { key: 'concrete' }),
    // The lit bands, edges and panes: the warm orange neon (asked 2026-12-22: "not too yellowy …
    // more reddish yellow, orangey"); the lamps keep the lighter amber as the odd touch.
    lit: inAir(
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(GATE_NEON).multiplyScalar(1.3),
        toneMapped: false,
        side: THREE.DoubleSide,
      }),
    ),
    red: inAir(new THREE.MeshBasicMaterial({ color: 0xc8281c })),
  };
  const tubeGlass = inAir(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(AMBER.edge),
      emissive: new THREE.Color(AMBER.deep),
      emissiveIntensity: 0.5,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    }),
  );
  const lamps: Lamp[] = [];
  const stacks: Stack[] = [];

  // The works and their gate.
  for (const h of MARS_HALLS) group.add(hall(h, k, stacks));
  const a = MARS_ARCH;
  const deck = boxFrom(
    [a.x - a.depth / 2, a.high, a.z - a.half - 4],
    [a.x + a.depth / 2, a.high + a.deck, a.z + a.half + 4],
    k.iron,
  );
  deck.userData.arch = true;
  group.add(deck);
  // Lamps under the deck, marching through the gap, and lit edges on its mouth.
  for (let x = a.x - a.depth / 2 + 10; x < a.x + a.depth / 2; x += 20) {
    for (const s of [-1, 0, 1])
      lamps.push({ at: [x, a.high - 3, a.z + s * a.half * 0.8], colour: AMBER.edge, size: 15 });
  }
  for (const x of [a.x - a.depth / 2 - 0.5, a.x + a.depth / 2 + 0.5]) {
    group.add(
      boxFrom([x - 0.5, a.high - 1.5, a.z - a.half], [x + 0.5, a.high + 1.5, a.z + a.half], k.lit),
    );
    for (const z of [a.z - a.half, a.z + a.half]) {
      group.add(boxFrom([x - 0.5, 0, z - 1], [x + 0.5, a.high, z + 1], k.lit));
    }
  }

  // The atomic plants.
  for (const c of MARS_COOLERS) {
    const g = cooler(c.r, c.h, k.concrete, k.iron);
    g.position.set(c.x, 0, c.z);
    group.add(g);
    stacks.push({ at: new THREE.Vector3(c.x, c.h, c.z), steam: true });
    for (let i = 0; i < 4; i++) {
      const at = (i / 4) * Math.PI * 2;
      lamps.push({
        at: [c.x + Math.cos(at) * c.r * 0.68, c.h + 3, c.z + Math.sin(at) * c.r * 0.68],
        colour: '#ff3a22',
        size: 13,
        blink: 2.2,
      });
    }
  }

  // The pipelines on their trestles, flanged every 30 m.
  for (const p of MARS_PIPES) {
    const from = new THREE.Vector3(...p.from);
    const to = new THREE.Vector3(...p.to);
    const run = pipe(from, to, p.r, k.rust);
    run.userData.pipe = true;
    group.add(run);
    const l = from.distanceTo(to);
    for (let d = 15; d < l; d += 30) {
      const at = from.clone().lerp(to, d / l);
      const f = pipe(
        at.clone().addScaledVector(to.clone().sub(from).normalize(), -1),
        at.clone().addScaledVector(to.clone().sub(from).normalize(), 1),
        p.r * 1.25,
        k.iron,
      );
      group.add(f);
    }
    for (const [x, z] of pipeLegs(p)) {
      const u =
        Math.hypot(x - p.from[0], z - p.from[2]) /
        Math.hypot(p.to[0] - p.from[0], p.to[2] - p.from[2]);
      const y = p.from[1] + (p.to[1] - p.from[1]) * u - p.r;
      for (const s of [-1, 1]) {
        group.add(
          beam(new THREE.Vector3(x + s * p.r, 0, z), new THREE.Vector3(x, y, z), 2.2, 2.2, k.iron),
        );
      }
    }
  }

  // The towers in the dust, and the bridges between them.
  for (const t of MARS_TOWERS) group.add(tower(t, k, lamps));
  for (const b of MARS_BRIDGES) {
    const from = new THREE.Vector3(b.from[0], b.y, b.from[1]);
    const to = new THREE.Vector3(b.to[0], b.y, b.to[1]);
    const d = beam(from, to, b.half * 2, b.thick, k.iron);
    d.userData.bridge = true;
    group.add(d);
    // Side rails and a lamp line down it.
    const side = new THREE.Vector3(to.z - from.z, 0, from.x - to.x).normalize();
    for (const s of [-1, 1]) {
      const off = side.clone().multiplyScalar(s * b.half);
      group.add(
        beam(
          from
            .clone()
            .add(off)
            .setY(b.y + b.thick / 2 + 2),
          to
            .clone()
            .add(off)
            .setY(b.y + b.thick / 2 + 2),
          1,
          4,
          k.rust,
        ),
      );
      group.add(
        beam(
          from
            .clone()
            .add(off)
            .setY(b.y - b.thick / 2 - 0.3),
          to
            .clone()
            .add(off)
            .setY(b.y - b.thick / 2 - 0.3),
          0.8,
          0.8,
          k.lit,
        ),
      );
    }
    const l = from.distanceTo(to);
    for (let s = 20; s < l; s += 40) {
      const p = from.clone().lerp(to, s / l);
      lamps.push({ at: [p.x, b.y + b.thick / 2 + 5, p.z], colour: AMBER.edge, size: 13 });
    }
    if (b.every > 0) {
      for (let s = b.every; s < l - 1; s += b.every) {
        const at = from.clone().lerp(to, s / l);
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(7, 9, b.y, 10), k.concrete);
        pillar.position.set(at.x, b.y / 2, at.z);
        group.add(pillar);
      }
    }
  }

  // The city grown: glass skyways between towers, neon in the streets, the red rock outcrop.
  grown(group, k, tubeGlass, lamps);

  // The blocks in the streets: a body, often a smaller storey on it, and plant on the roof.
  const plan = chance(11);
  const bodies = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    k.tower,
    MARS_BLOCKS.length * 3,
  );
  bodies.userData.blocks = MARS_BLOCKS.length;
  const o = new THREE.Object3D();
  const put = (i: number, x: number, y0: number, y1: number, z: number, w: number, d: number) => {
    o.position.set(x, (y0 + y1) / 2, z);
    o.scale.set(w, y1 - y0, d);
    o.updateMatrix();
    bodies.setMatrixAt(i, o.matrix);
  };
  MARS_BLOCKS.forEach((b, i) => {
    // All of it inside the plan's box, so what you see is what you hit.
    const step = b.h * (0.55 + 0.3 * plan());
    put(i * 3, b.x, 0, step, b.z, b.hx * 2, b.hz * 2);
    const w = b.hx * (1.1 + 0.6 * plan());
    const d = b.hz * (1.1 + 0.6 * plan());
    put(i * 3 + 1, b.x, step, b.h * 0.94, b.z, w, d);
    put(i * 3 + 2, b.x + w * 0.2, b.h * 0.94, b.h, b.z, w * 0.3, d * 0.3);
    if (i % 4 === 0)
      lamps.push({ at: [b.x, b.h + 3, b.z], colour: '#ff3a22', size: 10, blink: 2.8 });
    // Street lamps at two corners.
    for (const s of [-1, 1])
      lamps.push({
        at: [b.x + s * (b.hx + 7), 9, b.z + s * (b.hz + 7)],
        colour: AMBER.edge,
        size: 12,
      });
  });
  group.add(bodies);

  // A flare burning off gas over the kilns.
  const kiln = MARS_HALLS[3];
  const flare: [number, number] = [kiln.min[0] - 34, kiln.min[2] + 20];
  group.add(boxFrom([flare[0] - 2, 0, flare[1] - 2], [flare[0] + 2, 128, flare[1] + 2], k.iron));
  lamps.push({ at: [flare[0], 136, flare[1]], colour: '#ff7a28', size: 58, blink: -1 });
  lamps.push({ at: [flare[0], 131, flare[1]], colour: '#ffd080', size: 22, blink: -1 });

  // The dome city: lit domes, floating bubbles, tubes between them, lit roads on the sand.
  const ringMat = inAir(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(AMBER.edge).multiplyScalar(1.1),
      toneMapped: false,
    }),
  );
  const garden = inAir(new THREE.MeshLambertMaterial({ color: 0x4c4a2a }), { key: 'garden' });
  for (const [i, d] of MARS_DOMES.entries()) {
    const g = litGlass(d.r, true);
    g.userData.dome = true;
    g.position.set(d.x, 0, d.z);
    g.add(town(d.r * 0.97, d.r * 0.03, 31 + i * 17, k));
    // Parkland round the towers, and a stone collar where the glass meets the sand.
    const park = new THREE.Mesh(new THREE.CylinderGeometry(d.r * 0.96, d.r * 0.96, 2, 48), garden);
    park.position.y = d.r * 0.03 - 0.6;
    g.add(park);
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(d.r * 1.015, d.r * 1.06, d.r * 0.05, 64, 1, true),
      k.concrete,
    );
    collar.position.y = d.r * 0.025;
    g.add(collar);
    const base = new THREE.Mesh(new THREE.TorusGeometry(d.r * 1.015, 1.3, 6, 72), ringMat);
    base.rotation.x = Math.PI / 2;
    base.position.y = d.r * 0.05;
    g.add(base);
    lamps.push({ at: [d.x, d.r + 4, d.z], colour: '#ff3a22', size: 16, blink: 3 });
    for (let j = 0; j < 12; j++) {
      const at = (j / 12) * Math.PI * 2;
      lamps.push({
        at: [d.x + Math.cos(at) * d.r * 1.1, 8, d.z + Math.sin(at) * d.r * 1.1],
        colour: AMBER.edge,
        size: 14,
      });
    }
    group.add(g);
  }
  const bubbles: THREE.Group[] = [];
  for (const [i, b] of MARS_BUBBLES.entries()) {
    const g = litGlass(b.r, false);
    g.userData.bubble = true;
    // A floating town on a deck a little under the bubble's middle.
    const inside = new THREE.Group();
    inside.add(town(b.r * 0.94, -b.r * 0.25, 71 + i * 13, k));
    const deck = new THREE.Mesh(
      new THREE.CylinderGeometry(b.r * 0.9, b.r * 0.35, b.r * 0.4, 32),
      k.iron,
    );
    deck.position.y = -b.r * 0.45;
    inside.add(deck);
    g.add(bakeStill(inside));
    g.position.set(...b.pos);
    g.userData.home = b.pos[1];
    g.userData.moving = true;
    group.add(g);
    bubbles.push(g);
  }
  for (const [i, j] of MARS_TUBE_LINKS) {
    const A = MARS_DOMES[i];
    const B = MARS_DOMES[j];
    const dir = new THREE.Vector2(B.x - A.x, B.z - A.z).normalize();
    const p0 = new THREE.Vector3(A.x + dir.x * A.r * 0.92, A.r * 0.3, A.z + dir.y * A.r * 0.92);
    const p3 = new THREE.Vector3(B.x - dir.x * B.r * 0.92, B.r * 0.3, B.z - dir.y * B.r * 0.92);
    const mid = p0.clone().lerp(p3, 0.5);
    mid.y = Math.max(A.r, B.r) * 0.55 + 20;
    mid.x += -dir.y * 40;
    mid.z += dir.x * 40;
    group.add(glassTube(new THREE.CatmullRomCurve3([p0, mid, p3]), 7, ringMat, tubeGlass));
    // The road on the sand beneath it.
    const road = beam(
      new THREE.Vector3(p0.x, 0.6, p0.z),
      new THREE.Vector3(p3.x, 0.6, p3.z),
      10,
      0.4,
      k.iron,
    );
    group.add(road);
    for (const s of [-1, 1]) {
      const off = new THREE.Vector3(-dir.y * 5 * s, 0, dir.x * 5 * s);
      group.add(
        beam(
          new THREE.Vector3(p0.x, 0.9, p0.z).add(off),
          new THREE.Vector3(p3.x, 0.9, p3.z).add(off),
          0.6,
          0.3,
          k.lit,
        ),
      );
    }
  }
  // A tube winding up round each bubble's dome to the bubble.
  for (const b of MARS_BUBBLES) {
    const d = MARS_DOMES.reduce((best, x) =>
      Math.hypot(x.x - b.pos[0], x.z - b.pos[2]) < Math.hypot(best.x - b.pos[0], best.z - b.pos[2])
        ? x
        : best,
    );
    const pts: THREE.Vector3[] = [];
    const top = b.pos[1] - b.r;
    const turns = 1.25;
    for (let i = 0; i <= 24; i++) {
      const u = i / 24;
      const ang = u * turns * Math.PI * 2;
      const rad = d.r * (1.08 - 0.75 * u) + b.r * 0.4 * u;
      const y = d.r * 0.2 + (top - d.r * 0.2) * u;
      pts.push(new THREE.Vector3(d.x + Math.cos(ang) * rad, y, d.z + Math.sin(ang) * rad));
    }
    pts.push(new THREE.Vector3(b.pos[0], top + 2, b.pos[2]));
    group.add(glassTube(new THREE.CatmullRomCurve3(pts), 5, ringMat, tubeGlass));
  }
  // A lit road from the dome city to the works.
  group.add(
    beam(new THREE.Vector3(430, 0.6, 1020), new THREE.Vector3(880, 0.6, 240), 12, 0.4, k.iron),
  );
  // The road's own lamps.
  for (let i = 1; i < 16; i++) {
    const u = i / 16;
    lamps.push({ at: [430 + 450 * u, 8, 1020 - 780 * u], colour: AMBER.edge, size: 12 });
  }

  // Everything that stands still, in a few pieces; then what burns, breathes and flies.
  bakeStill(group);
  const beams = searchlights();
  group.add(lampField(lamps), plumes(stacks), traffic(), beams);

  return {
    group,
    update(t) {
      (beams.userData.tick as (t: number) => void)(t);
      for (const [i, b] of bubbles.entries())
        b.position.y = b.userData.home + Math.sin(t * 0.4 + i) * 3;
    },
  };
}
