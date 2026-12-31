/**
 * The alien guitarist's robe for the races (docs/specs/drive-bike-racers.md). Asked 2026-12-30: "Give him
 * robe de chambre alien violette to red. Délavée." A long dressing gown of washed velvet, violet at the
 * shoulders and red at the hem, a satin shawl collar, a sash, bell sleeves, and skirts that stream back
 * over the bike.
 */

import * as THREE from 'three';
import {
  body,
  carve,
  egg,
  type P3,
  rod,
  type Solid,
  skinOf,
  smooth,
  V,
} from '@/components/dali/solids';
import type { Dressed } from '@/components/mothership/cowboy';
import { cloth, soft, strand } from './race-cloth';

const { PI } = Math;
const [VIOLET, MIDDLE, RED, PALE] = ['#6c4aa8', '#a8528e', '#c04a48', '#d9b4b4'].map(
  (c) => new THREE.Color(c),
);
const SATIN = new THREE.Color('#e3bfae');
const mix = new THREE.Color();
/** Its colour, washed out in clouds: `t` 0 at the shoulders, 1 at the hem. */
function washed(t: number, x: number, y: number, z: number) {
  const k = Math.min(1, Math.max(0, t + 0.22 * (soft(x * 7, y * 7, z * 7) - 0.5)));
  mix
    .copy(VIOLET)
    .lerp(MIDDLE, smooth(0.05, 0.5, k))
    .lerp(RED, smooth(0.45, 0.95, k));
  return mix.lerp(PALE, 0.1 + 0.42 * smooth(0.45, 0.8, soft(x * 16 + 9, y * 5, z * 16)));
}
const white = () => mix.set('#fff');

/** The body under it, on the chest's own joint. */
export const TRUNK: Solid = body([
  [egg([0, 0.28, 0], [0.2, 0.36, 0.135]), 0],
  [egg([0, 0.38, 0.01], [0.215, 0.17, 0.145]), 0.06],
  [rod([-0.21, 0.47, -0.01], [0.21, 0.47, -0.01], 0.075), 0.06],
]);
/** Half of how far it is open in front, so high up. */
const open = (y: number) => 0.012 + 0.3 * Math.max(0, y - 0.12) ** 1.15;
/** How long its skirts are behind the sash. */
const LONG = 1.36;

/** A place on the skirts: `u` round them from side to side, `v` from the sash to the hem. */
function flow(u: number, v: number, t: number) {
  const a = (u * 2 - 1) * 2.5;
  const k = Math.abs(a) / 2.5;
  const side = Math.sign(a) || 1;
  const e = smooth(0, 0.45, v);
  const w = smooth(0.06, 0.8, v);
  const x0 = 0.215 * Math.sin(a);
  const wide = 0.62 * k ** 0.9 * (0.55 + 0.6 * v);
  const x1 = side * (wide + 0.26 * smooth(0.45, 0.8, k) * (1 - smooth(0.2, 0.9, v)));
  const lift = 0.5 * smooth(0, 0.35, v) * (1 - k * 0.95) + 0.14 * v - 0.34 * k * k * e;
  const wave =
    0.075 * w * Math.sin(v * 10.5 - t * 9 + k * 1.6 + side * 0.5) +
    0.03 * w * Math.sin(u * 34 + v * 5 - t * 5) +
    0.012 * Math.sin(u * 60) * (1 - w);
  return V(
    x0 + (x1 - x0) * e + 0.05 * w * Math.sin(v * 8 - t * 7),
    0.13 + lift + wave,
    -0.165 * Math.cos(a) -
      LONG * v * (1 - 0.2 * k) +
      0.04 * w * Math.sin(u * 9 + 1) -
      0.1 * v * v * Math.abs(Math.sin(u * 13)),
  );
}

/** The same place while he stands: they hang down round his legs, open in front. */
function hang(u: number, v: number) {
  const a = (u * 2 - 1) * 2.5;
  const pleat = 1 + 0.07 * v * Math.sin(u * 50);
  return V(
    (0.215 + 0.13 * v) * pleat * Math.sin(a),
    0.13 - 0.84 * v,
    -(0.165 + 0.13 * v) * pleat * Math.cos(a),
  );
}

/** Puts it on somebody; gives back what the wind does to it, each frame, after they have moved.
 * Where he `stands` there is no wind. */
export function robe(d: Pick<Dressed, 'chest' | 'hips' | 'arms'>, fine: boolean, stands = false) {
  const h = fine ? 0.0095 : 0.0205;
  const velvet = cloth('#ffffff', 700);
  velvet.vertexColors = true;
  velvet.roughness = 0.85;
  const satin = cloth(`#${SATIN.getHexString()}`, 1100);
  const sash = cloth('#54337c', 900);
  const add = (to: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material) => {
    const o = new THREE.Mesh(geo, mat);
    o.castShadow = o.receiveShadow = true;
    to.add(o);
    return o;
  };

  // The chest, open down the front and round the neck.
  const thick = Math.max(0.007, h * 0.9);
  add(
    d.chest,
    skinOf(
      (x, y, z) => {
        const fold = 0.004 * Math.sin(y * 38 + x * 14 + Math.sin(x * 21));
        const shell = Math.abs(TRUNK(x, y, z) - 0.02 - fold) - thick;
        const gap = z > 0 ? open(y) - Math.abs(x) : 0.09 - Math.hypot(x, y - 0.63);
        return Math.max(carve(shell, Math.max(gap, y - 0.585), 0.006), -0.03 - y);
      },
      [-0.34, -0.06, -0.22],
      [0.34, 0.6, 0.22],
      h * 0.8,
      (x, y, z) => washed(0.18 * (1 - y / 0.5), x, y, z),
    ),
    velvet,
  );
  // A shawl collar along that opening and round behind.
  const front = (x: number, y: number) => {
    let z = 0.3;
    for (let i = 0; i < 60; i++) {
      const e = TRUNK(x, y, z) - 0.034;
      if (e < 0.0005) break;
      z -= e * 0.7;
    }
    return z;
  };
  const edge = [0.07, 0.16, 0.26, 0.36, 0.45, 0.52].map((y): P3 => {
    const x = open(y) + 0.012;
    return [x, y, front(x, y)];
  });
  edge.push([0.125, 0.575, 0.02], [0.09, 0.6, -0.055], [0, 0.605, -0.085]);
  const collar = strand(edge, [0.02, 0.026, 0.033, 0.036, 0.036, 0.034, 0.03, 0.03, 0.03], 40);
  add(
    d.chest,
    skinOf(
      (x, y, z) => collar(Math.abs(x), y, z),
      [-0.24, 0.03, -0.14],
      [0.24, 0.66, 0.24],
      h * 0.7,
      white,
    ),
    satin,
  );
  // The sash, and its knot on one hip.
  const knot = body([
    [egg([0.1, 0.03, 0.17], [0.036, 0.032, 0.03]), 0],
    [egg([0.135, 0.045, 0.16], [0.03, 0.02, 0.018]), 0.01],
  ]);
  add(
    d.chest,
    skinOf(
      (x, y, z) => {
        const band =
          Math.abs(TRUNK(x, 0.12 + (y - 0.03) * 0.3, z) - 0.037) - Math.max(0.009, thick);
        return Math.min(Math.max(band, Math.abs(y - 0.03) - 0.055), knot(x, y, z));
      },
      [-0.3, -0.05, -0.24],
      [0.3, 0.11, 0.24],
      h * 0.7,
      white,
    ),
    sash,
  );
  // Sleeves: straight to the elbow, then wide like a bell and blown back.
  d.arms.forEach((a, i) => {
    const s = i ? -1 : 1;
    const upper = rod([0, 0, 0], [0, -0.33, 0], 0.092, 0.1);
    add(
      a.group,
      skinOf(
        (x, y, z) => Math.abs(upper(x, y, z) - 0.004 * Math.sin(y * 55 + x * 12)) - thick,
        [-0.13, -0.46, -0.13],
        [0.13, 0.13, 0.13],
        h * 0.85,
        (x, y, z) => washed(0.1 - y * 0.55, x + s, y, z),
      ),
      velvet,
    );
    add(
      a.low,
      skinOf(
        (x, y, z) => {
          const t = Math.max(0, -y) / 0.27;
          const back = z + 0.075 * t * t;
          const pleat = 1 + 0.06 * t * Math.sin(5 * Math.atan2(back, x) + s);
          const bell =
            Math.hypot(x + 0.008 * Math.sin(y * 30), back) * pleat - 0.09 - 0.085 * t * t;
          const wall = y > 0 ? Math.hypot(x, y, z) - 0.09 : bell;
          return Math.max(Math.abs(wall) - thick, -0.225 - y);
        },
        [-0.23, -0.24, -0.31],
        [0.23, 0.11, 0.17],
        h * 0.85,
        (x, y, z) => washed(0.32 - y * 2.2, x + s, y, z),
      ),
      velvet,
    );
  });

  // The skirts: one long sheet from the sash, with a satin edge.
  const [rows, cells] = fine ? [72, 64] : [30, 26];
  const n = (rows + 1) * (cells + 1);
  const [at, colour] = [new Float32Array(n * 3), new Float32Array(n * 3)];
  const index: number[] = [];
  const blow = (t: number) => {
    for (let i = 0; i <= rows; i++)
      for (let j = 0; j <= cells; j++)
        (stands ? hang(j / cells, i / rows) : flow(j / cells, i / rows, t)).toArray(
          at,
          (i * (cells + 1) + j) * 3,
        );
  };
  blow(0);
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= cells; j++) {
      const o = i * (cells + 1) + j;
      const hem = Math.min(j / cells, 1 - j / cells) < 0.03 || i / rows > 0.968;
      const c = hem
        ? SATIN
        : washed(0.2 + 0.85 * (i / rows), (j / cells) * 4.2, (i / rows) * 2.4, 0);
      c.toArray(colour, o * 3);
      if (i < rows && j < cells)
        index.push(o, o + 1, o + cells + 1, o + 1, o + cells + 2, o + cells + 1);
    }
  const sheet = new THREE.BufferGeometry();
  // Blown anew each frame, so the page keeps its copy (components/space/spare.ts).
  const moving = (a: Float32Array) =>
    new THREE.BufferAttribute(a, 3).setUsage(THREE.DynamicDrawUsage);
  sheet.setAttribute('position', moving(at));
  sheet.setAttribute('normal', moving(new Float32Array(n * 3)));
  sheet.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  sheet.setIndex(index);
  sheet.computeVertexNormals();
  const skirts = add(d.hips, sheet, velvet);
  skirts.name = 'robe skirts';
  // It never keeps still, so nobody measures it.
  skirts.frustumCulled = false;
  return (t: number) => {
    skirts.rotation.x = -d.hips.rotation.x;
    blow(t);
    sheet.attributes.position.needsUpdate = true;
    sheet.computeVertexNormals();
  };
}

/**
 * A welder's goggles: two deep round cups in brass, dark green glass, a leather strap round the back of a
 * head `wide` to each side and `deep` behind the glass. Middle of the bridge at 0, looking along +z.
 */
export function weldersGoggles(
  env: THREE.Texture | null,
  fine: boolean,
  { apart = 0.0435, wide = 0.094, deep = 0.186 } = {},
) {
  const g = new THREE.Group();
  const metal = (color: string, roughness = 0.32) =>
    new THREE.MeshStandardMaterial({
      color,
      metalness: 0.92,
      roughness,
      envMap: env,
      side: THREE.DoubleSide,
    });
  const [brass, steel] = [metal('#b5854a'), metal('#6e655c', 0.42)];
  const leather = cloth('#4a2c1a', 900);
  const glass = new THREE.MeshPhysicalMaterial({
    color: '#1d3a26',
    roughness: 0.04,
    clearcoat: 1,
    envMap: env,
    envMapIntensity: 1.8,
    transparent: true,
    opacity: 0.66,
  });
  const put = (geo: THREE.BufferGeometry, m: THREE.Material, to: THREE.Object3D) => {
    const o = new THREE.Mesh(geo, m);
    o.castShadow = !m.transparent;
    to.add(o);
    return o;
  };
  const R = 0.0385;
  const turned = (line: [number, number][]) =>
    new THREE.LatheGeometry(
      line.map(([r, z]) => new THREE.Vector2(r, z)),
      fine ? 40 : 18,
    ).rotateX(PI / 2);
  for (const s of [1, -1]) {
    const cup = new THREE.Group();
    cup.position.x = s * apart;
    cup.rotation.y = s * 0.24;
    g.add(cup);
    put(
      turned([
        [R + 0.004, -0.034],
        [R + 0.006, -0.024],
        [R + 0.001, -0.016],
      ]),
      leather,
      cup,
    );
    put(
      turned([
        [R, -0.018],
        [R, 0.008],
        [R + 0.004, 0.01],
        [R + 0.005, 0.021],
        [R + 0.001, 0.025],
        [R - 0.006, 0.024],
        [R - 0.007, 0.014],
      ]),
      brass,
      cup,
    );
    // The milled edge you turn the glass by, and its screws.
    for (let i = 0; fine && i < 28; i++) {
      const a = (i / 28) * PI * 2;
      const k = put(new THREE.BoxGeometry(0.0032, 0.0028, 0.0095), brass, cup);
      k.position.set(Math.cos(a) * (R + 0.005), Math.sin(a) * (R + 0.005), 0.0155);
      k.rotation.z = a;
    }
    for (let i = 0; fine && i < 5; i++) {
      const a = (i / 5) * PI * 2 + 0.3;
      const k = put(new THREE.SphereGeometry(0.0026, 8, 6), steel, cup);
      k.position.set(Math.cos(a) * R, Math.sin(a) * R, -0.006);
    }
    const pane = put(
      new THREE.SphereGeometry(0.075, fine ? 32 : 16, 6, 0, PI * 2, 0, 0.44).rotateX(PI / 2),
      glass,
      cup,
    );
    pane.position.z = -0.053;
    pane.renderOrder = 4;
  }
  put(new THREE.CapsuleGeometry(0.0045, 0.012, 4, 8).rotateZ(PI / 2), brass, g).position.set(
    0,
    0.004,
    0.006,
  );
  // The strap goes round under his hair.
  const line = new THREE.CatmullRomCurve3(
    Array.from({ length: 41 }, (_, i) => {
      const a = 0.62 + (i / 40) * (2 * PI - 1.24);
      const up = 0.006 + 0.012 * smooth(0, 1, 1 - Math.abs(i / 20 - 1));
      return V(Math.sin(a) * wide, up, (deep / 2) * (Math.cos(a) - 0.95));
    }),
  );
  const [at, index]: number[][] = [[], []];
  const n = fine ? 60 : 28;
  for (let i = 0; i <= n; i++) {
    const p = line.getPoint(i / n);
    at.push(p.x, p.y - 0.009, p.z, p.x, p.y + 0.009, p.z);
    const o = i * 2;
    if (i < n) index.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
  }
  const strap = new THREE.BufferGeometry();
  strap.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  strap.setIndex(index);
  strap.computeVertexNormals();
  put(strap, leather, g);
  return g;
}
