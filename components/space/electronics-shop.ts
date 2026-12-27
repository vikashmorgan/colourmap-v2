/**
 * Dead Air, the electronics shop of the Rebel town (docs/specs/drive-towns.md, "Dead Air"; asked
 * 2026-12-27: "a shop with old TVs … fans from broken airplanes. Cameras, camera heads, robot heads,
 * robot arms … a specific soul … a bit of a saloon vibe with a pancarte outside").
 *
 * It was the middle of a big plane. Its side was cut open toward the street, and the piece that was
 * cut out is the porch roof. Everything in it was thrown away once, and here it still looks at you.
 */

import * as THREE from 'three';
import { REBEL_TOWN } from '@/lib/art/faction-towns';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { carpet, type Design } from './carpets';
import { AIR, AIR_GLSL, inAir } from './mars-air';
import { inTvLight, oldTv, plain, Screens, TV_BLUE, tvWall } from './old-tvs';
import { body, engine, LINING, PAINTED, pane, STEEL, skin, steel } from './plane-parts';
import {
  type CameraSpot,
  cameras,
  type FanSpot,
  fans,
  propeller,
  putSpare,
  type Spare,
  spareArm,
  spareHead,
  word,
} from './shop-things';
import { later } from './slices';
import { HALF, pools, type Smoke, sheetSkin, TAU, TownForge, V } from './town-kit';

/** How wide it is along the street, how far back it goes, and how far its porch comes out (m). */
export const SHOP = { wide: 14, deep: 9.7, porch: 3 } as const;
/** The body of the plane: how round it is, and where its middle lies behind the front. */
const HULL = { r: 5.6, x: -4, y: 2.9, half: 6.85 } as const;
/** How high the cut in its side is. */
const CUT = 6.8;
/** From farther than this nobody sees what is on the shelves (m). */
const FAR = 70;
/** The televisions stand left of the door as you come in, the counter right of it. */
const DOOR = 1.75;
/** How far back the shelf behind the counter stands. */
const SHELF = -8.05;
/** How fast the great fan turns: slowly, in what is left of the wind. */
const FAN_SPEED = 0.45;
const TIN = { sand: '#cfc6b8', copper: '#9c5a34', burnt: '#5d3a28', iron: '#2c1d15' } as const;
const LIGHT = {
  neon: ['#ff9440', 1.7],
  window: ['#f09a3e', 1.05],
  deep: ['#8a4517', 0.9],
} as { neon: [string, number]; window: [string, number]; deep: [string, number] };

const about = (axis: 'x' | 'z', a: number) =>
  new THREE.Quaternion().setFromAxisAngle(axis === 'x' ? V(1, 0, 0) : V(0, 0, 1), a);

/** The back of the hull at a height, inside. */
const back = (y: number) => HULL.x - Math.sqrt(Math.max(0, HULL.r ** 2 - (y - HULL.y) ** 2));

/**
 * Builds the shop round 0, 0, 0: the middle of its front, on the ground, with the street toward +x.
 * What moves in it, and its screens, go to `f.alive`.
 */
export function electronicsShop(f: TownForge, smoke: Smoke[]) {
  const o = f.where(0, 0, 0);
  const x = f.where(1, 0, 0).sub(o);
  const here = (g: TownForge, build: () => void) =>
    g.at(o.x, o.y, o.z, Math.atan2(-x.z, x.x), build);
  const sun = V(...MARS_LIGHT).applyAxisAngle(V(0, 1, 0), -REBEL_TOWN.yaw);
  const all = new THREE.Group();
  all.name = 'Dead Air';
  f.alive.push(all);

  const screens = new Screens();
  const [shell, goods] = [new TownForge(TIN, LIGHT), new TownForge(TIN, LIGHT)];
  here(shell, () => {
    hull(shell);
    front(shell);
    porch(shell);
    sign(shell);
    roof(shell, smoke);
  });
  const spots = { fans: [] as FanSpot[], cameras: [] as CameraSpot[] };
  here(goods, () => {
    televisions(goods, screens);
    counter(goods);
    fanShelves(goods, spots.fans);
    lookers(goods, spots.cameras);
  });
  // Only the lamps of its sign light the street. Inside it is dim, and what light there is falls in dust.
  const lamps = [...shell.spills, ...goods.spills];
  f.spills.push(...lamps.filter((l) => l.halo > 0 && l.at.y > 5.5));

  const tin = inTvLight(sheetSkin('shop', '1.0, 0.45, 0.13'), [
    { at: place(o, x, -0.1, 2.5, 4.3), way: turned(x, 1, 0), power: 3 },
    { at: place(o, x, -3.2, 2.4, 1.9), way: turned(x, 0, -1), power: 2.2 },
  ]);
  const finish = (g: TownForge) => {
    const made = g.finish(sun, [], lamps, tin);
    made.traverse((m) => {
      if (!(m instanceof THREE.Mesh)) return;
      m.castShadow = m.receiveShadow = !m.userData.light;
      if (m.userData.light) inAir(m.material as THREE.Material, { key: 'rebel-light' });
    });
    return made;
  };
  all.add(finish(shell), screens.finish(), blue(f), dust(f));
  // Two lengths of linen, drawn back from the counter.
  for (const [a, b] of [
    [-1.95, -2.85],
    [-5.75, -6.7],
  ])
    f.cloth(V(0.12, CUT - 0.35, a), V(0.12, CUT - 0.35, b), 5.3, 'linen', 3 + b, 0.2, {
      woven: true,
      loose: 0.5,
    });

  carpets(f);

  // What is on the shelves is only there when you are near enough to see it.
  const near = new THREE.LOD();
  near.position.copy(o);
  const shelves = new THREE.Group();
  shelves.position.copy(o).negate();
  near.addLevel(shelves, 0).addLevel(new THREE.Group(), FAR);
  shelves.add(fans(spots.fans), cameras(spots.cameras));
  all.add(near);
  robots((build) => here(goods, build), goods);
  later(() => shelves.add(finish(goods)));
}

/** A place in the shop, and a way in it, as the whole town counts them. */
const turned = (x: THREE.Vector3, a: number, b: number) =>
  V(x.x * a - x.z * b, 0, x.z * a + x.x * b);
const place = (o: THREE.Vector3, x: THREE.Vector3, a: number, y: number, b: number) =>
  turned(x, a, b)
    .add(o)
    .setY(o.y + y);

/** The body of the plane, its ribs, its two ends, and the floor. */
function hull(f: TownForge) {
  const { r, x, y, half } = HULL;
  const [from, to] = [-0.127, 0.34];
  const on = body(f, V(x, y, -half), V(x, y, half), () => r, [6, 11], {
    from,
    to,
    // One red band, where the plane had its stripe.
    dye: (i, j) => (j === 6 ? PAINTED : steel(i, j)),
    lining: LINING,
  });
  for (let k = 0; k <= 4; k++)
    f.at(x, y, -half + (k * half) / 2, about('x', HALF), () => {
      // (Laid down, a turn round it starts at the street and goes up over the top.)
      const end = k === 0 || k === 4;
      f.hoop(end ? r + 0.05 : r - 0.12, end ? 0.15 : 0.1, 0, 'burnt', 0.8, 3.0, 40);
    });
  // Round windows down its back, as the passengers had them.
  for (const u of [0.1, 0.24, 0.76, 0.9]) pane(f, on, u, 0.2, 0.42);
  for (const s of [-1, 1]) {
    // Each end is closed by a wall of the plane's own.
    const face: [number, number][] = [];
    for (let i = 0; i <= 30; i++) {
      const a = -0.127 * TAU + (i / 30) * (0.34 + 0.127) * TAU;
      face.push([x - Math.sin(a) * r * 0.985, Math.max(0, y + Math.cos(a) * r * 0.985)]);
    }
    face.push([0, 0]);
    const g = new THREE.ExtrudeGeometry(
      new THREE.Shape(face.map(([a, b]) => new THREE.Vector2(a, b))),
      { depth: 0.14, bevelEnabled: false },
    );
    const { uv, position } = g.attributes;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, position.getX(i) * 0.42, position.getY(i) * 0.42);
    f.dyed('#8a4a33', () => f.add(g.translate(0, 0, s * (half - 0.07) - 0.07), 'copper'));
  }
  f.dyed('#3d281d', () =>
    f.box([SHOP.deep - 0.3, 0.06, half * 2 - 0.2], [-SHOP.deep / 2 + 0.2, 0, 0], 'burnt', {
      plate: 1.4,
    }),
  );
  landingLight(f);
  drifts(f);
}

/** Where the one lamp hangs, and how far down its light reaches. */
const LAMP = { x: -3.4, y: 5.1, z: -0.1, r: 0.62 } as const;

/** The one lamp in the room: the landing light of the plane, on three cables, looking straight down. */
function landingLight(f: TownForge) {
  const { x, y, z, r } = LAMP;
  f.at(x, y, z, 0, () => {
    f.dyed(STEEL[1], () =>
      f.turned(
        [
          [r, 0],
          [r * 1.04, 0.1],
          [r * 0.86, 0.46],
          [r * 0.4, 0.72],
          [0.02, 0.78],
        ],
        [0, 0, 0],
        'sand',
        { seg: 26, plate: 1 },
      ),
    );
    f.dyed(LINING, () =>
      f.turned(
        [
          [0.02, 0.7],
          [r * 0.8, 0.42],
          [r * 0.96, 0.02],
        ],
        [0, 0, 0],
        'sand',
        { seg: 26, plate: 9 },
      ),
    );
    f.hoop(r * 1.02, 0.05, 0.03, 'iron', 0, TAU, 26);
    f.shaft([r * 0.72, r * 0.72, 0.05], [0, 0.2, 0], 'neon', { seg: 22 });
    f.round(3, () => f.bar(V(r * 0.8, 0.5, 0), V(r * 0.2, 2.9, 0), 0.02, 'iron', 3));
    f.lamp(0, -0.3, 0, 9, 2.1, 3.2);
  });
}

/** Sand that has blown in, banked where nobody walks. */
function drifts(f: TownForge) {
  const [round, out] = [22, 7];
  for (const [x, z, long, wide, high] of [
    [-0.3, 6.1, 3.2, 1.7, 0.5],
    [2.2, 6.5, 2.2, 1.6, 0.4],
    [2.6, -6.4, 2.2, 1.7, 0.45],
    [-8.3, 2.6, 2.2, 3.2, 0.6],
    [-8.2, -2.2, 2, 2, 0.42],
    [-4.6, -6.1, 3.4, 1.3, 0.4],
  ]) {
    const g = new THREE.PlaneGeometry(1, 1, round, out);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [a, r] = [(p.getX(i) + 0.5) * TAU, p.getY(i) + 0.5];
      // Low and soft, and never quite round.
      const k = r * (1 + 0.16 * Math.sin(a * 3 + x) + 0.1 * Math.sin(a * 5 + z));
      p.setXYZ(
        i,
        x + Math.cos(a) * k * long,
        high * (1 - r * r) ** 2 - 0.2,
        z + Math.sin(a) * k * wide,
      );
    }
    g.computeVertexNormals();
    f.dyed('#8a4a26', () => f.add(plain(g), 'copper'));
  }
}

/**
 * The carpets (asked 2026-12-27: "the shops, ils ont des tapis. Un peu en mode marocain"): a runner on the
 * way in, others laid askew over its end and before the counter, one on the porch, and one hung up.
 */
function carpets(f: TownForge) {
  const floor = 0.075;
  for (const [i, [x, z, turn, wide, long, design]] of (
    [
      [-2.6, 0.1, HALF + 0.04, 2.1, 4.4, 'boujad'],
      [-5.7, -0.5, 0.22, 2.2, 3.6, 'beni'],
      [-3.4, -4.3, -0.12, 2, 3.4, 'kilim'],
      [1.5, -0.2, 0.08, 1.9, 3.1, 'garden'],
    ] as [number, number, number, number, number, Design][]
  ).entries())
    f.at(x, floor + i * 0.012, z, turn, () => carpet(f, wide, long, { seed: i + 3, design }));
  f.at(back(4.5) + 0.7, 4.5, 3.5, 0, () => {
    f.bar(V(0, 0.03, -1.35), V(0, 0.03, 1.35), 0.045, 'iron');
    carpet(f, 2.2, 3.4, { seed: 11, design: 'garden', hung: true });
  });
}

/** The frame of the opening, and a saloon's two swinging doors. */
function front(f: TownForge) {
  const { half } = HULL;
  f.box([0.3, 0.34, half * 2], [0, CUT - 0.2, 0], 'iron');
  for (const z of [-half, -DOOR, DOOR, half]) f.box([0.26, CUT - 0.1, 0.24], [0, 0, z], 'iron');
  // Pushed open, and never quite closed again.
  for (const s of [-1, 1])
    f.at(0.04, 1.1, s * (DOOR - 0.12), s * (s > 0 ? 0.95 : 1.15), () => {
      const w = 1.3;
      const leaf: [number, number][] = [[0, 0]];
      for (let i = 0; i <= 8; i++) {
        const u = i / 8;
        leaf.push([-s * w * u, 2.15 - 0.42 * Math.sin(u * HALF)]);
      }
      leaf.push([-s * w, 0]);
      f.dyed(PAINTED, () => f.cut(leaf, 0.09, -0.045, 'sand'));
      for (let i = 0; i < 6; i++)
        f.box([0.16, 0.05, w * 0.76], [0, 0.32 + i * 0.2, -s * w * 0.5], 'iron');
    });
}

/** The porch: the piece cut from the hull for a roof, on thin posts, with a rail on one side. */
function porch(f: TownForge) {
  const { half } = HULL;
  const reach = SHOP.porch - 0.1;
  const flap = {
    at: (u: number, v: number) =>
      V(0.1 + v * reach, CUT + 0.12 + 0.5 * Math.sin(v * 2.4) - 0.75 * v, (u * 2 - 1) * half),
    mid: (u: number) => V(0.1 + reach / 2, CUT - 4, (u * 2 - 1) * half),
  };
  skin(f, {
    ...flap,
    plates: [7, 3],
    dye: (i, j) => (j === 2 ? PAINTED : steel(i, j + 2)),
    lining: LINING,
  });
  for (const k of [0.14, 0.38, 0.62, 0.86]) pane(f, flap, k, 0.42, 0.4);
  const x = reach - 0.15;
  const y = flap.at(0, 1).y;
  f.box([0.16, 0.22, half * 2], [reach + 0.04, y - 0.16, 0], 'iron');
  for (const z of [-half + 0.2, -DOOR - 0.35, DOOR + 0.35, half - 0.2]) {
    f.shaft([0.1, 0.1, y - 0.1], [x, 0, z], 'iron', { seg: 8 });
    f.shaft([0.17, 0.12, 0.3], [x, 0, z], 'burnt', { seg: 8 });
    for (const s of [-1, 1])
      if (Math.abs(z + s) < half) f.bar(V(x, y - 1, z), V(x, y - 0.2, z + s * 0.75), 0.07, 'iron');
  }
  f.box([reach + 0.1, 0.05, half * 2], [reach / 2, 0, 0], 'burnt', { plate: 0.9 });
  // A rail before the counter; before the screens it is open, so you can walk up to them.
  const [a, b] = [-DOOR - 0.35, 0.2 - half];
  for (const h of [0.45, 1.15]) f.bar(V(x, h, a), V(x, h, b), 0.06, 'iron');
  for (let i = 1; i < 6; i++) {
    const z = a + ((b - a) * i) / 6;
    f.bar(V(x, 0, z), V(x, 1.15, z), 0.035, 'iron');
  }
}

/** The pancarte: the shop's name on a red board, hung out over the street on two chains. */
function sign(f: TownForge) {
  const [w, h, y, z] = [3.8, 1.1, 4.35, -5.2];
  const from = SHOP.porch - 0.4;
  f.bar(V(from - 0.4, 6.2, z), V(from + w + 0.5, 6.35, z), 0.11, 'iron');
  f.bar(V(from - 0.1, 7.4, z), V(from + w * 0.75, 6.35, z), 0.05, 'iron');
  f.bar(V(from - 0.1, 5.9, z), V(from - 0.1, 7.5, z), 0.1, 'iron');
  const mid = from + 0.35 + w / 2;
  for (const s of [-1, 1])
    f.bar(V(mid + s * w * 0.4, y + h, z), V(mid + s * w * 0.4, 6.3, z), 0.03, 'sand');
  // The same from both ends of the street.
  f.at(mid, y + h / 2, z, 0, () => {
    f.dyed(PAINTED, () => f.box([w, h, 0.1], [0, -h / 2, 0], 'sand', { plate: 9 }));
    for (const s of [-1, 1])
      f.at(0, 0, 0, s * HALF, () =>
        f.dyed('#e6d3ac', () => {
          word(f, 'DEAD AIR', 0.54, 0.05, 0);
          for (const v of [-1, 1]) {
            f.box([0.04, 0.045, w - 0.16], [0.07, v * (h / 2 - 0.1) - 0.02, 0], 'sand');
            f.box([0.04, h - 0.2, 0.045], [0.07, -h / 2 + 0.1, v * (w / 2 - 0.1)], 'sand');
          }
        }),
      );
  });
  // A lamp over each side of it.
  for (const s of [-1, 1]) {
    f.pipe(
      [
        [mid, 6.3, z],
        [mid, 6.45, z + s * 0.5],
        [mid, 6.1, z + s * 0.95],
      ],
      0.035,
      'iron',
      5,
    );
    f.shaft([0.34, 0.08, 0.24], [mid, 5.9, z + s * 0.98], 'iron', { seg: 12 });
    f.add(new THREE.SphereGeometry(0.13, 10, 8).translate(mid, 5.9, z + s * 0.98), 'neon');
    f.lamp(mid, 5.8, z + s * 1.1, 6, 2.6, 2.2);
  }
}

/** Old aerials on the roof, two small dishes, and a flue: thin lines, and nothing broad. */
function roof(f: TownForge, smoke: Smoke[]) {
  const top = HULL.y + HULL.r;
  for (const [x, z, high] of [
    [-4.4, -5.4, 2.3],
    [-3.2, -3.9, 1.5],
    [-4.8, 0.6, 1.9],
    [-3.4, 5.7, 2.5],
  ]) {
    const foot = top - 0.25;
    f.bar(V(x, foot, z), V(x, foot + high, z), 0.05, 'iron');
    f.at(x, foot + high * 0.92, z, x * 2.3, () => {
      f.bar(V(-0.8, 0, 0), V(0.8, 0, 0), 0.03, 'iron');
      for (let i = 0; i < 6; i++) {
        const l = 0.62 - i * 0.07;
        f.bar(V(-0.75 + i * 0.3, 0, -l), V(-0.75 + i * 0.3, 0, l), 0.02, 'sand', 3);
      }
    });
  }
  for (const [x, z, r, turn] of [
    [-3, 2.5, 0.95, -0.5],
    [-3.4, 4.2, 0.6, 0.3],
  ])
    f.at(x, top - 0.2, z, turn, () => {
      f.bar(V(0, -0.2, 0), V(0, 0.75, 0), 0.08, 'iron');
      f.at(0.1, 0.85, 0, about('z', -0.85), () => {
        const bowl = Array.from({ length: 6 }, (_, i): [number, number] => [
          Math.max(0.02, (i / 5) * r),
          (i / 5) ** 2 * r * 0.34,
        ]);
        f.dyed(STEEL[2], () => {
          f.turned([...bowl].reverse(), [0, 0.03, 0], 'sand', { seg: 22, plate: 2 });
          f.turned(bowl, [0, 0, 0], 'sand', { seg: 22, plate: 2 });
        });
        f.round(3, () => f.bar(V(r * 0.8, r * 0.24, 0), V(0, r * 0.75, 0), 0.03, 'iron', 3));
        f.shaft([0.09, 0.06, 0.16], [0, r * 0.7, 0], 'iron', { seg: 8 });
      });
    });
  // Their wires all come in over the door.
  for (const [x, z] of [
    [-4.4, -5.4],
    [-3, 2.5],
  ])
    f.pipe(
      [
        [x, top - 0.1, z],
        [-1.6, top - 0.75, z * 0.6],
        [0.15, CUT + 0.2, z * 0.35],
      ],
      0.03,
      'iron',
      4,
    );
  f.shaft([0.2, 0.2, 1.5], [-6.4, top - 0.9, -1.6], 'iron', { seg: 10 });
  f.shaft([0.38, 0.08, 0.3], [-6.4, top + 0.7, -1.6], 'iron', { seg: 10 });
  smoke.push({ at: f.where(-6.4, top + 0.9, -1.6), wide: 0.5, high: 9 });
}

/** Two walls of sets, one to the street and one along the way in, and a few on their own. */
function televisions(f: TownForge, screens: Screens) {
  const w = HULL.half - DOOR - 0.35;
  f.at(0.02, 0.06, DOOR + 0.1 + w / 2, 0, () =>
    tvWall(f, screens, w, [1.28, 1.16, 1.06, 0.98, 0.88], 5),
  );
  // Along the way in: it faces the counter.
  f.at(-3.4, 0.06, DOOR + 0.25, HALF, () => tvWall(f, screens, 4.4, [1.16, 1.02, 0.94, 0.84], 12));
  // On a crate by the door, the one they watch themselves.
  f.at(0.95, 0, -DOOR - 1.15, 0.35, () => {
    f.box([0.8, 0.62, 1.1], [-0.4, 0, 0], 'burnt', { plate: 0.8 });
    f.at(0, 0.62, 0, 0, () =>
      oldTv(f, screens, { w: 1.15, h: 0.95, on: 'plane', seed: 0.31, ears: true }),
    );
  });
  // And two high on the back wall.
  for (const [z, s, on] of [
    [-5.6, 0.42, 'wave'],
    [-4.3, 0.9, 'dunes'],
  ] as const)
    f.at(back(4.1) + 1.25, 4.1, z, 0, () => oldTv(f, screens, { w: 1.2, h: 1, on, seed: s }));
  f.box([1.1, 0.07, 2.9], [back(4.1) + 0.75, 4.02, -4.95], 'iron');
}

/** The counter, and the rail over it that the arms hang from. */
function counter(f: TownForge) {
  const [a, b] = [-HULL.half + 0.5, -DOOR - 0.35];
  const mid = (a + b) / 2;
  f.box([1, 1.22, b - a], [-0.95, 0, mid], 'burnt', { plate: 1.2 });
  f.dyed(STEEL[1], () => f.box([1.25, 0.1, b - a + 0.2], [-0.95, 1.22, mid], 'sand', { plate: 2 }));
  f.bar(V(-0.95, 4.75, a - 0.2), V(-0.95, 4.75, b + 0.2), 0.07, 'iron');
  for (const z of [a, b]) f.bar(V(-0.95, 4.75, z), V(-0.95, 6.9, z), 0.05, 'iron');
  // Behind it, a shelf for more of them.
  const x = SHELF;
  for (const y of [1.3, 2.75]) f.box([0.95, 0.08, 4.6], [x, y, -4.35], 'iron');
  for (const z of [-6.6, -4.35, -2.1])
    for (const k of [-0.4, 0.4]) f.box([0.08, 2.8, 0.08], [x + k, 0, z], 'iron');
  // Coils and valves, each a turn of copper.
  for (let i = 0; i < 9; i++) {
    const z = -6.3 + i * 0.5;
    const k = (i * 0.618) % 1;
    f.shaft(
      [0.13 + 0.06 * k, 0.13 + 0.06 * k, 0.3 + 0.3 * k],
      [x, 1.38, z],
      i % 3 ? 'copper' : 'sand',
      {
        seg: 10,
        plate: 0.4,
      },
    );
  }
}

/** The heads in a row on the counter and the shelf, and the arms over them. */
function robots(here: (build: () => void) => void, f: TownForge) {
  const put = (make: () => Spare, spots: readonly [number, number, number, number][]) =>
    later(() => {
      const one = make();
      here(() => {
        for (const [x, y, z, turn] of spots) f.at(x, y, z, turn, () => putSpare(f, one));
      });
      one.shape.dispose();
    });
  const heads: [number, [number, number, number, number][]][] = [
    [24, [[-0.85, 1.32, -6, 0.25]]],
    [27, [[-0.8, 1.32, -5.05, -0.1]]],
    [31, [[-0.85, 1.32, -4.1, 0.15]]],
    [26, [[-0.8, 1.32, -3.1, -0.2]]],
    [28, [[SHELF, 2.83, -6.1, 0.2]]],
    [25, [[SHELF, 2.83, -4.9, -0.1]]],
    [23, [[SHELF, 2.83, -3.7, 0.3]]],
    [33, [[SHELF, 2.83, -2.6, 0]]],
  ];
  // Those on the shelf are seen from farther off.
  for (const [id, spots] of heads)
    put(() => spareHead(id, spots[0][0] === SHELF ? 0.0125 : 0.0085), spots);
  const arm = (side: 1 | -1, closed: number, metal: string, second: string, at: number[]) =>
    put(
      () => spareArm(side, closed, metal, second),
      at.map((z, i) => [-0.95, 4.6, z, HALF * side + (i - 0.5) * 0.5]),
    );
  arm(1, 0.2, '#8a5f3d', '#b9a482', [-6, -3.4]);
  arm(-1, 0.75, '#b9a482', PAINTED, [-5.3, -2.7]);
  arm(1, 0.45, '#c79a2e', '#5d3a28', [-4.6]);
}

/** The great fan at the end of the way in, three on the end wall, and what leans about. */
function fanShelves(f: TownForge, out: FanSpot[]) {
  const way = (a: number, b: number) => {
    const o = f.where(0, 0, 0);
    return f.where(a, 0, b).sub(o);
  };
  const hang = (
    x: number,
    y: number,
    z: number,
    r: number,
    speed: number,
    a: number,
    b: number,
  ) => {
    out.push({ at: f.where(x, y, z), way: way(a, b), r, speed });
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(a, 0, b));
    f.at(x, y, z, q, () => {
      f.dyed(STEEL[0], () =>
        f.turned(
          [
            [r * 1.05, -0.3],
            [r * 1.12, 0],
            [r * 1.1, 0.22],
            [r * 1.03, 0.2],
            [r * 1.03, -0.3],
          ],
          [0, 0, 0],
          'sand',
          { seg: 32, plate: 1.2 },
        ),
      );
      f.shaft([r * 1.02, r * 1.02, 0.04], [0, -0.3, 0], r > 1.5 ? 'window' : 'burnt', { seg: 28 });
    });
  };
  // Through the door you look straight at it, with the evening behind its blades.
  hang(back(3.1) + 1, 3.1, 0, 2, FAN_SPEED, 1, 0);
  f.lamp(back(3.1) + 2.1, 3.1, 0, 5, 0.7, 0);
  const end = -HULL.half + 0.42;
  hang(-3, 4.2, end, 1, 1.3, 0, 1);
  hang(-5.6, 4.6, end, 0.8, -0.8, 0, 1);
  hang(-4.4, 6.4, end, 0.62, 2.1, 0, 1);
  // A propeller against the end wall, and an engine too small for anybody to live in.
  f.at(0.3, 1.75, -HULL.half + 0.55, about('z', 0.1), () => propeller(f, 1.7));
  f.at(-7.2, 0, 4.4, 0, () => engine(f, V(1.6, 1.1, 0), V(1, 0.08, 0), 1.05, 3));
}

/** The cameras: on legs in the room, on the shelves, and two under the porch that watch the street. */
function lookers(f: TownForge, out: CameraSpot[]) {
  const add = (x: number, y: number, z: number, turn: number, size: number) => {
    const o = f.where(0, 0, 0);
    // A camera looks along +z, and the shop's front is +x.
    const d = f.where(Math.cos(turn), 0, -Math.sin(turn)).sub(o);
    out.push({ at: f.where(x, y, z), yaw: Math.atan2(d.x, d.z), size });
  };
  const legs = (x: number, z: number, high: number, turn: number, size: number) => {
    f.at(x, 0, z, turn, () => {
      f.round(3, () => f.bar(V(high * 0.3, 0, 0), V(0, high - 0.1, 0), 0.05, 'burnt'), 0.4);
      f.shaft([0.13, 0.1, 0.2], [0, high - 0.15, 0], 'iron', { seg: 10 });
    });
    add(x, high + 0.24 * size, z, turn, size);
  };
  legs(-5.4, 1.1, 1.75, -0.2, 1.25);
  legs(-3.6, -3.3, 1.9, 0.3, 1.1);
  const roof = CUT - 0.35;
  for (const z of [-DOOR - 0.6, HULL.half - 0.7]) {
    f.bar(V(2.2, roof, z), V(2.2, roof - 0.85, z), 0.05, 'iron');
    add(2.2, roof - 1.05, z, z > 0 ? -0.4 : 0.35, 0.8);
  }
  add(SHELF, 1.65, -2.45, 0, 0.75);
}

/** The light of the screens on the sand before the shop. */
function blue(f: TownForge): THREE.Mesh {
  const spots = [
    [1.8, 3.8, 4.6, 0.42],
    [4.6, 4.2, 6.5, 0.4],
  ].map(([x, z, r, power]) => {
    const p = f.where(x, 0, z);
    return { x: p.x, z: p.z, r, power };
  });
  return pools(spots, () => f.where(0, 0, 0).y, TV_BLUE);
}

/**
 * Light you can see, because of the dust in it: the cone under the lamp, and the evening that
 * comes in between the blades of the great fan.
 */
function dust(f: TownForge): THREE.Mesh {
  const [pos, nor, at, idx]: number[][] = [[], [], [], []];
  const seg = 36;
  // A hollow cone from a to b. `kind`: 0 the lamp, 1 the fan.
  const cone = (a: THREE.Vector3, b: THREE.Vector3, ra: number, rb: number, kind: number) => {
    const first = pos.length / 3;
    const q = new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), b.clone().sub(a).normalize());
    for (const u of [0, 0.33, 0.66, 1])
      for (let i = 0; i <= seg; i++) {
        const t = (i / seg) * TAU;
        const out = V(0, Math.cos(t), Math.sin(t)).applyQuaternion(q);
        const mid = a.clone().lerp(b, u);
        const p = mid.clone().addScaledVector(out, ra + (rb - ra) * u);
        const o = f.where(p.x, p.y, p.z);
        pos.push(...o.toArray());
        nor.push(
          ...f
            .where(p.x + out.x, p.y + out.y, p.z + out.z)
            .sub(o)
            .toArray(),
        );
        at.push(u, i / seg, kind);
      }
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < seg; i++) {
        const k = first + j * (seg + 1) + i;
        idx.push(k, k + 1, k + seg + 1, k + 1, k + seg + 2, k + seg + 1);
      }
  };
  const { x, y, z, r } = LAMP;
  cone(V(x, y + 0.1, z), V(x, 0.1, z), r * 0.8, 2.3, 0);
  cone(V(back(3.1) + 1.3, 3.1, 0), V(-1.6, 1.2, 0), 1.9, 2.1, 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('aAt', new THREE.Float32BufferAttribute(at, 3));
  g.setIndex(idx);
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: { ...AIR },
      vertexShader: `attribute vec3 aAt; varying vec3 vAt; varying vec3 vN; varying vec3 vW;
        void main(){
          vAt = aAt; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz;
          vN = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: `varying vec3 vAt; varying vec3 vN; varying vec3 vW; ${AIR_GLSL}
        void main(){
          vec3 eye = normalize(cameraPosition - vW);
          // Thickest through its middle, nothing at its edge.
          float a = pow(abs(dot(normalize(vN), eye)), 2.2);
          float n = airNoise(vec2(vW.x + vW.z, vW.y * 1.4 - uAirT * 0.12) * 1.1) * 0.6
            + airNoise(vec2(vW.x - vW.z + uAirT * 0.1, vW.y) * 3.1) * 0.4;
          float grain = pow(airNoise(vec2(vW.x * 1.3 + vW.z, vW.y - uAirT * 0.05) * 21.0), 14.0);
          vec3 c = vec3(1.0, 0.56, 0.23);
          float k = 0.34 * pow(1.0 - vAt.x, 0.8);
          if (vAt.z > 0.5) {
            // The blades cut it, and the cuts go round with them.
            float cut = 0.5 + 0.5 * cos((vAt.y * 6.2832 * 16.0) + uAirT * ${(FAN_SPEED * 16).toFixed(2)});
            k = 0.3 * (0.35 + 0.65 * cut) * (1.0 - vAt.x);
            c = vec3(1.0, 0.44, 0.16);
          }
          // Not in your face when you stand in it.
          k *= smoothstep(0.4, 2.4, distance(cameraPosition, vW));
          gl_FragColor = vec4(c * a * k * (0.45 + 0.9 * n + 0.7 * grain) * (1.0 - marsHaze(vW)), 1.0);
        }`,
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    }),
  );
  m.renderOrder = 6;
  return m;
}
