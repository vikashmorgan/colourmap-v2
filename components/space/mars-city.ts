/**
 * The Rebel city on Mars, drawn from the plan in lib/art/mars-city.ts (docs/specs/drive-space.md,
 * "Mars: the gigafactories and the dome city"): the works with the City app's factory shapes and
 * its gate to fly through, atomic cooling towers breathing steam, pipelines on trestles, the five
 * City tower designs built huge in the dust with bridges between them, and out toward the moon the
 * dome city: domes lit from inside, floating bubbles with the same light, glass tubes winding
 * between them and lit roads on the sand.
 */

import * as THREE from 'three';
import { glowSprite } from '@/components/drive/vehicles';
import {
  MARS_ARCH,
  MARS_BRIDGES,
  MARS_BUBBLES,
  MARS_COOLERS,
  MARS_DOMES,
  MARS_HALLS,
  MARS_PIPES,
  MARS_TOWERS,
  MARS_TUBE_LINKS,
  type MarsHall,
  type MarsTower,
  pipeLegs,
} from '@/lib/art/mars-city';
import { AMBER } from './amber';

export interface MarsCityView {
  group: THREE.Group;
  update(t: number): void;
}

interface Mats {
  rust: THREE.Material;
  iron: THREE.Material;
  concrete: THREE.Material;
  glass: THREE.Material;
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
function hall(h: MarsHall, k: Mats, stacks: THREE.Vector3[]): THREE.Group {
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
      stacks.push(new THREE.Vector3(cx, y1 * 1.9, cz));
    }
    const door = new THREE.Mesh(new THREE.PlaneGeometry(d * 0.3, y1 * 0.45), k.lit);
    door.rotation.y = -Math.PI / 2;
    door.position.set(x0 - 0.3, y1 * 0.23, (z0 + z1) / 2);
    g.add(door);
  } else if (h.kind === 'assembly') {
    // A long low hall under a ribbed vault, a band of lit windows down its length.
    g.add(boxFrom([x0, 0, z0], [x1, y1 * 0.6, z1], k.rust));
    const vault = new THREE.Mesh(
      new THREE.CylinderGeometry(d / 2, d / 2, w, 20, 1, false, 0, Math.PI),
      k.iron,
    );
    vault.rotation.set(0, 0, Math.PI / 2);
    vault.rotation.order = 'ZYX';
    vault.rotation.x = -Math.PI / 2;
    vault.scale.set(1, 1, (y1 * 0.4) / (d / 2));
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
      stacks.push(new THREE.Vector3((x0 + x1) / 2, y1, cz));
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

function tower(t: MarsTower, k: Mats, lamps: THREE.Sprite[]): THREE.Group {
  const g = new THREE.Group();
  g.userData.tower = t.kind;
  const { hx, hz, h } = t;
  if (t.kind === 'twist') {
    // Square slabs, each turned a little more and a little smaller, a lit band between them.
    const n = 40;
    const slab = new THREE.BoxGeometry(hx * 1.6, (h / n) * 0.8, hz * 1.6);
    const band = new THREE.BoxGeometry(hx * 1.5, (h / n) * 0.2, hz * 1.5);
    const slabs = new THREE.InstancedMesh(slab, k.iron, n);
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
      const block = boxFrom([-hx * s, a * h, -hz * s], [hx * s, b * h, hz * s], k.concrete);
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
      const s = new THREE.Mesh(new THREE.CylinderGeometry(hx * r, hx * r, h * hh, 18), k.iron);
      s.position.set(x * hx, (h * hh) / 2, z * hz);
      g.add(s);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(hx * r, 1.4, 6, 24), k.lit);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(x * hx, h * hh - 6, z * hz);
      g.add(ring);
    }
  } else if (t.kind === 'diagrid') {
    // A dark glass shaft in a lattice of crossing diagonals.
    const core = boxFrom([-hx * 0.92, 0, -hz * 0.92], [hx * 0.92, h, hz * 0.92], k.glass);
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
      k.concrete,
    );
    blade.rotation.y = Math.PI / 2;
    blade.position.x = -hx;
    g.add(blade);
    for (const x of [-hx - 0.4, hx + 0.4]) {
      g.add(boxFrom([x - 0.3, 0, -2], [x + 0.3, h * 0.9, 2], k.lit));
    }
  }
  // A red warning lamp on the top.
  const lamp = glowSprite('#ff3a22', 26, 0.9);
  lamp.position.y = h + 6;
  lamp.userData.phase = t.x;
  g.add(lamp);
  lamps.push(lamp);
  g.position.set(t.x, 0, t.z);
  return g;
}

/* ── The dome city ─────────────────────────────────────────── */

/** A glass ball (or dome) with a warm amber light inside it. */
function litGlass(r: number, dome: boolean, lights: THREE.Sprite[]): THREE.Group {
  const g = new THREE.Group();
  const glass = new THREE.MeshStandardMaterial({
    color: new THREE.Color(AMBER.edge),
    emissive: new THREE.Color(AMBER.body),
    emissiveIntensity: 0.55,
    transparent: true,
    opacity: 0.32,
    roughness: 0.25,
    metalness: 0.1,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(r, 40, 20, 0, Math.PI * 2, 0, dome ? Math.PI / 2 : Math.PI),
    glass,
  );
  shell.userData.litGlass = true;
  g.add(shell);
  // The light inside: a hot core and a wide glow filling the glass.
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(r * 0.16, 16, 10),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(AMBER.edge).multiplyScalar(1.6),
      toneMapped: false,
    }),
  );
  core.position.y = dome ? r * 0.35 : 0;
  g.add(core);
  const glow = glowSprite(AMBER.body, r * 2.4, 0.75);
  glow.position.y = core.position.y;
  glow.userData.glow = r * 2.4;
  g.add(glow);
  lights.push(glow);
  // Thin ribs over the glass.
  for (let i = 0; i < 6; i++) {
    const rib = new THREE.Mesh(
      new THREE.TorusGeometry(r * 1.004, r * 0.0035, 4, 48, dome ? Math.PI : Math.PI * 2),
      new THREE.MeshStandardMaterial({ color: 0x8a6440, metalness: 0.7, roughness: 0.4 }),
    );
    rib.rotation.y = (i / 6) * Math.PI;
    g.add(rib);
  }
  return g;
}

/** A glass tube along a curve, with lit rings along it. */
function glassTube(
  curve: THREE.Curve<THREE.Vector3>,
  r: number,
  ring: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  g.userData.tube = true;
  const tube = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 64, r, 10, false),
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(AMBER.edge),
      emissive: new THREE.Color(AMBER.deep),
      emissiveIntensity: 0.5,
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
    }),
  );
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
    rust: new THREE.MeshLambertMaterial({ color: 0x4a2a1c, flatShading: true }),
    iron: new THREE.MeshLambertMaterial({ color: 0x2c2624, flatShading: true }),
    concrete: new THREE.MeshLambertMaterial({ color: 0x6e5444, flatShading: true }),
    glass: new THREE.MeshStandardMaterial({ color: 0x18120e, metalness: 0.8, roughness: 0.25 }),
    lit: new THREE.MeshBasicMaterial({
      color: new THREE.Color(AMBER.edge).multiplyScalar(1.3),
      toneMapped: false,
      side: THREE.DoubleSide,
    }),
    red: new THREE.MeshBasicMaterial({ color: 0xc8281c }),
  };
  const lamps: THREE.Sprite[] = [];
  const lights: THREE.Sprite[] = [];
  const stacks: THREE.Vector3[] = [];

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
    const l = glowSprite(AMBER.edge, 18, 0.85);
    l.position.set(x, a.high - 3, a.z);
    group.add(l);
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
    stacks.push(new THREE.Vector3(c.x, c.h, c.z));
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
      const lamp = glowSprite(AMBER.edge, 14, 0.8);
      lamp.position.copy(from.clone().lerp(to, s / l)).setY(b.y + b.thick / 2 + 4);
      group.add(lamp);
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

  // Steam and smoke over the stacks and the cooling towers.
  const steam: THREE.Sprite[] = [];
  for (const [i, s] of stacks.entries()) {
    const cool = MARS_COOLERS.some((c) => c.x === s.x && c.z === s.z);
    for (let j = 0; j < (cool ? 6 : 3); j++) {
      const p = glowSprite(cool ? '#d8c4b0' : '#5a4a40', cool ? 120 : 40, 0.35);
      (p.material as THREE.SpriteMaterial).blending = THREE.NormalBlending;
      p.userData.steam = { base: s.clone(), phase: j / (cool ? 6 : 3) + i * 0.13, big: cool };
      group.add(p);
      steam.push(p);
    }
  }

  // The dome city: lit domes, floating bubbles, tubes between them, lit roads on the sand.
  const ringMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(AMBER.edge).multiplyScalar(1.4),
    toneMapped: false,
  });
  for (const d of MARS_DOMES) {
    const g = litGlass(d.r, true, lights);
    g.userData.dome = true;
    g.position.set(d.x, 0, d.z);
    // A city inside, in silhouette against the light.
    for (let i = 0; i < 9; i++) {
      const ang = i * 2.4;
      const rr = d.r * (0.2 + (0.5 * ((i * 37) % 10)) / 10);
      const hh = d.r * (0.15 + (0.35 * ((i * 53) % 10)) / 10);
      const b = new THREE.Mesh(new THREE.BoxGeometry(d.r * 0.12, hh, d.r * 0.12), k.iron);
      b.position.set(Math.cos(ang) * rr, hh / 2, Math.sin(ang) * rr);
      g.add(b);
    }
    const base = new THREE.Mesh(new THREE.TorusGeometry(d.r, 3, 6, 64), ringMat);
    base.rotation.x = Math.PI / 2;
    base.position.y = 1;
    g.add(base);
    group.add(g);
  }
  const bubbles: THREE.Group[] = [];
  for (const b of MARS_BUBBLES) {
    const g = litGlass(b.r, false, lights);
    g.userData.bubble = true;
    g.position.set(...b.pos);
    g.userData.home = b.pos[1];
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
    group.add(glassTube(new THREE.CatmullRomCurve3([p0, mid, p3]), 7, ringMat));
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
    group.add(glassTube(new THREE.CatmullRomCurve3(pts), 5, ringMat));
  }
  // A lit road from the dome city to the works.
  group.add(
    beam(new THREE.Vector3(430, 0.6, 1020), new THREE.Vector3(880, 0.6, 240), 12, 0.4, k.iron),
  );
  // Dust hanging low among the towers.
  for (const [x, z] of [
    [1650, 0],
    [1850, -300],
    [1500, 500],
    [1200, -100],
  ]) {
    const dust = glowSprite('#b0683e', 900, 0.28);
    (dust.material as THREE.SpriteMaterial).blending = THREE.NormalBlending;
    dust.position.set(x, 60, z);
    group.add(dust);
  }

  return {
    group,
    update(t) {
      for (const l of lamps) l.visible = Math.sin(t * 2 + l.userData.phase) > -0.2;
      for (const l of lights) {
        const k2 = l.userData.glow * (0.94 + 0.06 * Math.sin(t * 0.8 + l.id));
        l.scale.set(k2, k2, 1);
      }
      for (const [i, b] of bubbles.entries())
        b.position.y = b.userData.home + Math.sin(t * 0.4 + i) * 3;
      for (const s of steam) {
        const { base, phase, big } = s.userData.steam as {
          base: THREE.Vector3;
          phase: number;
          big: boolean;
        };
        const u = (t * (big ? 0.06 : 0.12) + phase) % 1;
        s.position.set(
          base.x + u * (big ? 60 : 25),
          base.y + u * (big ? 260 : 90),
          base.z + u * (big ? 20 : 8),
        );
        const size = (big ? 110 : 30) * (0.6 + u * 1.6);
        s.scale.set(size, size, 1);
        (s.material as THREE.SpriteMaterial).opacity = (big ? 0.42 : 0.5) * Math.sin(Math.PI * u);
      }
    },
  };
}
