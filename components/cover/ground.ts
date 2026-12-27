/**
 * The rocks you hide behind on the way up to the radio tower, and the shacks of the Robot Mafia
 * (docs/specs/drive-radio-tower.md). What a shot can hit is in lib/art/cover-ground.ts, and every
 * wall here stands exactly where a box of it does.
 */

import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { halos, type Shade } from '@/components/space/copper';
import { AIR, inAir } from '@/components/space/mars-air';
import { fires } from '@/components/space/mars-fire';
import { chance } from '@/components/space/mars-land';
import { marsRock } from '@/components/space/mars-rock';
import {
  clothOf,
  crate,
  type Smoke,
  sheetSkin,
  smokes,
  TownForge,
  V,
} from '@/components/space/town-kit';
import {
  ahead,
  FRONT,
  floorAt,
  GROUND,
  leftOf,
  PARAPET,
  type Rock,
  SHACK,
  type Shack,
  WALL,
} from '@/lib/art/cover-ground';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { noise, peakHeight } from '@/lib/art/radio-tower';
import { SIZE } from '@/lib/art/tower-fight';

/** Whether the low sun gets here past the mountain, 0 to 1: `x`, `z` in metres from its middle. */
export function sunAt(x: number, y: number, z: number): number {
  const [sx, sy, sz] = MARS_LIGHT;
  const flat = Math.hypot(sx, sz);
  let sun = 1;
  for (let s = 6; s < 420 && sun > 0; s *= 1.35) {
    const over = peakHeight(x + (sx / flat) * s, z + (sz / flat) * s).y - (y + 1 + (sy / flat) * s);
    if (over > 0) sun = Math.min(sun, Math.max(0, 1 - over / (1 + s * 0.05)));
  }
  return sun;
}

/* ── Rocks ─────────────────────────────────────────────────── */

/** One boulder, `x`, `y`, `z` half its size: a ball with its sides knocked flat, their edges worn. */
function boulder(size: [number, number, number], seed: number): THREE.BufferGeometry {
  const c = chance(seed * 131 + 17);
  const cuts = Array.from({ length: 13 }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / 13;
    const a = i * 2.4 + c() * 1.3;
    const q = Math.sqrt(1 - y * y);
    return { n: V(Math.cos(a) * q, y, Math.sin(a) * q), h: 0.66 + 0.3 * c() };
  });
  const ball = new THREE.IcosahedronGeometry(1, 26);
  ball.deleteAttribute('normal');
  ball.deleteAttribute('uv');
  const g = mergeVertices(ball, 1e-4);
  const p = g.attributes.position as THREE.BufferAttribute;
  const v = V(0, 0, 0);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    // The nearest cut decides; where two are as near, the edge between them is rounded.
    let k = 0;
    for (const { n, h } of cuts) k += Math.max(0, v.dot(n) / h) ** 46;
    let far = k ** (-1 / 46);
    const at = v.clone().multiplyScalar(3 + seed);
    far += 0.07 * (noise(at.x * 0.9 + at.y * 0.5, at.z * 0.9 - at.y * 0.4) - 0.5);
    far += 0.028 * (noise(at.x * 3.1 + at.y * 1.7, at.z * 3.1 - at.y * 2.3) - 0.5);
    v.multiplyScalar(far);
    p.setXYZ(i, v.x * size[0], v.y * size[1], v.z * size[2]);
  }
  return g;
}

/** A heap of boulders that fell from the wall above, as wide and as high as what it hides. */
function rockGeo(r: Rock, seed: number): THREE.BufferGeometry {
  const c = chance(seed * 57 + 3);
  const way = seed % 2 ? 1 : -1;
  const { half: w, high: h, deep: d } = r;
  // Where each lies, how big, and how it is turned: two that carry the cover, the rest at their feet.
  const heap: [x: number, y: number, z: number, s: [number, number, number], turn: number][] = [
    [-0.14 * w * way, h * 0.3, 0, [w * 1.12, h * 1.02, d * 1.5], 0.06],
    [0.82 * w * way, h * 0.22, -0.16, [w * 0.52, h * 0.78, d * 1.2], -0.5],
    [1.36 * w * way, h * 0.02, 0.3, [w * 0.3, h * 0.36, d * 0.7], 0.9],
    [-1.2 * w * way, 0, -0.34, [w * 0.36, h * 0.3, d * 0.8], 2.1],
    [0.25 * w * way, -0.02, -0.78, [w * 0.24, h * 0.2, d * 0.45], 1.2],
  ];
  const lit = sunAt(r.at[0] * SIZE, (r.y + r.high) * SIZE, r.at[1] * SIZE);
  const all = heap.map(([x, y, z, s, turn], i) => {
    const g = boulder(s, seed * 7 + i);
    g.rotateZ((c() - 0.5) * 0.16)
      .rotateY(turn + (c() - 0.5) * 0.3)
      .translate(x, y, z);
    const p = g.attributes.position as THREE.BufferAttribute;
    const uv = new Float32Array(p.count * 2);
    const bake = new Float32Array(p.count * 4);
    for (let j = 0; j < p.count; j++) {
      uv.set([0.5, 0], j * 2);
      bake.set([Math.min(1, 0.35 + 0.65 * Math.max(0, p.getY(j) / h)), lit, 0, 0], j * 4);
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setAttribute('aBake', new THREE.BufferAttribute(bake, 4));
    g.computeVertexNormals();
    return g;
  });
  return mergeGeometries(all);
}

/** All the rocks, and small stones lying at their feet. In the fight's metres. */
export function rocks(): THREE.Group {
  const group = new THREE.Group();
  const skin = marsRock(0x9a5c38);
  const stand = GROUND.rocks.filter((r) => r.was === 'rock');
  stand.forEach((r, i) => {
    const m = new THREE.Mesh(rockGeo(r, i + 1), skin);
    m.position.set(r.at[0], r.y, r.at[1]);
    m.rotation.y = r.yaw;
    m.castShadow = m.receiveShadow = true;
    group.add(m);
  });
  const pebble = new THREE.IcosahedronGeometry(1, 2);
  const p = pebble.attributes.position as THREE.BufferAttribute;
  const v = V(0, 0, 0);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    v.multiplyScalar(0.78 + 0.44 * noise(v.x * 2 + 5, v.y * 2 + v.z * 1.3));
    p.setXYZ(i, v.x, v.y * 0.7, v.z);
  }
  pebble.computeVertexNormals();
  const n = stand.length * 9;
  const bake = new Float32Array(p.count * 4).fill(0);
  for (let i = 0; i < p.count; i++) bake.set([0.8, 0.5, 0, 0], i * 4);
  pebble.setAttribute('aBake', new THREE.BufferAttribute(bake, 4));
  const stones = new THREE.InstancedMesh(pebble, skin, n);
  const m = new THREE.Matrix4();
  stand.forEach((r, i) => {
    const c = chance(i * 71 + 5);
    const [f, l] = [ahead(r.yaw), leftOf(r.yaw)];
    for (let j = 0; j < 9; j++) {
      const a = c() * Math.PI * 2;
      const [u, w] = [
        Math.cos(a) * (r.half + 0.15 + c() * 0.7),
        Math.sin(a) * (r.deep + 0.1 + c() * 0.6),
      ];
      const at: [number, number] = [r.at[0] + l[0] * u + f[0] * w, r.at[1] + l[1] * u + f[1] * w];
      const s = 0.04 + 0.26 * c() ** 4;
      m.compose(
        V(at[0], floorAt(at) + s * 0.2, at[1]),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(c() * 6, c() * 6, c() * 6)),
        V(s, s, s),
      );
      stones.setMatrixAt(i * 9 + j, m);
    }
  });
  stones.castShadow = stones.receiveShadow = true;
  group.add(stones);
  return group;
}

/* ── Shacks ────────────────────────────────────────────────── */

/** The tower's own cream paint, its rust, its iron: they build with what they mend themselves with. */
const CREAM = ['#cdbb9a', '#bfa984', '#d6c6a6'];
const RUST = ['#8a4a2c', '#6f3a24', '#a05a34', '#7c4a34'];
const IRON = '#2a1a13';
const RED = '#ff3a1c';

const pick = (c: () => number, a: readonly string[]) => a[Math.floor(c() * a.length)];

/** One shack in metres, its front's middle at the origin, +z up the path, +x to the path's outer side. */
function shack(f: TownForge, k: Shack, smoke: Smoke[], seed: number) {
  const c = chance(seed * 97 + 13);
  const S = SIZE;
  const inner = -Math.sign(k.out);
  const [half, long, high] = [SHACK.half * S, SHACK.long * S, SHACK.high * S];
  const x = (u: number) => u * S * inner;
  /** Sheets of whatever was found, nailed over each other, `out` -1 looking down the path. */
  const wall = (u0: number, u1: number, y0: number, y1: number, z: number, cream: number) => {
    let u = u0;
    while (u < u1 - 0.05) {
      const w = Math.min(u1 - u, 0.5 + 0.5 * c());
      const next = u1 - u - w < 0.25 ? u1 : u + w;
      const mid = (u + next) / 2;
      const wide = (next - u) * S;
      f.at(x(mid), 0, z, Math.PI / 2, () =>
        f.dyed(c() < cream ? pick(c, CREAM) : pick(c, RUST), () => {
          const lift = 0.02 + 0.05 * c();
          if (c() < 0.62) f.sheet(wide + 0.06, (y1 - y0) * S, [lift, y0 * S, 0], 'copper', 0.3);
          else
            f.box([0.06, (y1 - y0) * S, wide + 0.04], [lift, y0 * S, 0], 'copper', { plate: 1.3 });
        }),
      );
      u = next;
    }
  };
  for (const [u0, u1, y0, y1] of FRONT) wall(u0, u1, y0, y1, 0, k.was === 'cabin' ? 0.7 : 0.35);
  // What it was: the crew's cabin had a stripe and a number; the relay hut its small dish.
  const beam = (a: THREE.Vector3, b: THREE.Vector3, r: number) => f.bar(a, b, r, 'iron');
  // The frame, crooked, and the lifted flap of the window with the stick that holds it.
  for (const u of [-1.8, -0.1, 0.75, 1.8])
    beam(V(x(u), -1, -0.02), V(x(u) + 0.05, high + 0.1, -0.02 + 0.06 * c()), 0.075);
  beam(V(x(-1.85), high, 0), V(x(1.85), high + 0.08, 0), 0.08);
  beam(V(x(-1.45), 1.2 * S, -0.05), V(x(-0.05), 1.2 * S, -0.05), 0.07);
  const flap = V(x(-0.75), 2.5 * S, -0.06);
  f.at(flap.x, flap.y, flap.z, Math.PI / 2, () =>
    f.at(0, 0, 0, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), 1.15), () =>
      f.dyed(pick(c, CREAM), () => f.sheet(1.36 * S, 0.95, [0, -0.95, 0], 'copper', 0.26)),
    ),
  );
  beam(V(x(-1.3), 1.24 * S, -0.06), V(x(-1.32), 2.32 * S, -0.8), 0.025);
  // Far side and half of the back, so the light comes in from behind.
  f.at(x(-1.8), 0, long / 2, 0, () =>
    f.dyed(pick(c, RUST), () => f.sheet(long, high + 1, [0, -1, 0], 'copper', 0.34)),
  );
  wall(-1.8, 0.2, -1, SHACK.high, long, 0.4);
  // The roof: sheets laid down the slope, stones on them, the plates along its edge.
  f.at(
    0,
    high + 0.06,
    long / 2,
    new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.03, 0, 0)),
    () => {
      for (let i = 0; i < 4; i++)
        f.dyed(i === 2 ? pick(c, CREAM) : pick(c, RUST), () =>
          f.box(
            [half / 2 + 0.1, 0.09, long + 0.7 + 0.3 * c()],
            [-half * 0.75 + (i * half) / 2, 0.02 * (i % 2), 0],
            'copper',
            { plate: 1.7 },
          ),
        );
    },
  );
  const top = (SHACK.high + SHACK.roof) * S;
  let u = PARAPET[0];
  while (u < PARAPET[1] - 0.02) {
    const w = Math.min(0.36 + 0.3 * c(), PARAPET[1] - u);
    const tall = SHACK.rail * S * (0.93 + 0.14 * c());
    f.at(x(u + w / 2), top, 0, Math.PI / 2, () =>
      f.dyed(c() < 0.5 ? pick(c, CREAM) : pick(c, RUST), () =>
        f.box([0.07, tall, w * S + 0.05], [0.02 + 0.05 * c(), 0, 0], 'copper', { plate: 1.1 }),
      ),
    );
    u += w;
  }
  // The red lamp they hang wherever they live, over the door; and one warm one inside.
  beam(V(x(1.25), 2.55 * S, -0.05), V(x(1.25), 2.62 * S, -0.7), 0.035);
  f.box([0.2, 0.3, 0.2], [x(1.25), 2.38 * S, -0.7], 'neon');
  f.lamp(x(1.25), 2.4 * S, -0.75, 6, 1.5, 2.6);
  f.box([0.5, 0.08, 0.1], [x(-0.7), 2.2 * S, long * 0.7], 'window');
  f.lamp(x(-0.6), 1.9 * S, long * 0.6, 7, 1.3, 0);
  // A door cloth pushed aside, an awning of old sail, washing no robot needs.
  f.cloth(V(x(0.82), 2.46 * S, 0.06), V(x(1.1), 2.46 * S, 0.1), 2.2 * S, 'linen', seed, 0.6);
  const post = V(x(1.95), 0, -2.3);
  beam(V(post.x, -1, post.z), V(post.x + 0.1, 2.3 * S, post.z), 0.06);
  beam(V(x(0.42), -1, -2.5), V(x(0.4), 2.15 * S, -2.5), 0.05);
  f.sail(
    [
      V(x(0.1), high - 0.1, -0.1),
      V(x(1.8), high - 0.05, -0.1),
      V(post.x + 0.1, 2.3 * S, post.z),
      V(x(0.4), 2.15 * S, -2.5),
    ],
    0.3,
    'faded',
    { loose: 0.6 },
  );
  // Aerials: they still listen.
  for (const [a, h, z] of [
    [-1.2, 4.6, 0.7],
    [-0.3, 3.1, 0.86],
    [1.1, 2.2, 0.55],
  ]) {
    const foot = V(x(a), top - 0.1, z * long);
    const tip = foot.clone().add(V(0.35 * inner, h, 0.2));
    beam(foot, tip, 0.03);
    for (const j of [0.55, 0.72, 0.88]) {
      const m = foot.clone().lerp(tip, j);
      beam(
        m.clone().add(V(-0.7 * (1.2 - j), 0, 0)),
        m.clone().add(V(0.7 * (1.2 - j), 0.03, 0)),
        0.014,
      );
    }
  }
  if (k.was === 'relay') {
    // Its little dish, off its foot, leaning on the back of the roof.
    const dish = new THREE.SphereGeometry(1.5, 28, 9, 0, Math.PI * 2, 0, 0.72);
    dish
      .translate(0, -1.5, 0)
      .rotateX(2.1)
      .translate(x(0.5), top + 1.1, long * 0.74);
    f.dyed(CREAM[0], () => f.add(dish, 'copper'));
    const back = dish.clone();
    const idx = back.index as THREE.BufferAttribute;
    for (let i = 0; i < idx.count; i += 3) {
      const a = idx.getX(i);
      idx.setX(i, idx.getX(i + 1));
      idx.setX(i + 1, a);
    }
    back.computeVertexNormals();
    f.dyed(RUST[1], () => f.add(back, 'copper'));
  } else {
    // The stripe of the crew's cabins.
    f.box([0.5 * S, 0.22, 0.03], [x(0.35), 1.55 * S, -0.13], 'iron');
  }
  // A stove pipe, and what they burn and keep.
  const pipe = V(x(-1.55), top, long * 0.45);
  f.bar(pipe.clone().add(V(0, -0.4, 0)), pipe.clone().add(V(0, 1.7, 0)), 0.13, 'iron');
  smoke.push({ at: f.where(pipe.x, pipe.y + 1.75, pipe.z), wide: 0.4, high: 12 });
  crate(f, x(-1.15), -0.75, 0.8, 0.4);
  crate(f, x(-1.62), -0.7, 0.62, -0.2);
  f.shaft([0.3, 0.3, 0.95], [x(0.3), 0, -0.55], 'copper', { seg: 14, plate: 0.8 });
  f.shaft([0.3, 0.3, 0.9], [x(0.42), 0, -1.25], 'burnt', { seg: 14, plate: 0.8 });
  // Where the ground falls away it stands on legs.
  if (k.out > 0) {
    for (const [a, z] of [
      [-1.75, 0.1],
      [-1.75, long - 0.1],
      [0.2, long - 0.1],
    ]) {
      const foot = V(x(a) - inner * 0.6, -9, z);
      beam(V(x(a), 0, z), foot, 0.14);
      beam(V(x(a) + inner * 1.4, -0.1, z), foot.clone().lerp(V(x(a), 0, z), 0.45), 0.08);
    }
    beam(V(x(-2.1), -4.2, 0.1), V(x(-1.8), -0.4, long), 0.07);
    beam(V(x(-2.1), -4.2, long), V(x(-1.8), -0.4, 0.1), 0.07);
  }
  // Its floor.
  f.dyed(IRON, () => f.box([half * 2, 0.12, long], [0, -0.1, long / 2], 'copper', { plate: 0.8 }));
}

/* ── What somebody built, and reels ────────────────────────── */

/** The gang's sign: a hood with two round eyes, cut from a plate. Its foot at y, `s` half its size. */
function sign(f: TownForge, x: number, y: number, z: number, s: number) {
  f.at(x, y, z, Math.PI / 2, () => {
    f.dyed('#7a2418', () =>
      f.cut(
        [
          [-0.8 * s, 0],
          [-0.92 * s, 0.9 * s],
          [-0.55 * s, 1.7 * s],
          [0.05 * s, 2.1 * s],
          [0.6 * s, 1.65 * s],
          [0.92 * s, 0.9 * s],
          [0.8 * s, 0],
        ],
        0.04,
        0,
        'copper',
      ),
    );
    const flat = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI / 2);
    for (const e of [-1, 1])
      f.at(0.05, 0.95 * s, e * 0.38 * s, flat, () => {
        f.shaft([0.27 * s, 0.27 * s, 0.05], [0, -0.03, 0], 'iron', { seg: 18 });
        f.shaft([0.17 * s, 0.17 * s, 0.03], [0, -0.05, 0], 'neon', { seg: 16 });
        f.shaft([0.17 * s, 0.17 * s, 0.03], [0, 0.02, 0], 'neon', { seg: 16 });
      });
  });
}

/** A wall or a barricade of theirs, its middle at the origin, +z up the path. In metres. */
function barricade(f: TownForge, r: Rock, seed: number) {
  const c = chance(seed * 83 + 29);
  const [half, high] = [r.half * SIZE, r.high * SIZE];
  const wall = r.high === WALL;
  const beam = (a: THREE.Vector3, b: THREE.Vector3, w: number) => f.bar(a, b, w, 'iron', 6);
  // Posts driven in crooked, a rail along them, and a prop up the path from each end.
  for (const u of [-0.96, -0.1, 0.96]) {
    const top = high * (1.03 + 0.1 * c());
    beam(V(u * half, -0.8, 0), V(u * half + 0.12 * (c() - 0.5), top, 0.06 * (c() - 0.5)), 0.085);
  }
  for (const y of wall ? [0.24, 0.62, 0.95] : [0.3, 0.88])
    beam(V(-half, y * high, 0.09), V(half, (y + 0.03 * (c() - 0.5)) * high, 0.09), 0.055);
  if (wall)
    for (const u of [-0.9, 0.9])
      beam(V(u * half, high * 0.72, 0.1), V(u * half, -0.4, 0.62 * SIZE), 0.06);
  // Plates nailed over each other on both sides, no two alike, their tops never in one line.
  for (const face of [-1, 1]) {
    let u = -half;
    while (u < half - 0.05) {
      const w = Math.min(half - u, (wall ? 0.6 : 0.5) + 0.55 * c());
      const next = half - u - w < 0.3 ? half : u + w;
      const wide = next - u + 0.08;
      const tall = high * (0.97 + 0.12 * c()) + 0.4;
      const lean = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, (c() - 0.5) * 0.07));
      f.at((u + next) / 2, -0.4, face * (0.1 + 0.05 * c()), lean, () =>
        f.at(0, 0, 0, Math.PI / 2, () =>
          f.dyed(pick(c, c() < 0.4 ? CREAM : RUST), () => {
            if (c() < 0.55) f.sheet(wide, tall, [0, 0, 0], 'copper', 0.28);
            else f.box([0.05, tall, wide], [0, 0, 0], 'copper', { plate: 0.9 });
          }),
        ),
      );
      // A patch over the worst hole.
      if (c() < 0.7)
        f.at((u + next) / 2, high * (0.2 + 0.5 * c()), face * 0.2, (c() - 0.5) * 0.1, () =>
          f.dyed(pick(c, RUST), () =>
            f.box([wide * 0.6, 0.4 + 0.3 * c(), 0.04], [0, 0, 0], 'copper'),
          ),
        );
      u = next;
    }
  }
  if (wall) {
    sign(f, 0.1, high * 0.42, -0.27, 0.42);
    f.cloth(
      V(half * 0.25, high * 1.02, 0.24),
      V(half * 0.95, high, 0.26),
      high * 0.6,
      'faded',
      seed,
      0.7,
    );
    // Barbed and bent, along the top.
    for (let i = 0; i < 7; i++) {
      const x = -half + ((i + 0.5) / 7) * half * 2;
      beam(
        V(x, high, 0),
        V(x + 0.3 * (c() - 0.5), high + 0.25 + 0.4 * c(), 0.3 * (c() - 0.6)),
        0.03,
      );
    }
  } else {
    // Sacks of sand along its foot, and what stood about.
    for (let i = 0; i < 5; i++)
      f.dyed(pick(c, ['#a8845a', '#94714a', '#b59366']), () =>
        f.add(
          new THREE.SphereGeometry(1, 14, 10)
            .scale(0.36, 0.17, 0.22)
            .rotateY((c() - 0.5) * 0.5)
            .translate(-half * 0.8 + i * half * 0.42, 0.1, -0.42 - 0.06 * c()),
          'sand',
        ),
      );
    const s = seed % 2 ? 1 : -1;
    crate(f, s * (half + 0.42), 0.1, 0.66, 0.3 + c());
    f.dyed(RUST[1], () =>
      f.shaft([0.29, 0.29, 0.88], [-s * (half + 0.4), -0.02, 0.12], 'copper', {
        seg: 16,
        plate: 0.8,
      }),
    );
  }
}

/** What the Robot Mafia nailed together to hide behind, and in the yard the reels of the tower's
 * cable, lying on their rims: in metres from the mountain's middle. */
export function barricades(): THREE.Group {
  const f = new TownForge(
    { sand: CREAM[0], copper: RUST[0], burnt: '#54301f', iron: IRON },
    { neon: [RED, 2.2], window: ['#f09a3e', 1.3], deep: ['#8a4517', 0.9] },
  );
  const across = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -Math.PI / 2);
  GROUND.rocks.forEach((r, i) => {
    if (r.was === 'scrap')
      f.at(r.at[0] * SIZE, r.y * SIZE, r.at[1] * SIZE, r.yaw, () => barricade(f, r, i + 1));
    if (r.was !== 'reel') return;
    const c = chance(i * 53 + 7);
    const [big, half] = [(r.high / 2) * SIZE, r.half * SIZE];
    f.at(r.at[0] * SIZE, r.y * SIZE + big, r.at[1] * SIZE, r.yaw, () =>
      f.at(0, 0, 0, across, () => {
        // Two worn discs with an iron rim and a hub, and the cable wound between them.
        for (const s of [-1, 1]) {
          const y = s * (half - 0.07);
          f.dyed(pick(c, s > 0 ? CREAM : RUST), () =>
            f.shaft([big, big, 0.14], [0, y - 0.07, 0], 'copper', { seg: 30, plate: 0.7 }),
          );
          f.hoop(big, 0.045, y, 'iron', 0, Math.PI * 2, 34);
          f.shaft([0.2, 0.2, 0.1], [0, s > 0 ? half : -half - 0.1, 0], 'iron', { seg: 14 });
          for (let k = 0; k < 6; k++) {
            const a = (k / 6) * Math.PI * 2;
            const o = V(Math.cos(a), 0, Math.sin(a));
            f.bar(
              o
                .clone()
                .multiplyScalar(0.2)
                .setY(y + s * 0.09),
              o
                .clone()
                .multiplyScalar(big * 0.94)
                .setY(y + s * 0.09),
              0.03,
              'iron',
            );
          }
        }
        const core = big * 0.8;
        f.shaft([core, core, half * 2 - 0.2], [0, -half + 0.1, 0], 'burnt', { seg: 26 });
        const turns = Math.floor((half * 2 - 0.3) / 0.13);
        for (let k = 0; k < turns; k++)
          f.hoop(
            core + 0.03 * c(),
            0.066,
            -half + 0.2 + k * 0.13,
            k % 5 === 2 ? 'copper' : 'iron',
            0,
            Math.PI * 2,
            26,
          );
      }),
    );
  });
  const sun = V(...MARS_LIGHT);
  const works = f.finish(sun, [], f.spills, sheetSkin('stray', '1.0, 0.42, 0.14'));
  works.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.castShadow = o.receiveShadow = !o.userData.light;
    const m = o.material as THREE.Material;
    if (!m.userData.air) inAir(m, { key: 'stray-light' });
  });
  const g = new THREE.Group();
  g.add(works, clothOf(f));
  return g;
}

/** All the shacks, in metres from the mountain's middle, up from the desert. */
export function shacks(): THREE.Group {
  const group = new THREE.Group();
  GROUND.shacks.forEach((k, i) => {
    const f = new TownForge(
      { sand: CREAM[0], copper: RUST[0], burnt: '#54301f', iron: IRON },
      { neon: [RED, 2.2], window: ['#f09a3e', 1.3], deep: ['#8a4517', 0.9] },
    );
    const smoke: Smoke[] = [];
    shack(f, k, smoke, i + 2);
    const sun = V(...MARS_LIGHT).applyAxisAngle(V(0, 1, 0), -k.yaw);
    const shades: Shade[] = [];
    // In the mountain's own shade the sun is only a little light from the sky.
    const lit = sunAt(k.at[0] * SIZE, (k.y + 2) * SIZE, k.at[1] * SIZE);
    if (lit < 0.5) sun.multiplyScalar(0.5 + lit);
    const works = f.finish(sun, shades, f.spills, sheetSkin('stray', '1.0, 0.42, 0.14'));
    works.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.castShadow = o.receiveShadow = !o.userData.light;
      const m = o.material as THREE.Material;
      if (!m.userData.air) inAir(m, { key: 'stray-light' });
    });
    const g = new THREE.Group();
    g.add(
      works,
      clothOf(f),
      halos(f.spills, AIR.uAirT, RED),
      fires(f.burning),
      smokes(smoke, '#5a4038', '#8a5a3c', 0.34),
    );
    g.position.set(k.at[0] * SIZE, k.y * SIZE, k.at[1] * SIZE);
    g.rotation.y = k.yaw;
    group.add(g);
  });
  return group;
}
