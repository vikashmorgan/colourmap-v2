/**
 * The Deep Mine on Mars (lib/art/deep-mine.ts): a pit wound down by one haul road, sand turning to
 * ore all round it, a pool of liquid at its foot, and a few very big machines that never stop. The
 * harvest terraces are their own place (harvest-terraces.ts); glass tubes join the two.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  apronAt,
  chanceAt,
  FACE,
  MINE,
  mineAt,
  mineRows,
  POOL,
  roadAt,
  SANDFALL,
  sandAt,
} from '@/lib/art/deep-mine';
import {
  along,
  byRim,
  CHIMNEYS,
  CRACK,
  carAt,
  DRILL,
  deepMineFloor,
  GEARS,
  GOLDEN,
  HEAD_HIGH,
  HEADS,
  headAt,
  inward,
  LINES,
  lagAt,
  lineAt,
  PUMPS,
  RIM_DOMES,
  RIM_RAMS,
  RIM_TANKS,
  RING_FIRES,
  RISER,
  ROAD_DOMES,
  SHORE,
  SHORE_RAMS,
  SPAN,
  spanEnds,
  spanHigh,
  WHEEL,
  wheelAt,
} from '@/lib/art/deep-mine-town';
import { breath } from '@/lib/art/mars-breath';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { copperSkin, Forge, halos, nearAndFar, rockShape } from './copper';
import {
  breathLamps,
  clearGlass,
  glassSkin,
  glowSkin,
  inPit,
  mineGround,
  poolSkin,
  shaftSkin,
} from './deep-mine-skin';
import { antennaMast, bandDome, domeCluster, porthole, portholeDome, rockPod } from './flat-domes';
import { AIR, inAir } from './mars-air';
import { fires, type MarsFire } from './mars-fire';
import { later } from './slices';
import { plumes } from './smoke';
import {
  BOWL,
  burner,
  COIL,
  COLLAR,
  chimney,
  collar,
  collarSpring,
  drive,
  gear,
  gearRow,
  gearTurns,
  ramAt,
  ramFrame,
  ramHead,
  ramSpring,
} from './spring-works';

export type V3 = [number, number, number];
export const TAU = Math.PI * 2;
const HALF = Math.PI / 2;
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const SUN = V(...MARS_LIGHT);

/** A sheet of ground from rows of points, `cols` to a row, with what the skin needs to know. */
export class Sheet {
  private at: number[] = [];
  private a: number[] = [];
  private b: number[] = [];
  rows = 0;
  constructor(readonly cols: number) {}
  row(point: (i: number) => { p: V3; a: [number, number, number, number]; b: V3 }) {
    for (let i = 0; i < this.cols; i++) {
      const v = point(i);
      this.at.push(...v.p);
      this.a.push(...v.a);
      this.b.push(...v.b);
    }
    this.rows++;
  }
  /** `out`: its rows run outward from the middle, not in toward it. */
  mesh(mat: THREE.Material, out = false): THREE.Mesh {
    const idx: number[] = [];
    const n = this.cols;
    for (let j = 0; j + 1 < this.rows; j++)
      for (let i = 0; i + 1 < n; i++) {
        const k = j * n + i;
        if (out) idx.push(k, k + 1, k + n, k + 1, k + n + 1, k + n);
        else idx.push(k, k + n, k + 1, k + 1, k + n, k + n + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.at, 3));
    g.setAttribute('aA', new THREE.Float32BufferAttribute(this.a, 4));
    g.setAttribute('aB', new THREE.Float32BufferAttribute(this.b, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    // The two ends of every row are the same line of ground.
    const nor = g.attributes.normal;
    for (let j = 0; j < this.rows; j++) {
      const [s, e] = [j * n, j * n + n - 1];
      const m = V(nor.getX(s) + nor.getX(e), nor.getY(s) + nor.getY(e), nor.getZ(s) + nor.getZ(e));
      m.normalize();
      nor.setXYZ(s, m.x, m.y, m.z);
      nor.setXYZ(e, m.x, m.y, m.z);
    }
    return new THREE.Mesh(g, mat);
  }
}

/** Glass tubes and tanks, gathered into two meshes, their copper rings left to the Forge. */
export class Glass {
  private tubes: THREE.BufferGeometry[] = [];
  private tanks: THREE.BufferGeometry[] = [];
  private glows: THREE.BufferGeometry[] = [];
  /** A tube through some points, a copper ring every `every` metres; `from`: metres already run. */
  tube(f: Forge, pts: V3[], r: number, every = r * 9, from = 0): number {
    const line = new THREE.CatmullRomCurve3(
      pts.map((p) => V(...p)),
      false,
      'centripetal',
    );
    const l = line.getLength();
    const g = new THREE.TubeGeometry(line, Math.max(12, Math.round(l / 7)), r, 14, false);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, from + uv.getX(i) * l);
    g.setAttribute('aRun', new THREE.BufferAttribute(new Float32Array(uv.count * 2), 2));
    this.tubes.push(g);
    // The light round its hottest stretches.
    const wide = new THREE.TubeGeometry(line, Math.max(12, Math.round(l / 14)), r * 2.6, 10, false);
    const at = wide.attributes.uv;
    for (let i = 0; i < at.count; i++) at.setX(i, from + at.getX(i) * l);
    this.glows.push(wide);
    const n = Math.max(1, Math.round(l / every));
    for (let i = 0; i <= n; i++) {
      const p = line.getPointAt(i / n);
      const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), line.getTangentAt(i / n));
      f.at(p.x, p.y, p.z, q, () =>
        f.shaft([r * 1.32, r * 1.32, r * 0.7], [0, -r * 0.35, 0], i % 3 ? 'burnt' : 'sand', {
          seg: 16,
        }),
      );
    }
    return from + l;
  }
  /** A standing glass tank between copper ends, ribbed, its level rising and falling. */
  tank(f: Forge, [x, y, z]: V3, r: number, h: number, seed: number) {
    const foot = h * 0.1;
    const g = new THREE.CylinderGeometry(r, r, h, 32, 1, true);
    const uv = g.attributes.uv;
    const run = new Float32Array(uv.count * 2);
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getY(i) * h, uv.getX(i));
      run.set([seed, h], i * 2);
    }
    g.setAttribute('aRun', new THREE.BufferAttribute(run, 2));
    g.translate(x, y + foot + h / 2, z);
    this.tanks.push(g);
    f.at(x, y, z, seed, () => {
      f.shaft([r * 1.25, r * 1.12, foot], [0, 0, 0], 'burnt', { seg: 32, plate: r * 0.3 });
      f.hoop(r * 1.04, r * 0.06, foot, 'sand', 0, TAU, 32);
      f.turned(Forge.curve(r * 1.1, 0.5, 0, HALF, 8), [0, foot + h, 0], 'copper', {
        seg: 32,
        plate: r * 0.3,
      });
      f.hoop(r * 1.1, r * 0.07, foot + h, 'sand', 0, TAU, 32);
      f.round(6, () => f.box([r * 0.09, h, r * 0.09], [r * 1.05, foot, 0], 'burnt'));
      f.hoop(r * 1.05, r * 0.05, foot + h / 2, 'burnt', 0, TAU, 32);
      f.shaft([r * 0.24, r * 0.2, r * 0.4], [0, foot + h + r * 0.5, 0], 'iron', { seg: 12 });
    });
  }
  into(group: THREE.Group) {
    if (this.glows.length) {
      const m = new THREE.Mesh(mergeGeometries(this.glows) as THREE.BufferGeometry, glowSkin());
      m.renderOrder = 5;
      group.add(m);
    }
    for (const [lot, tank] of [
      [this.tubes, false],
      [this.tanks, true],
    ] as const) {
      const mat = glassSkin(tank);
      for (const g of lot) {
        const m = new THREE.Mesh(g, mat);
        m.renderOrder = 4;
        group.add(m);
      }
    }
  }
}

/* ── The ground ────────────────────────────────────────────── */

/** `thin`: 1 is the ground as you fly in it; 3 is a third as fine each way, for far off. */
function pitGround(thin: number): THREE.Mesh {
  const COLS = 540 / thin + 1;
  const s = new Sheet(COLS);
  const ang = (i: number) => (i / (COLS - 1)) * TAU;
  const rim = Array.from({ length: COLS }, (_, i) => mineAt(ang(i) % TAU, 0).p);
  const out = Math.round(48 / thin);
  for (let j = 0; j <= out; j++) {
    const t = j / out;
    s.row((i) => {
      const a = ang(i) % TAU;
      const R = Math.hypot(rim[i][0], rim[i][2]);
      const near = MINE.out + (MINE.r - MINE.out) * t;
      const r = MINE.out + (R - MINE.out) * t;
      const g = apronAt(a, near);
      return {
        p: [Math.cos(a) * r, g.y * (1 - t ** 14), Math.sin(a) * r],
        a: [g.ore, 0, 0, 1],
        // How near the rim it lies, and that it is open ground.
        b: [t, 0, 1],
      };
    });
  }
  const rows = mineRows().filter((_, i, all) => i % thin === 0 || i === all.length - 1);
  for (const q of rows) {
    s.row((i) => {
      // The last column carries on the winding where the first began.
      const last = i === COLS - 1;
      const a = last ? TAU - 1e-9 : ang(i);
      const { p, u } = mineAt(a, q);
      const f = q - Math.floor(q);
      // Dark where a wall meets the road below it, open on the road's outer edge.
      const foot =
        u <= 0 || u >= 1 ? 1 : f < ROAD_END ? 0.62 + 0.38 * (f / ROAD_END) : 0.8 + 0.2 * (1 - f);
      const sand = sandAt(a, u);
      return {
        p,
        a: [0.5 + u * 0.5, sand, 0, foot * (1 - sand) + sand],
        b: [0, Math.min(p[1], -0.01), 0],
      };
    });
  }
  // The floor, dipping under the pool.
  for (const r of [MINE.floor * 0.96, MINE.floor * 0.86, POOL.r * 0.98, POOL.r * 0.7])
    s.row((i) => {
      const a = ang(i);
      const k = 1 + 0.05 * Math.sin(a * 5 + 1) + 0.04 * Math.sin(a * 9);
      const y =
        r > POOL.r ? 3 + 9 * chanceAt(Math.floor(a * 14), 2) * (r < MINE.floor * 0.9 ? 1 : 0) : -9;
      return {
        p: [Math.cos(a) * r * k, -MINE.deep + y, Math.sin(a) * r * k],
        a: [1, 0, 0, 0.9],
        b: [0, -MINE.deep, 0],
      };
    });
  return s.mesh(mineGround());
}
const ROAD_END = 0.34;

/** Slabs of ore standing out of the sand, few and small far out, big and close at the rim. */
function slabs(): THREE.Group {
  const g = new THREE.Group();
  const mat = mineGround();
  const shapes = [11, 47, 83].map((seed) => {
    const cut = (x: number, y: number, z: number, h: number) => ({ n: V(x, y, z).normalize(), h });
    const { geo } = rockShape(
      {
        r: 10,
        seed,
        shape: [1.5, 0.75, 1],
        cuts: [cut(0.2, 1, 0.1, 4.6), cut(-0.9, 0.3, 0.3, 8), cut(0.4, 0.2, 0.9, 6.5)],
      },
      2,
    );
    const n = geo.attributes.position.count;
    geo.setAttribute('aA', new THREE.BufferAttribute(new Float32Array(n * 4), 4));
    geo.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    for (let i = 0; i < n; i++) {
      geo.attributes.aA.setXYZW(
        i,
        1,
        0,
        0,
        0.75 + 0.25 * Math.max(0, geo.attributes.normal.getY(i)),
      );
      // The deep ore's own dark, striped metal.
      geo.attributes.aB.setXYZ(i, 0, -190 + geo.attributes.position.getY(i) * 3, 0);
    }
    return geo;
  });
  const lots: THREE.Matrix4[][] = shapes.map(() => []);
  const o = new THREE.Object3D();
  for (let i = 0; i < 420; i++) {
    const a = chanceAt(i, 1) * TAU;
    const t = chanceAt(i, 2) ** 0.7;
    const r = MINE.out - 40 + (MINE.r * 1.07 - MINE.out + 40) * t;
    const { y, ore } = apronAt(a, r);
    if (ore < 0.28 + 0.4 * chanceAt(i, 3) || sandAt(a, 0) > 0.05) continue;
    const s = (0.35 + 1.5 * chanceAt(i, 4) ** 3) * (0.4 + 1.1 * ore);
    o.position.set(Math.cos(a) * r, y - s * 2.5, Math.sin(a) * r);
    // All tipped the same way, like one broken bed of stone.
    o.rotation.set(0.32 + 0.2 * chanceAt(i, 5), 0.9 + 0.7 * chanceAt(i, 6), 0.24);
    o.scale.setScalar(s);
    o.updateMatrix();
    lots[i % 3].push(o.matrix.clone());
  }
  shapes.forEach((geo, k) => {
    const m = new THREE.InstancedMesh(geo, mat, lots[k].length);
    lots[k].forEach((x, i) => {
      m.setMatrixAt(i, x);
    });
    m.frustumCulled = false;
    g.add(m);
  });
  return g;
}

/* ── Machines ──────────────────────────────────────────────── */

export type Mover = (t: number) => void;
/** One moving piece, no longer drawn from `gone` metres off (0: always): built round its own middle, set down at a place, turned by `move`. */
export function moving(
  group: THREE.Group,
  build: (f: Forge) => void,
  at: V3,
  turnY: number,
  metal: THREE.Material,
  dress: (m: THREE.Material) => void,
  gone = 2400,
): THREE.Group {
  const [g, plain] = [false, true].map((coarse) => {
    const f = new Forge(coarse);
    build(f);
    const made = f.finish(SUN, [], f.spills, metal);
    made.traverse((o) => {
      if (o instanceof THREE.Mesh) dress(o.material as THREE.Material);
    });
    return made;
  });
  const frame = new THREE.Group();
  frame.position.set(...at);
  frame.rotation.y = turnY;
  // The same piece, plainer from a way off; the small machines are not drawn at all from afar.
  const piece = new THREE.Group();
  const lod = farOff([
    [g, 0],
    [plain, 900],
  ]);
  if (gone) lod.addLevel(new THREE.Object3D(), gone, 0.05);
  piece.add(lod);
  frame.add(piece);
  group.add(frame);
  return piece;
}

/** A wheel standing up in the x/y plane: rim, spokes, hub, and `n` buckets round it. */
export function wheel(f: Forge, r: number, n: number, deep: number, spokes = 10) {
  const up = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), HALF);
  f.at(0, 0, 0, up, () => {
    for (const s of [-1, 1]) {
      f.hoop(r, r * 0.035, s * deep * 0.5, 'copper', 0, TAU, 72);
      f.hoop(r * 0.86, r * 0.018, s * deep * 0.5, 'sand', 0, TAU, 64);
      f.hoop(r * 0.42, r * 0.02, s * deep * 0.5, 'burnt', 0, TAU, 40);
      f.hoop(r * 0.93, r * 0.007, s * deep * 0.54, 'neon', 0, TAU, 72);
    }
    f.shaft([r * 0.16, r * 0.16, deep * 1.7], [0, -deep * 0.85, 0], 'burnt', {
      seg: 28,
      plate: r * 0.05,
    });
    for (const s of [-1, 1])
      f.at(
        0,
        s * deep * 0.85,
        0,
        new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), s < 0 ? Math.PI : 0),
        () => {
          f.shaft([r * 0.12, r * 0.08, deep * 0.16], [0, 0, 0], 'sand', { seg: 24 });
          f.hoop(r * 0.13, r * 0.012, deep * 0.03, 'neon', 0, TAU, 24);
        },
      );
  });
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * TAU;
    const b = a + TAU / spokes / 2;
    for (const s of [-1, 1]) {
      const z = s * deep * 0.46;
      f.bar(
        V(Math.cos(a) * r * 0.12, Math.sin(a) * r * 0.12, z),
        V(Math.cos(a) * r, Math.sin(a) * r, z),
        r * 0.028,
        'burnt',
      );
      f.bar(
        V(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42, z),
        V(Math.cos(b) * r * 0.86, Math.sin(b) * r * 0.86, z),
        r * 0.014,
        'iron',
      );
      f.bar(
        V(Math.cos(b + TAU / spokes) * r * 0.86, Math.sin(b + TAU / spokes) * r * 0.86, z),
        V(Math.cos(a + TAU / spokes) * r * 0.42, Math.sin(a + TAU / spokes) * r * 0.42, z),
        r * 0.014,
        'iron',
      );
    }
  }
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    f.at(
      Math.cos(a) * r * 1.03,
      Math.sin(a) * r * 1.03,
      0,
      new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), a - HALF),
      () => {
        // A scoop, open toward the way it turns, with three teeth.
        const w = (TAU * r) / n;
        f.box([w * 0.62, r * 0.105, deep * 1.05], [0, 0, 0], 'copper', {
          taper: 1.12,
          plate: r * 0.05,
        });
        f.box([w * 0.1, r * 0.13, deep * 1.12], [w * 0.34, r * 0.01, 0], 'sand');
        for (const s of [-1, 0, 1])
          f.box([w * 0.2, r * 0.03, deep * 0.12], [w * 0.46, r * 0.115, s * deep * 0.4], 'iron');
      },
    );
  }
}

/** Frame that holds the great wheel: two leaning trusses and a cab with a lit band. */
function wheelHouse(f: Forge, c: V3, yaw: number) {
  f.at(c[0], c[1], c[2], yaw, () => {
    const d = WHEEL.deep * 1.15;
    for (const s of [-1, 1]) {
      // Local -x runs back into the wall and up to the rim.
      f.truss(V(0, 0, s * d), V(-190, 142, s * d * 1.4), 15, 2.6, 'burnt');
      f.truss(V(0, 0, s * d), V(-96, -86, s * d * 1.7), 13, 2.4, 'burnt');
      f.bar(V(-96, -86, s * d * 1.7), V(-190, 142, s * d * 1.4), 4, 'iron');
    }
    f.at(-200, 118, 0, 0, () => {
      f.box([74, 20, 128], [0, 0, 0], 'iron', { plate: 10 });
      f.box([62, 34, 112], [0, 20, 0], 'copper', { taper: 0.9, plate: 10 });
      f.box([60, 5, 106], [0, 54, 0], 'sand');
      for (let i = 0; i < 6; i++) f.at(30.5, 37, (i - 2.5) * 17, 0, () => porthole(f, 5.6));
      f.box([1, 1, 108], [32.6, 25, 0], 'neon');
      f.lamp(60, 34, 0, 120, 2, 40);
      f.at(-12, 58, 30, 0, () => antennaMast(f, 52, 12));
      f.at(-6, 58, -28, 0, () => bandDome(f, 22));
    });
  });
}

/** A beam pump: legs, a rocking beam with a heavy head, a crank wheel. Returns its moving parts. */
function pumpStand(f: Forge) {
  f.box([84, 5, 30], [4, 0, 0], 'iron', { plate: 7 });
  for (const s of [-1, 1]) {
    f.bar(V(-14, 4, s * 12), V(0, 52, s * 6), 3.4, 'burnt');
    f.bar(V(16, 4, s * 12), V(0, 52, s * 6), 3.4, 'burnt');
    f.bar(V(-9, 22, s * 10), V(11, 22, s * 10), 2, 'iron');
  }
  // The well under its head: a glass sight and a copper collar.
  f.shaft([9, 7, 12], [40, 0, 0], 'copper', { seg: 18 });
  f.shaft([5.6, 5.6, 4], [40, 12, 0], 'sand', { seg: 18 });
  f.shaft([12, 11, 16], [-34, 0, 0], 'copper', { seg: 22, plate: 5 });
  f.at(-22.6, 8, 0, 0, () => porthole(f, 3.4));
  f.lamp(0, 14, 20, 60, 1.2, 14);
}
function pumpBeam(f: Forge) {
  f.box([78, 7, 6], [0, -3, 0], 'copper', { plate: 6 });
  f.box([70, 2, 9], [0, 4, 0], 'sand');
  f.shaft([5, 5, 5], [0, -2.5, 0], 'iron', { seg: 14 });
  // The horse's head, and the weight that balances it.
  const g = new THREE.CylinderGeometry(24, 24, 7, 20, 1, false, -0.62, 1.24);
  g.rotateX(HALF);
  g.translate(20, 0, 0);
  f.add(g, 'burnt');
  f.box([16, 19, 14], [-37, -13, 0], 'burnt', { plate: 5 });
}

/** A headframe over a shaft: four legs leaning together, room for two wheels at the top. */
function headframe(f: Forge, h: number) {
  for (const s of [-1, 1]) {
    f.truss(V(-26, 0, s * 20), V(0, h, s * 11), 7, 1.5, 'burnt');
    f.truss(V(46, 0, s * 24), V(2, h, s * 11), 7, 1.5, 'burnt');
  }
  f.box([28, 3, 30], [0, h - 34, 0], 'sand');
  f.box([24, 4, 28], [0, h + 1, 0], 'iron');
  f.at(-62, 0, 0, 0, () => {
    f.box([46, 26, 44], [0, 0, 0], 'burnt', { plate: 8 });
    f.turned(Forge.curve(27, 0.5, 0, HALF, 8), [0, 26, 0], 'copper', { seg: 30, plate: 6 });
    for (const s of [-1, 1]) f.at(0, 13, s * 22.4, -s * HALF, () => porthole(f, 6));
  });
  f.lamp(0, h - 20, 0, 60, 1.1, 22);
}

/** The bridge over the pit with the drill's house in its middle, and the glass that hangs from it. */
function drillBridge(f: Forge, glass: Glass) {
  const e = spanEnds().map((p) => V(...p));
  const mid = V(0, DRILL.y, 0);
  for (const p of e) {
    const side = V(-p.z, 0, p.x).normalize();
    for (const s of [-1, 1]) {
      // Each arm rises in three steps, so the bridge is one long low arch.
      const at = (u: number) =>
        p
          .clone()
          .lerp(V(0, 0, 0), u)
          .setY(spanHigh(u))
          .addScaledVector(side, s * 17);
      for (let i = 0; i < 4; i++)
        f.truss(at((i / 4) * 0.93), at(((i + 1) / 4) * 0.93), 15, 1.9, 'burnt');
    }
    // Its deck, hung with small lamps, and the great block it stands on.
    const deck = (u: number) =>
      p
        .clone()
        .lerp(V(0, 0, 0), u)
        .setY(spanHigh(u) + 11);
    for (let i = 0; i < 10; i++) {
      const [a, b] = [deck((i / 10) * 0.93), deck(((i + 1) / 10) * 0.93)];
      const d = b.clone().sub(a);
      const q = new THREE.Quaternion()
        .setFromAxisAngle(V(0, 1, 0), Math.atan2(-d.z, d.x))
        .multiply(
          new THREE.Quaternion().setFromAxisAngle(
            V(0, 0, 1),
            Math.atan2(d.y, Math.hypot(d.x, d.z)),
          ),
        );
      f.at((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, q, () => {
        f.box([a.distanceTo(b) + 1, 2.4, 30], [0, 0, 0], 'copper', { plate: 8 });
        f.lamp(0, 7, 15, 34, 0.8, 9);
        f.lamp(0, 7, -15, 34, 0.8, 9);
      });
    }
    f.at(p.x, -14, p.z, Math.atan2(-p.z, p.x), () => {
      f.box([58, 44, 84], [8, 0, 0], 'burnt', { taper: 0.84, plate: 10 });
      f.at(4, 44, 0, 0, () => portholeDome(f, 34, 12));
    });
  }
  // The house: a drum with round windows, light in its waist, a flat dome on top.
  f.at(0, mid.y - 26, 0, 0, () => {
    const r = DRILL.house;
    f.turned(
      [
        [r * 0.42, -26],
        [r * 0.8, -8],
        [r, 4],
        [r, 4],
        [r, 34],
      ],
      [0, 0, 0],
      'copper',
      { seg: 48, plate: 9 },
    );
    f.hoop(r * 1.02, 2.2, 4, 'sand', 0, TAU, 56);
    f.hoop(r * 1.01, 0.9, 37, 'neon', 0, TAU, 60);
    f.shaft([r * 0.97, r * 0.97, 7], [0, 34, 0], 'iron', { seg: 48 });
    f.round(16, () => f.at(r * 0.995, 19, 0, 0, () => porthole(f, 6)));
    f.at(0, 40, 0, 0, () => bandDome(f, r));
    f.round(8, () => f.lamp(r * 1.25, 18, 0, 50, 1, 0));
    f.hoop(r * 0.44, 2.4, -26, 'sand', 0, TAU, 36);
    f.lamp(0, -36, 0, 110, 2, 70);
  });
  // Four glass risers round the drill, from the pool up into the house.
  for (let i = 0; i < 4; i++) {
    const a = SPAN + TAU / 8 + (i * TAU) / 4;
    const p = (r: number, y: number): V3 => [Math.cos(a) * r, y, Math.sin(a) * r];
    glass.tube(
      f,
      RISER.map(([r, y]) => p(r, y)),
      7.5,
      74,
      i * 47,
    );
  }
  // Braces that hold the risers to one another.
  for (const y of [-300, -190, -80])
    f.at(0, 0, 0, 0, () => f.hoop(62 - (y + 300) * 0.05, 2, y, 'burnt', 0, TAU, 40));
}

/** The drill itself: a shaft wound with one long blade, and a toothed head in the pool. */
function drillShaft(f: Forge) {
  const long = DRILL.y - 40 - POOL.y;
  f.shaft([9, 9, long], [0, -long, 0], 'burnt', { seg: 18, plate: 7 });
  // The blade: a ribbon winding down, wide at the head, its edge worn bright.
  const n = 420;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const wind = 9.5;
  const rad = (u: number) => 19 + 15 * u ** 3;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const a = u * wind * TAU;
    const y = -14 - u * (long - 34);
    for (const [r, dy] of [
      [8, 1.6],
      [rad(u), 1.1],
      [rad(u), -1.1],
      [8, -1.6],
    ]) {
      pos.push(Math.cos(a) * r, y + dy, Math.sin(a) * r);
      uv.push((r * u * wind * TAU) / 14, r / 7);
    }
    if (i < n)
      for (const k of [0, 1, 2]) {
        const q = i * 4 + k;
        idx.push(q, q + 1, q + 4, q + 1, q + 5, q + 4);
      }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  f.add(g, 'copper');
  f.at(0, -long + 2, 0, 0, () => {
    f.turned(
      [
        [4, -14],
        [30, 0],
        [38, 16],
        [38, 16],
        [30, 24],
        [9, 34],
      ],
      [0, 0, 0],
      'burnt',
      { seg: 36, plate: 7 },
    );
    f.hoop(38.5, 2, 16, 'sand', 0, TAU, 40);
    f.round(9, () => f.box([12, 11, 7], [35, -2, 0], 'sand', { taper: 0.6 }));
  });
}

/* ── The town, the road, the tubes ─────────────────────────── */

function town(f: Forge) {
  // Homes sunk in the walls: rows of copper pods and round windows, half rock and half building.
  for (let k = 0; k < 4; k++) {
    const n = 26 - k * 4;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + 0.05;
      if (sandAt(a, k / 5 + 0.1) > 0.02 || Math.abs(a - FACE) < 0.42) continue;
      const pick = chanceAt(i, k, 4);
      // Quarters, not a sprinkling: some stretches are all homes, some bare rock.
      const homes = Math.sin(a * 3 + k * 0.8 + 0.4) > -0.15 && !(a > 5.6 || a < 0.1);
      if (!homes) continue;
      const w = roadAt(a, k, 0.52);
      const up = roadAt(a, k, 0.86);
      // Set back a little, so the wall closes round them.
      const back = 1 + 7 / Math.hypot(w[0], w[2]);
      f.at(w[0] * back, w[1], w[2] * back, inward(a), () => {
        if (pick < 0.62) rockPod(f, 44 + 20 * chanceAt(i, k, 5), 22);
        else {
          // A front let into the rock: a copper wall, its row of round windows, a visor and a light.
          f.box([34, 21, 62], [-13, -10, 0], 'burnt', { plate: 7 });
          f.box([36, 2, 66], [-11, 11, 0], 'sand', { plate: 7 });
          f.box([35, 2, 64], [-12, -12, 0], 'iron');
          for (const dz of [-24, -12, 0, 12, 24]) f.at(4.2, 1, dz, 0, () => porthole(f, 4.4));
          f.box([0.8, 0.8, 58], [4.4, -7.5, 0], 'neon');
          f.lamp(22, 0, 4, 70, 1.4, 0);
        }
      });
      if (pick > 0.7)
        f.at(up[0], up[1], up[2], inward(a), () => {
          for (const dz of [-12, 0, 12]) f.at(5, 0, dz, 0, () => porthole(f, 4.4));
          f.lamp(18, 0, 0, 46, 1, 0);
        });
    }
  }
  // Domes standing on the road where it is widest.
  for (const [a, k, r] of ROAD_DOMES) {
    const p = roadAt(a, k, 0.2);
    f.at(p[0], p[1] - 1, p[2], inward(a), () => (k % 2 ? bandDome(f, r) : portholeDome(f, r, 12)));
  }
  // Footbridges across the corners of the pit.
  for (const [a, b, k] of [
    [1.95, 2.75, 1],
    [3.55, 4.35, 2],
    [2.0, 2.9, 3],
  ]) {
    const [p, q] = [roadAt(a, k, 0.33), roadAt(b, k, 0.33)];
    f.truss(V(p[0], p[1] + 3, p[2]), V(q[0], q[1] + 3, q[2]), 9, 1.2, 'burnt');
    for (let i = 1; i < 8; i++) {
      const m = V(...p).lerp(V(...q), i / 8);
      f.lamp(m.x, m.y + 8, m.z, 24, 0.6, 7);
    }
  }
}

/** The quarter on the rim: one golden dome, copper ones round it, tanks of glass, masts. */
function rimTown(f: Forge, glass: Glass) {
  const on = (a: number, r: number): V3 => [Math.cos(a) * r, 2, Math.sin(a) * r];
  const [gx, , gz] = on(GOLDEN.a, GOLDEN.out);
  f.at(gx, 6, gz, inward(GOLDEN.a), () => {
    f.gilded(() => bandDome(f, GOLDEN.r));
    f.lamp(90, 20, 0, 140, 1.6, 0);
  });
  for (const [a, r, k, kind] of RIM_DOMES) {
    const p = on(a, r);
    f.at(p[0], p[1] + 3, p[2], inward(a), () =>
      kind === 2 ? domeCluster(f, k) : kind ? bandDome(f, k) : portholeDome(f, k, 14),
    );
  }
  // The tanks: what comes up from the pool stands here in glass before it leaves.
  for (const [i, [a, r, w, h]] of RIM_TANKS.entries())
    glass.tank(f, [on(a, r)[0], 6, on(a, r)[2]], w, h, i + 1);
}

/** Glass up the pit's walls: along the road's edge, then straight up the rock, again and again. */
function wallTubes(f: Forge, glass: Glass) {
  for (const [a, r, i] of [
    [1.98, 6.4, 0],
    [2.04, 4.6, 1],
    [3.45, 6.4, 2],
    [5.66, 6.4, 3],
    [4.25, 5, 4],
  ] as const) {
    const pts: V3[] = [];
    const n = a / TAU;
    const out = (p: V3, d: number, y: number): V3 => {
      const l = Math.hypot(p[0], p[2]);
      return [p[0] * (1 - d / l), p[1] + y, p[2] * (1 - d / l)];
    };
    pts.push([Math.cos(a) * POOL.r * 0.88, POOL.y - 6, Math.sin(a) * POOL.r * 0.88]);
    pts.push([Math.cos(a) * POOL.r * 0.98, POOL.y + 26, Math.sin(a) * POOL.r * 0.98]);
    for (let q = Math.ceil(MINE.turns + n) - 1; q > n; q--) {
      const at = (v: number) => mineAt(a, Math.max(v, n + 0.002)).p;
      pts.push(out(at(q + 0.3), 9, 13), out(at(q + 0.04), 11, 13));
      if (q - 0.12 > n) pts.push(out(at(q - 0.12), 12, 0), out(at(q - 0.55), 11, 0));
    }
    const rim = mineAt(a, n).p;
    pts.push(out(rim, 4, 26), out(rim, -46, 34), out(rim, -84, 30));
    glass.tube(f, pts, r, 58, i * 61);
    f.lamp(...out(rim, 10, 40), 60, 1, 0);
  }
}

/** Cables slung over the pit, and the light that runs along the biggest of them. */
function cables(f: Forge) {
  const house: V3 = [0, DRILL.y + 34, 0];
  for (const a of [1.2, 2.2, 2.75, 3.9, 4.7, 5.5]) {
    const p = mineAt(a, a / TAU).p;
    const top: V3 = [p[0] * 1.04, 74, p[2] * 1.04];
    f.at(top[0], 0, top[2], 0, () => {
      f.shaft([5, 2.4, 78], [0, -6, 0], 'burnt', { seg: 10 });
      f.box([18, 1.6, 1.6], [0, 66, 0], 'sand');
    });
    for (const s of [-1, 1]) {
      const [sx, sz] = [(-p[2] / MINE.r) * 7 * s, (p[0] / MINE.r) * 7 * s];
      f.cable([top[0] + sx, 71, top[2] + sz], [house[0] + sx, house[1], house[2] + sz], 62, 0.75);
    }
    const mid = (u: number): V3 => [
      top[0] * (1 - u),
      73 + (house[1] - 73) * u - 78 * 4 * u * (1 - u) * 0.9,
      top[2] * (1 - u),
    ];
    f.conduit([mid(0), mid(0.2), mid(0.4), mid(0.6), mid(0.8), mid(0.95)], 1.5, { every: 90 });
  }
}

/** One ore wagon on the haul road, its load glowing. */
function wagon(f: Forge, first: boolean) {
  f.box([19, 3, 11], [0, 2, 0], 'iron');
  f.box([18, 9, 12], [0, 5, 0], first ? 'copper' : 'burnt', { taper: 1.14, plate: 5 });
  for (const x of [-6, 6])
    for (const s of [-1, 1])
      f.at(x, 3, s * 6, new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), HALF), () =>
        f.shaft([2.8, 2.8, 1.4], [0, -0.7, 0], 'sand', { seg: 12 }),
      );
  if (first) {
    f.box([9, 7, 11], [2, 14, 0], 'copper', { plate: 4 });
    f.at(10.4, 10, 0, 0, () => porthole(f, 2.6));
    f.lamp(16, 9, 0, 30, 1, 20);
  }
}

/* ── All of it ─────────────────────────────────────────────── */

export interface DeepMineView {
  group: THREE.Group;
  update(t: number): void;
}

/** Fits a Forge's group with the pit's light. */
export const dress = (m: THREE.Material) => {
  if (!m.userData.air) {
    if (m instanceof THREE.MeshStandardMaterial) inPit(m);
    else inAir(m);
  }
};

/** The same thing in a few grades: each shown from its own distance on. */
export function farOff(grades: [THREE.Object3D, number][]): THREE.LOD {
  const lod = new THREE.LOD();
  for (const [o, from] of grades) lod.addLevel(o, from, 0.05);
  return lod;
}

/** Something that stands still: its copper goes to the Forge, its liquid to the glass. */
export type Still = (f: Forge, glass: Glass) => void;

/** Builds all that stands still into a place, with a coarse copy that takes over far off. */
export function stand(group: THREE.Group, still: Still[], reach: number, metal: THREE.Material) {
  later(() => {
    const glass = new Glass();
    const { works, spills } = nearAndFar(
      (f) => {
        // The liquid is the same from any distance, so only the first pass keeps it.
        const into = f.coarse ? new Glass() : glass;
        for (const s of still) s(f, into);
      },
      SUN,
      [],
      metal,
      V(0, 0, 0),
      reach,
      dress,
    );
    group.add(works, halos(spills, AIR.uAirT));
    glass.into(group);
  });
}

/** Another of the same moving piece: it shares its shapes, and moves by itself. */
function another(piece: THREE.Group, at: V3, turnY: number): THREE.Group {
  const frame = (piece.parent as THREE.Group).clone();
  frame.position.set(...at);
  frame.rotation.y = turnY;
  piece.parent?.parent?.add(frame);
  return frame.children[0] as THREE.Group;
}

/** A car of the funicular, level on its sloping frame, its load of ore glowing. Its front is +x. */
function lineCar(f: Forge) {
  f.box([30, 3, 15], [0, 3, 0], 'iron');
  f.box([28, 12, 14], [0, 6, 0], 'copper', { taper: 1.12, plate: 6 });
  f.box([25, 2.4, 12], [0, 17, 0], 'neon');
  f.box([31, 2, 17], [0, 15.4, 0], 'sand');
  for (const s of [-1, 1])
    for (const x of [-9, 0, 9]) f.at(x, 11, s * 7.4, -s * HALF, () => porthole(f, 2.6));
  for (const s of [-1, 1]) f.at(s * 15, 9, 0, s > 0 ? 0 : Math.PI, () => porthole(f, 3.4));
  f.lamp(18, 10, 0, 60, 1.4, 34);
  f.lamp(0, 24, 0, 50, 1.2, 30);
}

/** A line up the pit's side: two rails on a truss, legs down to the rock, a station at each end. */
function lineTrack(f: Forge, a: number, tube: boolean) {
  const line = lineAt(a);
  const side = V(-Math.sin(a), 0, Math.cos(a));
  const n = 15;
  for (let i = 0; i < n; i++) {
    const [p, q] = [along(line, i / n), along(line, (i + 1) / n)].map((v) => V(...v));
    f.truss(p.clone().setY(p.y - 8), q.clone().setY(q.y - 8), 13, 1.3, 'burnt');
    for (const s of [-1, 1]) {
      const [u, v] = [p, q].map((w) => w.clone().addScaledVector(side, s * 9));
      if (!tube) f.bar(u, v, 1.3, 'sand');
      f.lamp(u.x, u.y + 1, u.z, 26, 0.6, 7);
    }
    // Legs, down to whatever lies under them.
    const low = (deepMineFloor(MINE.x + q.x, MINE.z + q.z) ?? 0) - 6;
    if (q.y - low > 14)
      for (const s of [-1, 1]) {
        const top = q.clone().setY(q.y - 12);
        f.bar(
          top,
          top
            .clone()
            .addScaledVector(side, s * 14)
            .setY(low),
          2.2,
          'burnt',
        );
      }
  }
  // The dock on the rim, open below, and the house by the lake.
  const [foot, , end] = line;
  f.at(end[0], 0, end[2], inward(a), () => {
    for (const [x, z] of [
      [-14, -14],
      [-14, 14],
      [12, -14],
      [12, 14],
    ])
      f.shaft([2.6, 2.2, 34], [x, -2, z], 'burnt', { seg: 12 });
    f.box([42, 4, 40], [0, 31, 0], 'copper', { plate: 8 });
    f.box([4, 1, 40], [21, 34, 0], 'neon');
    f.at(-11, 35, 0, 0, () => portholeDome(f, 12, 10));
    f.lamp(16, 44, 0, 90, 1.5, 34);
  });
  f.at(foot[0], -MINE.deep + 4, foot[2], inward(a), () => {
    f.shaft([20, 18, 20], [0, -4, 0], 'burnt', { seg: 28, plate: 7 });
    f.hoop(19, 1, 14, 'neon', 0, TAU, 32);
    f.lamp(14, 30, 0, 90, 1.5, 34);
  });
}

/** A cone of light from a point, out along -y, its wide end open. */
function cone(r0: number, r1: number, h: number, kind: number, power: number, seg = 40) {
  const g = new THREE.CylinderGeometry(r1, r0, h, seg, 1, true);
  g.translate(0, h / 2, 0);
  const ray = new Float32Array(g.attributes.position.count * 2);
  for (let i = 0; i < ray.length; i += 2) ray.set([kind, power], i);
  g.setAttribute('aRay', new THREE.BufferAttribute(ray, 2));
  return g;
}

/** The fire, the light and the machinery that breathe with the planet. */
function works(group: THREE.Group, still: Still[], movers: Mover[], metal: THREE.Material) {
  /* Fire: a ring of it round the mine, more at the lake's shore, and out of every chimney. */
  const burning: MarsFire[] = [];
  RING_FIRES.forEach(([a, r], i) => {
    const p = byRim(a, CRACK);
    still.push((f) => f.at(p[0], p[1], p[2], a, () => burner(f, r)));
    const high = r * (3.9 + 2.3 * chanceAt(i, 63));
    burning.push({ at: [p[0], p[1] + r * BOWL, p[2]], r: r * 0.95, high, lag: lagAt(0) });
  });
  // Low flames licking out of the crack between them.
  for (let i = 0; i < 84; i++) {
    const a = ((i + 0.6 * chanceAt(i, 64)) / 84) * TAU;
    if (sandAt(a, 0) > 0.05 || chanceAt(i, 65) < 0.22) continue;
    const p = byRim(a, CRACK + 5 * (chanceAt(i, 66) - 0.5));
    const high = 12 + 20 * chanceAt(i, 67);
    burning.push({ at: [p[0], p[1] - 1, p[2]], r: 4 + 3 * chanceAt(i, 68), high, lag: lagAt(0) });
  }
  for (let i = 0; i < 26; i++) {
    const a = ((i + 0.7 * chanceAt(i, 71)) / 26) * TAU;
    if (sandAt(a, 1) > 0.05) continue;
    const r = POOL.r * (0.97 + 0.04 * chanceAt(i, 72));
    const high = 20 + 30 * chanceAt(i, 73) ** 2;
    burning.push({
      at: [Math.cos(a) * r, POOL.y, Math.sin(a) * r],
      r: high * 0.24,
      high,
      lag: 0.4,
    });
  }
  let first: { spring: THREE.Group; ring: THREE.Group } | null = null;
  for (const [a, d, r, h] of CHIMNEYS) {
    const p = byRim(a, d);
    const lag = lagAt(p[1] + h * 0.3);
    still.push((f) => f.at(p[0], p[1], p[2], a, () => chimney(f, r, h)));
    burning.push({ at: [p[0], p[1] + h - 3, p[2]], r: r * 0.95, high: h * 0.62, lag });
    // Its collar pumps on its spring, just ahead of the fire.
    const y = p[1] + h * COLLAR.from;
    // One pair is built, for a chimney 10 thick and 100 high, and the rest are drawn from it.
    first ??= {
      spring: moving(group, (f) => collarSpring(f, 10, 100), [0, 0, 0], 0, metal, dress, 1700),
      ring: moving(group, (f) => collar(f, 10), [0, 0, 0], 0, metal, dress, 1700),
    };
    const spring = another(first.spring, [p[0], y, p[2]], a);
    const ring = another(first.ring, [p[0], y, p[2]], a);
    ring.scale.setScalar(r / 10);
    movers.push((t) => {
      const k = ramAt(t, lag - 0.5);
      spring.scale.set(r / 10, (h / 100) * k, r / 10);
      ring.position.y = h * COLLAR.coil * k;
    });
  }
  first?.spring.parent?.removeFromParent();
  first?.ring.parent?.removeFromParent();
  group.add(fires(burning));

  /* Rams on their springs: round the lake, and greater ones on the rim. */
  const rams = [
    ...SHORE_RAMS.map(([a, s]) => ({
      at: [Math.cos(a) * SHORE, -MINE.deep + 6, Math.sin(a) * SHORE] as V3,
      a,
      s,
    })),
    ...RIM_RAMS.map(([a, s]) => ({ at: byRim(a, 72), a, s })),
  ];
  const headOf = moving(group, (f) => ramHead(f, 1), [0, 0, 0], 0, metal, dress, 1700);
  const coilOf = moving(group, (f) => ramSpring(f, 1), [0, 0, 0], 0, metal, dress, 1700);
  rams.forEach(({ at, a, s }, i) => {
    still.push((f) => f.at(at[0], at[1], at[2], -a, () => ramFrame(f, s)));
    const up: V3 = [at[0], at[1] + 6 * s, at[2]];
    const [head, spring] = [another(headOf, up, -a), another(coilOf, up, -a)];
    head.scale.setScalar(s);
    // Neighbours a little apart, so the stroke runs round the lake.
    const lag = lagAt(at[1]) + (i % 3) * 0.45;
    movers.push((t) => {
      const k = ramAt(t, lag);
      spring.scale.set(s, s * k, s);
      head.position.y = COIL * s * k;
    });
  });
  headOf.parent?.removeFromParent();
  coilOf.parent?.removeFromParent();

  /* Gears on the walls, meshing. */
  const sizes = new Map<number, THREE.Group>();
  for (const [a, k, radii] of GEARS) {
    const w = roadAt(a, k, 0.5);
    const l = Math.hypot(w[0], w[2]);
    const places = gearRow(radii);
    const mid = places[places.length - 1] / 2;
    const turn = inward(a) + HALF;
    const [dx, dz] = [Math.cos(turn), -Math.sin(turn)];
    const lag = lagAt(w[1]);
    const row = radii.map((r, i) => {
      const x = places[i] - mid;
      const at: V3 = [w[0] * (1 - 15 / l) + dx * x, w[1] + 14, w[2] * (1 - 15 / l) + dz * x];
      const own = sizes.get(r) ?? moving(group, (f) => gear(f, r, 8), at, turn, metal, dress, 1700);
      const g = sizes.has(r) ? another(own, at, turn) : own;
      sizes.set(r, own);
      // Its axle, back into the rock.
      const wall = V(...at);
      const back = V(w[0] / l, 0, w[2] / l).multiplyScalar(34);
      still.push((f) => f.bar(wall, wall.clone().add(back), r * 0.16, 'burnt', 8));
      return g;
    });
    movers.push((t) => {
      gearTurns(radii, drive(t, lag)).forEach((v, i) => {
        row[i].rotation.z = v;
      });
    });
  }

  /* Funiculars straight up the side, and capsules in a tube of glass. */
  const car = moving(group, lineCar, [0, 0, 0], 0, metal, dress, 2600);
  for (const { a, kind } of LINES) {
    still.push((f) => lineTrack(f, a, kind === 'tube'));
    const line = lineAt(a);
    const side = V(-Math.sin(a), 0, Math.cos(a));
    if (kind === 'cars') {
      // Two cars on one rope: as one goes up the other comes down.
      for (const s of [-1, 1]) {
        const c = another(car, [0, 0, 0], 0);
        c.rotation.y = -a;
        movers.push((t) => {
          const u = carAt(t, a * 9);
          c.position.set(...along(line, s > 0 ? u : 1 - u)).addScaledVector(side, s * 9);
        });
      }
    } else {
      for (const s of [-1, 1]) {
        const path = new THREE.CatmullRomCurve3(
          [0, 0.2, 0.4, 0.6, 0.8, 0.9, 1].map((u) =>
            V(...along(line, u))
              .addScaledVector(side, s * 9)
              .setY(along(line, u)[1] + 4),
          ),
          false,
          'centripetal',
        );
        const tube = new THREE.Mesh(new THREE.TubeGeometry(path, 60, 7, 16, false), clearGlass());
        tube.renderOrder = 5;
        group.add(tube);
        still.push((f) => {
          for (let i = 0; i <= 14; i++) {
            const p = path.getPointAt(i / 14);
            const q = new THREE.Quaternion().setFromUnitVectors(
              V(0, 1, 0),
              path.getTangentAt(i / 14),
            );
            f.at(p.x, p.y, p.z, q, () => f.shaft([8, 8, 3.4], [0, -1.7, 0], 'sand', { seg: 18 }));
          }
        });
        capsules(group, path, s, movers);
      }
    }
  }
  car.parent?.removeFromParent();

  /* Light: standing over the lake, sweeping down from the drill's house, and strung down the road. */
  const over = new THREE.Mesh(
    mergeGeometries([
      cone(POOL.r * 0.94, 470, 560, 0, 0.42, 72),
      cone(POOL.r * 0.6, 280, 640, 0, 0.36, 56),
      cone(POOL.r * 0.26, 120, 700, 0, 0.3, 40),
    ]) as THREE.BufferGeometry,
    shaftSkin(),
  );
  over.position.y = POOL.y + 4;
  over.renderOrder = 7;
  group.add(over);
  const beamShape = cone(3, 44, 470, 1, 0.34, 26);
  const beamSkin = over.material;
  for (let i = 0; i < 4; i++) {
    const beam = new THREE.Mesh(beamShape, beamSkin);
    const from = (i / 4) * TAU + 0.3;
    beam.position.set(Math.cos(from) * 54, DRILL.y - 24, Math.sin(from) * 54);
    beam.renderOrder = 7;
    group.add(beam);
    const aim = V(0, 0, 0);
    movers.push((t) => {
      // Down the walls and round, each at its own height.
      const w = from + t * (i % 2 ? -0.11 : 0.14);
      aim.set(Math.cos(w), -0.62 - 0.3 * Math.sin(t * 0.21 + i * 1.7), Math.sin(w)).normalize();
      beam.quaternion.setFromUnitVectors(UP, aim);
    });
  }
  const strung: { at: V3; lag: number; size: number }[] = [];
  for (let i = 0; i < 300; i++) {
    const v = 0.03 + (i / 300) * 4.9;
    const a = (v % 1) * TAU;
    if (sandAt(a, v / 5) > 0.1) continue;
    const p = mineAt(a, v + (v % 1 < 0.05 ? 0.05 : 0) + 0.03).p;
    const l = Math.hypot(p[0], p[2]);
    // Along the outer edge of the road, at a man's height and a half.
    const at: V3 = [p[0] * (1 - 3 / l), p[1] + 7, p[2] * (1 - 3 / l)];
    strung.push({ at, lag: lagAt(at[1]), size: 11 });
  }
  for (let i = 0; i < 96; i++) {
    const p = byRim((i / 96) * TAU, 10);
    strung.push({ at: [p[0], p[1] + 5, p[2]], lag: lagAt(0), size: 13 });
  }
  group.add(breathLamps(strung));
}
const UP = V(0, 1, 0);

/** Glowing capsules shot through a glass tube, one behind another: up on one side, down the other. */
function capsules(
  group: THREE.Group,
  path: THREE.Curve<THREE.Vector3>,
  way: number,
  movers: Mover[],
) {
  const n = 5;
  const shell = new THREE.CapsuleGeometry(4.4, 11, 6, 14);
  const lit = new THREE.MeshBasicMaterial({ toneMapped: false, color: '#e2701f' });
  const m = new THREE.InstancedMesh(shell, inAir(lit, { flat: true }), n);
  m.frustumCulled = false;
  group.add(m);
  const o = new THREE.Object3D();
  movers.push((t) => {
    for (let i = 0; i < n; i++) {
      const v = (((t * 0.055 * way + i / n) % 1) + 1) % 1;
      // Quick in the long run, slower at the ends.
      const u = v + 0.05 * Math.sin(v * TAU * 2);
      o.position.copy(path.getPointAt(Math.min(1, Math.max(0, u))));
      o.quaternion.setFromUnitVectors(UP, path.getTangentAt(Math.min(1, Math.max(0, u))));
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });
}

export function deepMine(): DeepMineView {
  const group = new THREE.Group();
  const movers: Mover[] = [];
  const metal = inPit(copperSkin());
  later(() =>
    group.add(
      farOff([
        [pitGround(1), 0],
        [pitGround(3), 1300],
      ]),
      slabs(),
    ),
  );
  const pool = new THREE.Mesh(
    new THREE.CircleGeometry(POOL.r * 1.08, 72).rotateX(-HALF),
    poolSkin(),
  );
  pool.position.y = POOL.y;
  group.add(pool);

  // What stands still, built once whole and once coarse for far off.
  const still: Still[] = [town, rimTown, drillBridge, wallTubes, cables];

  // The great wheel, biting into the raw face.
  const { hub, yaw } = wheelAt();
  still.push((f) => wheelHouse(f, hub, yaw));
  const big = moving(group, (q) => wheel(q, WHEEL.r, 18, WHEEL.deep), hub, yaw, metal, dress, 0);
  movers.push((t) => {
    big.rotation.z = -t * 0.16;
  });

  // The pumps, one after another round the road, like breathing.
  PUMPS.forEach(([a, k], i) => {
    const p = roadAt(a, k, 0.19);
    const y = inward(a) + HALF;
    still.push((f) => f.at(p[0], p[1], p[2], y, () => pumpStand(f)));
    const beam = moving(group, pumpBeam, [p[0], p[1] + 54, p[2]], y, metal, dress);
    const crank = moving(
      group,
      (q) => wheel(q, 14, 0, 4, 6),
      [p[0], p[1] + 26, p[2]],
      y,
      metal,
      dress,
    );
    crank.position.set(-34, 4, 0);
    movers.push((t) => {
      const u = t * 1.05 - i * 0.7;
      beam.rotation.z = 0.24 * Math.sin(u);
      crank.rotation.z = -u;
    });
  });

  // The drill.
  const drill = moving(group, drillShaft, [0, DRILL.y - 40, 0], 0, metal, dress, 0);
  movers.push((t) => {
    drill.rotation.y = -t * 0.9;
    drill.position.y = 6 * Math.sin(t * 0.35) - 4;
  });

  // Two headframes on the rim, their wheels winding the lifts up and down the wall.
  for (const [a, dir] of HEADS) {
    const { p } = mineAt(a, a / TAU);
    const at = headAt(a);
    still.push((f) => f.at(at[0], 0, at[2], inward(a), () => headframe(f, HEAD_HIGH)));
    for (const s of [-1, 1]) {
      const sheave = moving(
        group,
        (q) => wheel(q, 19, 0, 3, 7),
        [at[0], 126, at[2]],
        inward(a),
        metal,
        dress,
      );
      sheave.position.z = s * 8;
      movers.push((t) => {
        sheave.rotation.z = dir * s * 3.2 * Math.sin(t * 0.25);
      });
      // The cage, on its rope down to the second turn of the road.
      const foot = roadAt(a, 1, 0.3);
      const top = V(at[0], HEAD_HIGH, at[2]).add(V(-p[0], 0, -p[2]).setLength(18));
      const side = V(-p[2], 0, p[0]).setLength(s * 8);
      const low = V(...foot)
        .setY(foot[1] + 12)
        .add(side);
      top.add(side);
      still.push((f) => {
        f.cable(top.toArray(), low.toArray(), 0, 0.7);
      });
      const cage = moving(
        group,
        (q) => {
          q.box([13, 17, 11], [0, -8, 0], 'copper', { plate: 5 });
          q.box([15, 2, 13], [0, 9, 0], 'sand');
          q.at(6.8, 0, 0, 0, () => porthole(q, 3));
          q.lamp(12, 0, 0, 24, 1, 12);
        },
        [0, 0, 0],
        0,
        metal,
        dress,
      );
      cage.rotation.y = inward(a);
      movers.push((t) => {
        cage.position.copy(top).lerp(low, 0.5 + 0.46 * s * Math.sin(t * 0.25));
      });
    }
  }

  // Ore trains climbing the road.
  for (let n = 0; n < 3; n++)
    for (let i = 0; i < 7; i++) {
      const car = moving(group, (q) => wagon(q, i === 0), [0, 0, 0], 0, metal, dress);
      movers.push((t) => {
        const way = (((n * 1.35 + 0.62 - t * 0.006 + i * 0.0085) % 4.05) + 4.05) % 4.05;
        const down = 4.35 - (4.05 - way);
        const at = (v: number) => mineAt((v % 1) * TAU, Math.floor(v) + (v < 1 ? 1 : 0) + 0.29).p;
        const [p, q] = [at(down), at(down - 0.004)];
        car.position.set(p[0], p[1] + 0.5, p[2]);
        car.rotation.y = Math.atan2(-(q[2] - p[2]), q[0] - p[0]);
      });
    }

  works(group, still, movers, metal);
  stand(group, still, 200, metal);
  group.add(
    plumes(
      (
        [
          [2.36, 862],
          [5.35, 795],
        ] as const
      )
        .map(([a, r]) => ({
          at: V(Math.cos(a) * r, 40, Math.sin(a) * r),
          r: 5,
          breath: 'smoke' as const,
        }))
        .concat(
          CHIMNEYS.map(([a, d, r, h]) => {
            const p = byRim(a, d);
            return { at: V(p[0], p[1] + h + 24, p[2]), r: r * 0.5, breath: 'smoke' as const };
          }),
        ),
    ),
  );
  group.position.set(MINE.x, 0, MINE.z);
  group.userData.deepMine = { sandfall: SANDFALL };
  return {
    group,
    update(t) {
      // The lake itself rises and sinks with the breath.
      pool.position.y = POOL.y - 2 + 5 * breath(t);
      for (const m of movers) m(t);
    },
  };
}
