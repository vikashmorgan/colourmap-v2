/**
 * The fortune teller's tent (docs/specs/drive-towns.md, "The fortune teller"): old sailcloth in gores
 * round an antenna mast, open toward the town, one lantern in it. Everything is in the tent's own
 * space, its middle at 0, 0, 0 and its opening toward +z, at the size of the town.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { smooth, uneven, V } from '@/components/dali/solids';
import { C, mesh } from '@/components/pirates/paint';
import { carpetShape, carpetSkin } from '@/components/space/carpets';
import { cushion } from '@/components/space/lounge-things';
import { pools } from '@/components/space/town-kit';
import { GLASS, SEAT_Z, TELLER_SIZE, TENT } from '@/lib/art/fortune';
import { asCloth, DYE } from './cloth';
import { cog, Jewels } from './hair';
import type { Stuff } from './stuff';

/** Gores round the whole of it, and how they are dyed. */
const GORES = 14;
const DYES = ['#4e2f2a', '#75634a', '#3f2a20'] as const;
export const LANTERN = V(0.0, 4.62, -0.55);
/** The top of her table, and its half width (m). */
const TABLE = { y: 0.7 * TELLER_SIZE, r: 0.46 * TELLER_SIZE, z: GLASS.z } as const;

/** The cloth at angle `a` round it (0 is the opening) and `v` down it: 0 the top, 0.5 the eaves, 1 the
 * ground. Between two poles it hangs in. */
export function tentAt(a: number, v: number): THREE.Vector3 {
  const g = ((a / (Math.PI * 2)) * GORES + 100) % 1;
  const slack = Math.sin(g * Math.PI);
  const { r, eaves, top } = TENT;
  let [far, y] = [0, 0];
  if (v <= 0.5) {
    const k = v * 2;
    far = 0.12 + (r + 0.25 - 0.12) * k;
    // It falls steeply from the mast and flattens to the eaves.
    y = top - (top - eaves) * (1 - (1 - k) ** 1.7);
    y -= 0.3 * slack * k * Math.sin(k * Math.PI * 0.75);
    far -= 0.22 * slack * k * k;
  } else {
    const k = (v - 0.5) * 2;
    far =
      r + 0.25 - 0.22 * slack - 0.3 * Math.sin(k * Math.PI) * (0.5 + 0.5 * slack) + 0.18 * k * k;
    far += 0.05 * Math.sin(a * 37) * k;
    y = eaves * (1 - k);
  }
  return V(Math.sin(a) * far, y, Math.cos(a) * far);
}

function sheetOf(
  nu: number,
  nv: number,
  at: (u: number, v: number) => THREE.Vector3,
): THREE.BufferGeometry {
  const [pos, uv, idx]: number[][] = [[], [], []];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const p = at(i / nu, j / nv);
      pos.push(p.x, p.y, p.z);
      uv.push(i / nu, j / nv);
      if (i === nu || j === nv) continue;
      const k = j * (nu + 1) + i;
      idx.push(k, k + nu + 1, k + 1, k + 1, k + nu + 1, k + nu + 2);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** All of the tent's own cloth: roof, wall, the scalloped edge, and two curtains tied back. */
function sails(p: Stuff): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  const gore = (Math.PI * 2) / GORES;
  const steps = p.fine ? 10 : 6;
  for (let i = 0; i < GORES; i++) {
    const dye = DYES[i % 3 === 0 ? 0 : i % 2 ? 1 : 2];
    const from = i * gore;
    const roof = sheetOf(steps, 14, (u, v) => tentAt(from + u * gore, v * 0.5));
    // (The band of lozenges is laid by how far below the eaves a point is: none on the roof.)
    out.push(
      asCloth(roof, 'tent', dye, (q) => [(Math.atan2(q.x, q.z) / gore + GORES * 2) % 1, 3 + q.y]),
    );
    const edge = sheetOf(steps * 2, 3, (u, v) => {
      const q = tentAt(from + u * gore, 0.5);
      const drop = 0.5 + 0.2 * Math.abs(Math.sin(u * Math.PI * 4));
      const k = 1.012 + 0.012 * v;
      return V(q.x * k, q.y + 0.05 - v * drop, q.z * k);
    });
    out.push(asCloth(edge, 'plain', DYE.madder));
  }
  // The wall, from one side of the opening round behind to the other.
  const [a0, a1] = [TENT.open, Math.PI * 2 - TENT.open];
  const walls = GORES;
  for (let i = 0; i < walls; i++) {
    const [b0, b1] = [a0 + ((a1 - a0) * i) / walls, a0 + ((a1 - a0) * (i + 1)) / walls];
    const g = sheetOf(steps, 10, (u, v) => tentAt(b0 + (b1 - b0) * u, 0.5 + v * 0.5));
    const on = g.attributes.uv;
    out.push(
      asCloth(g, 'tent', DYES[i % 3 === 1 ? 0 : i % 2 ? 2 : 1], (q, k) => [
        on.getX(k),
        TENT.eaves - q.y - 0.55,
      ]),
    );
  }
  for (const s of [-1, 1]) {
    const post = tentAt(s * TENT.open, 0.5);
    const inner = tentAt(s * TENT.open * 0.18, 0.5);
    const tie = V(post.x - s * 0.12, 1.75, post.z + 0.05);
    const g = sheetOf(p.fine ? 48 : 26, p.fine ? 26 : 14, (u, v) => {
      const hang = inner.clone().lerp(post, u);
      hang.y = TENT.eaves - 0.3;
      const y = hang.y * (1 - v);
      // Drawn aside to the tie, then let go to the ground.
      const k = y > tie.y ? smooth(0, 1, (hang.y - y) / (hang.y - tie.y)) ** 1.5 : 1;
      const below = y < tie.y ? (tie.y - y) / tie.y : 0;
      const wide = 1 - k + k * (0.13 + 0.34 * below ** 0.7);
      const x = post.x + (hang.x - post.x) * wide;
      const z = post.z - 0.1 + (hang.z - post.z) * (1 - k);
      const deep = 0.05 + 0.06 * k;
      return V(x, y + 0.02, z + deep * Math.sin(u * 34 + v * 1.5) + 0.02 * Math.sin(u * 61));
    });
    out.push(asCloth(g, 'plain', DYE.wine));
    const knot = new THREE.TorusGeometry(0.17, 0.035, 8, 20).rotateX(Math.PI / 2).scale(1, 1, 0.8);
    out.push(asCloth(knot.translate(tie.x - s * 0.08, tie.y, tie.z), 'plain', DYE.ochre));
  }
  return out;
}

/** The table under its cloth, embroidered, falling to the carpet in folds. */
function tablecloth(p: Stuff): THREE.BufferGeometry {
  const { y, r, z } = TABLE;
  const nu = p.fine ? 140 : 72;
  const at: [number, number][] = [];
  const g = sheetOf(nu, p.fine ? 26 : 16, (u, v) => {
    const a = u * Math.PI * 2;
    // Over the top, round the edge, and down.
    const far = v * (r + y + 0.02);
    const down = Math.max(0, far - r);
    const k = down / y;
    const fold = 0.12 * smooth(0, 0.5, k) * (Math.sin(a * 11) + 0.35 * Math.sin(a * 17 + 1));
    const out = Math.min(far, r) + (down > 0 ? 0.03 + 0.09 * k + fold : 0);
    at.push([u, far / TELLER_SIZE]);
    return V(Math.sin(a) * out, Math.max(0.03, y + 0.012 - down), Math.cos(a) * out + z);
  });
  return asCloth(g, 'table', DYE.indigo, (_, i) => at[i]);
}

/** Cards on the table and the lantern's own shape come in the metals' and cloth's materials. */
function cards(): THREE.BufferGeometry[] {
  const { y, z } = TABLE;
  const out: THREE.BufferGeometry[] = [];
  const put = (x: number, dz: number, turn: number, lift: number, face: boolean) => {
    const m = new THREE.Matrix4().makeRotationY(turn).setPosition(x, y + 0.02 + lift, z + dz);
    const box = (w: number, d: number, h: number, c: string) =>
      out.push(asCloth(new THREE.BoxGeometry(w, h, d).toNonIndexed().applyMatrix4(m), 'plain', c));
    box(0.13, 0.21, 0.004, '#b89c70');
    box(0.108, 0.185, 0.0052, face ? '#7a3320' : DYE.indigo);
    if (face) {
      out.push(
        asCloth(
          new THREE.CylinderGeometry(0.032, 0.032, 0.0064, 20).toNonIndexed().applyMatrix4(m),
          'plain',
          DYE.ochre,
        ),
      );
    }
  };
  put(-0.2, 0.5, 0.1, 0, true);
  put(0, 0.54, -0.03, 0, false);
  put(0.2, 0.5, -0.14, 0, true);
  for (let i = 0; i < 6; i++) put(0.55, 0.16, 0.5 + 0.03 * Math.sin(i * 5), i * 0.0055, false);
  return out;
}

export interface TentView {
  group: THREE.Group;
  /** What throws a shadow and holds the sun out. */
  update(t: number): void;
}

/** A candle's flame: a drop, dark orange at the wick and pale at its heart. */
function flameShape(): THREE.BufferGeometry {
  const g = new THREE.LatheGeometry(
    [
      [0, 0],
      [0.011, 0.008],
      [0.0155, 0.022],
      [0.013, 0.042],
      [0.006, 0.066],
      [0, 0.088],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    10,
  );
  const at = g.attributes.position;
  const col: number[] = [];
  for (let i = 0; i < at.count; i++) {
    const k = at.getY(i) / 0.088;
    const c = C('#a8420e')
      .lerp(C('#ffd79a'), smooth(0, 0.35, k))
      .lerp(C('#ff9a3a'), smooth(0.5, 1, k));
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

/** The air round every flame, glowing. */
function halos(at: number[]): THREE.Points {
  const n = 32;
  const px = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    const d = Math.hypot((i % n) - 15.5, Math.floor(i / n) - 15.5) / 15.5;
    px.set([255, 150, 70, Math.round(120 * Math.max(0, 1 - d) ** 2.4)], i * 4);
  }
  const map = new THREE.DataTexture(px, n, n);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  const m = new THREE.Points(
    g,
    new THREE.PointsMaterial({
      map,
      size: 0.75,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    }),
  );
  m.name = 'halos';
  return m;
}

/** Everything but her and her glass. */
export function tellerTent(p: Stuff): TentView {
  const g = new THREE.Group();
  g.name = 'tent';
  const soft: THREE.BufferGeometry[] = [...sails(p), tablecloth(p), ...cards()];
  const on = (geo: THREE.BufferGeometry, c: string, x: number, y: number, z: number, turn = 0) => {
    const one = geo.rotateY(turn).translate(x, y, z);
    soft.push(asCloth(one, 'plain', c));
  };
  // Her seat, one for you, and a heap of them along the wall.
  on(cushion(1.5, 0.78, 1.3, true), DYE.umber, 0, 0.02, SEAT_Z - 0.05);
  on(cushion(1.25, 0.34, 1.15), DYE.wine, 0, 0.03, 0.62, 0.1);
  for (const [i, [x, z, s, y]] of (
    [
      [-3.1, -1.5, 1.2, 0],
      [-3.35, -0.5, 1.0, 0],
      [-2.95, -1.0, 0.95, 0.3],
      [3.2, -1.2, 1.25, 0],
      [3.0, -2.1, 1.0, 0],
      [3.3, -0.2, 0.9, 0],
      [-1.9, -3.2, 1.0, 0],
    ] as const
  ).entries())
    on(
      cushion(s, 0.36 * s, s * 0.95),
      [DYE.wine, DYE.ochre, DYE.indigo, '#8b7048'][i % 4],
      x,
      0.03 + y,
      z,
      i * 1.3,
    );
  const cloth = mesh(
    mergeGeometries(soft.map((s) => (s.index ? s.toNonIndexed() : s))) as THREE.BufferGeometry,
    p.cloth,
    g,
  );
  cloth.name = 'sails';
  // It holds the sun out, but nobody bumps into cloth: lib/art/fortune.ts says where its wall is.
  cloth.castShadow = true;
  cloth.receiveShadow = true;
  cloth.userData.cloth = 1;
  for (const s of soft) s.dispose();

  const rugs = [
    carpetShape(3.6, 5.6, { design: 'garden', seed: 4 })
      .rotateY((Math.PI / 2) * 0)
      .translate(0, 0.02, -0.4),
    carpetShape(2.2, 3.6, { design: 'boujad', seed: 9 }).rotateY(0.5).translate(-2.7, 0.0, 0.4),
    carpetShape(2.2, 3.4, { design: 'kilim', seed: 6 }).rotateY(-0.4).translate(2.8, 0.0, 0.2),
    carpetShape(1.7, 3.0, { design: 'beni', seed: 2 }).rotateY(0.06).translate(0.1, 0.0, 4.6),
  ];
  const rug = mesh(mergeGeometries(rugs) as THREE.BufferGeometry, carpetSkin(), g);
  rug.geometry.computeVertexNormals();
  rug.name = 'rugs';
  for (const r of rugs) r.dispose();
  const lit = pools(
    [
      { x: 0, z: 0.3, r: 5.6, power: 1.5 },
      { x: 0, z: 5.4, r: 3.4, power: 0.8 },
    ],
    () => 0,
    '#ff9440',
  );
  g.add(lit);

  // Poles, the mast with an antenna's bars on it, the lantern on its chain, small lenses in the door.
  const j = new Jewels();
  const rod = (a: THREE.Vector3, b: THREE.Vector3, r: number, c: string) => {
    const d = b.clone().sub(a);
    j.add(
      new THREE.CylinderGeometry(r, r, d.length(), 9),
      c,
      new THREE.Matrix4().compose(
        a.clone().lerp(b, 0.5),
        new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()),
        V(1, 1, 1),
      ),
    );
  };
  const [IRON, BRASS] = ['#4a3224', '#b9853c'];
  for (const s of [-1, 1]) {
    const q = tentAt(s * TENT.open, 0.5);
    rod(V(q.x, 0, q.z), V(q.x, TENT.eaves + 0.5, q.z), 0.07, IRON);
    // Guy ropes, out to pegs in the sand.
    rod(V(q.x, TENT.eaves, q.z), V(q.x + s * 1.5, 0, q.z + 1.9), 0.018, '#8b7048');
  }
  rod(tentAt(-TENT.open, 0.5), tentAt(TENT.open, 0.5), 0.05, IRON);
  rod(V(0, TENT.top - 0.3, 0), V(0, TENT.top + 2.6, 0), 0.06, IRON);
  for (const [y, w] of [
    [1.1, 0.9],
    [1.6, 0.65],
    [2.1, 0.4],
  ] as const)
    rod(V(-w, TENT.top + y, 0), V(w, TENT.top + y, 0), 0.03, IRON);
  const { x, y, z } = LANTERN;
  rod(V(x, y + 0.4, z), V(0, TENT.top - 0.4, 0), 0.012, IRON);
  const cap = (r: number, h: number, at: number, r1 = r) =>
    j.add(
      new THREE.CylinderGeometry(r1, r, h, 10),
      BRASS,
      new THREE.Matrix4().makeTranslation(x, y + at, z),
    );
  cap(0.27, 0.05, -0.34);
  cap(0.29, 0.16, 0.36, 0.07);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    rod(
      V(x + Math.cos(a) * 0.24, y - 0.32, z + Math.sin(a) * 0.24),
      V(x + Math.cos(a) * 0.27, y + 0.29, z + Math.sin(a) * 0.27),
      0.014,
      BRASS,
    );
  }
  const beads: THREE.BufferGeometry[] = [];
  const nl = 13;
  for (let i = 0; i < nl; i++) {
    const k = (i + 0.5) / nl;
    const at = tentAt(-TENT.open, 0.5).lerp(tentAt(TENT.open, 0.5), k);
    const low = 0.55 + 0.5 * Math.abs(k - 0.5) * 2 + 0.3 * uneven(i, 2);
    rod(at, V(at.x, at.y - low, at.z), 0.006, BRASS);
    j.add(
      cog(0.075, i % 2 ? 12 : 0, 0.62, 0.02),
      BRASS,
      new THREE.Matrix4().makeRotationY(uneven(i, 4) - 0.5).setPosition(at.x, at.y - low, at.z),
    );
    if (i % 2 === 0)
      beads.push(new THREE.SphereGeometry(0.045, 10, 8).translate(at.x, at.y - low, at.z));
  }
  // The stand the glass sits on: a gimbal, as it had in the ship.
  const stand = new THREE.Matrix4().makeTranslation(0, GLASS.y - GLASS.r * 0.72, GLASS.z);
  j.add(new THREE.TorusGeometry(GLASS.r * 0.72, 0.022, 10, 48).rotateX(Math.PI / 2), BRASS, stand);
  j.add(
    cog(GLASS.r * 0.98, 26, 0.7, 0.03).rotateX(Math.PI / 2),
    BRASS,
    new THREE.Matrix4().makeTranslation(0, TABLE.y + 0.03, GLASS.z),
  );
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    rod(
      V(c * GLASS.r * 0.85, TABLE.y + 0.02, GLASS.z + s * GLASS.r * 0.85),
      V(c * GLASS.r * 0.72, GLASS.y - GLASS.r * 0.72, GLASS.z + s * GLASS.r * 0.72),
      0.02,
      BRASS,
    );
  }
  const metal = j.into(g, p);
  metal.castShadow = false;

  // Candles, on the table and in the sand of the floor.
  const flames: THREE.Mesh[] = [];
  const wax: THREE.BufferGeometry[] = [];
  const glow = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const flame = flameShape();
  const tops: number[] = [];
  for (const [cx, cz, cy, h] of [
    [-0.6, 0.1, TABLE.y, 0.26],
    [-0.48, 0.33, TABLE.y, 0.15],
    [0.6, -0.12, TABLE.y, 0.2],
    [-1.35, 0.9, 0, 0.4],
    [-1.55, 0.65, 0, 0.24],
    [1.5, 0.8, 0, 0.32],
    [1.32, 0.98, 0, 0.18],
  ] as const) {
    const at = V(cx, cy, TABLE.z + cz);
    wax.push(
      asCloth(
        new THREE.CylinderGeometry(0.045, 0.052, h, 12)
          .toNonIndexed()
          .translate(at.x, at.y + h / 2, at.z),
        'plain',
        '#d8c39a',
      ),
    );
    const f = mesh(flame, glow, g);
    f.position.set(at.x, at.y + h, at.z);
    flames.push(f);
    tops.push(at.x, at.y + h + 0.045, at.z);
  }
  tops.push(LANTERN.x, LANTERN.y, LANTERN.z);
  g.add(halos(tops));
  mesh(mergeGeometries(wax) as THREE.BufferGeometry, p.cloth, g).name = 'wax';
  const paper = mesh(
    new THREE.CylinderGeometry(0.245, 0.215, 0.58, 10, 1).translate(x, y - 0.02, z),
    new THREE.MeshBasicMaterial({ color: C('#ffa050').multiplyScalar(1.25), toneMapped: false }),
    g,
  );
  paper.name = 'lantern';
  mesh(
    mergeGeometries(beads) as THREE.BufferGeometry,
    new THREE.MeshBasicMaterial({ color: C('#ffb866'), toneMapped: false }),
    g,
  ).name = 'lenses';
  return {
    group: g,
    update(t) {
      flames.forEach((f, i) => {
        const n = Math.sin(t * 9 + i * 4) * 0.5 + Math.sin(t * 14.3 + i * 7) * 0.5;
        f.scale.set(1 - 0.08 * n, 1 + 0.16 * n, 1 - 0.08 * n);
        f.rotation.z = 0.08 * Math.sin(t * 3.1 + i * 2);
      });
    },
  };
}
