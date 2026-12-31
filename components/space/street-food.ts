/**
 * Where aliens cook on the neon street (docs/specs/drive-street-food.md): a steam kitchen, a sixties
 * diner whose dishes ride round a ring, and two delicatessens. Asked 2026-12-31: "Futuristic and
 * groovy and Steam a bit Vintage": copper boilers with gauges, rainbows and waves in enamel, and
 * dishes under glass that nobody carries. Each stands in its front's own space: +x is the street.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Gas, Stroke } from '@/lib/art/neon-signs';
import type { FoodKind, Front } from '@/lib/art/neon-street';
import {
  COUNTER,
  DEEP,
  DISHES,
  dishAt,
  houseOf,
  inStreet,
  RING,
  STOOL,
} from '@/lib/art/street-food';
import { inAir } from './mars-air';
import { inNeon } from './neon-light';
import { type MushroomLook, mushroomShape } from './street-mushroom';
import { HALF, smokes, TAU, type TownForge, V } from './town-kit';

type P3 = [number, number, number];
/** What they are built with: worn metal, smooth enamel, bent neon and clear glass. */
export interface FoodKit {
  metal: TownForge;
  enamel: TownForge;
  tubes: { tube(pts: THREE.Vector3[], gas: Gas, s: Pick<Stroke, 'closed' | 'sharp'>): void };
  panes: Panes;
}

const ORANGE = '#a8320c';
const CREAM = '#c4a873';
const TEAL = '#14605f';
const GOLD = '#c47410';
const PLUM = '#4e1638';
const COPPER = '#a8643a';
const DARK = '#1a110d';
/** The colours of a rainbow of 1968, from its rim in. */
const RAINBOW = [ORANGE, GOLD, CREAM, TEAL, PLUM];

/* ── Clear glass ──────────────────────────────────────────── */

/** Everything seen through: panes, jars and what they are filled with, as one drawing. */
export class Panes {
  private all: THREE.BufferGeometry[] = [];

  /** `much`: how solid it is; `lit`: how brightly it shines. */
  add(g: THREE.BufferGeometry, at: THREE.Matrix4, colour: string, much: number, lit = 1) {
    const own = (g.index ? g.toNonIndexed() : g).applyMatrix4(at);
    const tint = own.attributes.color;
    for (const k of Object.keys(own.attributes)) if (k !== 'position') own.deleteAttribute(k);
    const c = new THREE.Color(colour).multiplyScalar(lit);
    const n = own.attributes.position.count;
    const rgba = Float32Array.from({ length: n * 4 }, (_, i) => {
      const k = i % 4;
      return k === 3 ? much : [c.r, c.g, c.b][k] * (tint ? tint.getComponent(i >> 2, k) : 1);
    });
    own.setAttribute('color', new THREE.BufferAttribute(rgba, 4));
    this.all.push(own);
  }

  finish(): THREE.Mesh {
    const g = mergeGeometries(this.all) as THREE.BufferGeometry;
    for (const x of this.all) x.dispose();
    const m = new THREE.Mesh(
      g,
      new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }),
    );
    m.renderOrder = 4;
    return m;
  }
}

/* ── Small things ─────────────────────────────────────────── */

/** Something that gives light of its own, in any colour. */
const glow = (k: FoodKit, g: THREE.BufferGeometry, colour: string, much = 1) =>
  k.panes.add(g, k.metal.place, colour, 1, much);
/** `build` with up turned out of the wall, toward the street. */
const outward = (f: TownForge, [x, y, z]: P3, build: () => void) =>
  f.at(x, y, z, new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -HALF), build);

const ball = ([x, y, z]: P3, r: number, squash: P3 = [1, 1, 1], seg = 12) =>
  new THREE.SphereGeometry(r, seg, Math.max(5, Math.round(seg * 0.66)))
    .scale(...squash)
    .translate(x, y, z);

/** Half a rainbow on the wall at x, its middle at (y, z). */
function rainbow(e: TownForge, [x, y, z]: P3, r: number, wide: number, cols = RAINBOW) {
  cols.forEach((c, i) => {
    const g = new THREE.RingGeometry(r - (i + 1) * wide, r - i * wide, 36, 2, 0, Math.PI);
    e.dyed(c, () => e.add(g.rotateY(HALF).translate(x, y, z), 'sand'));
  });
}

/** Stripes that run along the wall and swing up in one wave, as on a van of 1970. */
function waves(e: TownForge, x: number, y: number, from: number, to: number, high = 0.34) {
  [ORANGE, GOLD, CREAM].forEach((c, i) => {
    const g = new THREE.PlaneGeometry(1, 1, 40, 1);
    const p = g.attributes.position;
    for (let j = 0; j < p.count; j++) {
      const u = 0.5 - p.getX(j);
      const s = THREE.MathUtils.smoothstep(u, 0.3, 0.72);
      const up = 1.5 * s + 0.22 * Math.sin(u * 9);
      p.setXYZ(j, x, y + up - i * high + p.getY(j) * high, from + (to - from) * u);
    }
    g.computeVertexNormals();
    e.dyed(c, () => e.add(g, 'sand'));
  });
}

/** The kinds that grow here: their crown and their rim. */
const CAPS = {
  fly: { crown: '#8e1408', rim: '#d8481a', warts: true },
  chestnut: { crown: '#5a2a10', rim: '#c8843c' },
  honey: { crown: '#a85a10', rim: '#e8b45a' },
  violet: { crown: '#3c1a5c', rim: '#a070c0' },
} as const;
type CapKind = keyof typeof CAPS;

/** Something grown, in the kit: its flesh takes the light of the room. */
function grow(k: FoodKit, look: MushroomLook, shines: number) {
  const { flesh, gills } = mushroomShape(look);
  const own = (g: THREE.BufferGeometry) => Float32Array.from(g.attributes.color.array);
  k.enamel.add(flesh, 'sand', own(flesh));
  if (shines) glow(k, gills, '#ffc070', shines);
  else k.enamel.add(gills, 'sand', own(gills));
}

/** The one lamp over a counter: a tall mushroom that has come up behind it, light falling out of its
 * gills, and two young ones at its foot. */
function lampMushroom(k: FoodKit, foot: P3, top: P3, wide: number, kind: CapKind) {
  const seed = foot[2] + top[1];
  const cap = CAPS[kind];
  grow(k, { ...cap, foot, top, wide, dome: 0.62, thick: 0.1 + 0.05 * wide, seed }, 1.05);
  for (const [s, h] of [
    [-1, 0.9],
    [1, 0.55],
  ]) {
    const [x, y, z] = foot;
    const at: P3 = [x - 0.1 * s, y, z + s * 0.34];
    const up: P3 = [x - 0.16 * s, y + h, z + s * 0.44];
    grow(
      k,
      {
        ...cap,
        foot: at,
        top: up,
        wide: h * 0.3,
        dome: 0.85,
        thick: 0.06,
        seed: seed + s,
        small: true,
      },
      0,
    );
  }
  k.metal.lamp(top[0], top[1] - 0.3, top[2], 9, 2.6, 0);
}

/** A stool: a mushroom broad and flat enough to sit on. */
function stool(k: FoodKit, x: number, z: number, kind: CapKind = 'fly') {
  const seed = x * 3 + z * 1.7;
  grow(
    k,
    {
      ...CAPS[kind],
      foot: [x, 0, z],
      top: [x + 0.04 * Math.sin(seed), STOOL - 0.2, z + 0.04 * Math.cos(seed)],
      wide: 0.5 + 0.04 * Math.sin(seed * 2),
      dome: 0.4,
      thick: 0.15,
      seed,
      small: true,
    },
    0,
  );
}

/** A dial with its needle, facing the street. */
function gauge(k: FoodKit, at: P3, r: number, needle: number) {
  const { metal: m } = k;
  outward(m, at, () => {
    m.shaft([r * 1.15, r * 1.15, 0.08], [0, 0, 0], 'copper', { seg: 18 });
    m.at(0, 0.085, 0, 0, () => {
      glow(k, new THREE.CircleGeometry(r, 18).rotateX(-HALF), '#ffd9a0', 0.75);
    });
    m.at(0, 0.1, 0, needle, () => m.box([r * 0.85, 0.02, 0.03], [r * 0.35, 0, 0], 'iron'));
  });
}

/** A wheel to turn the steam up by. */
function wheel(k: FoodKit, at: P3, r: number) {
  const { metal: m } = k;
  outward(m, at, () =>
    m.dyed('#8a2a1c', () => {
      m.hoop(r, 0.045, 0.2, 'copper', 0, TAU, 20);
      m.round(4, () => m.bar(V(0, 0.2, 0), V(r, 0.2, 0), 0.05, 'copper'));
      m.shaft([0.05, 0.05, 0.24], [0, 0, 0], 'copper', { seg: 8 });
    }),
  );
}

/** A copper boiler standing on y, a round window on its fire, its pipe going up to `top`. */
function boiler(k: FoodKit, [x, y, z]: P3, r: number, h: number, top: number) {
  const { metal: m } = k;
  m.dyed(COPPER, () => {
    m.turned(
      [
        [r * 0.9, 0],
        [r, 0.12],
        [r, 0.12],
        [r, h * 0.72],
        [r, h * 0.72],
        [r * 0.92, h * 0.84],
        [r * 0.62, h * 0.95],
        [r * 0.2, h],
      ],
      [x, y, z],
      'copper',
      { seg: 26, plate: 1.4 },
    );
    m.pipe(
      [
        [x, y + h - 0.05, z],
        [x, y + h + 0.3, z],
        [x, top, z],
      ],
      r * 0.17,
      'copper',
      10,
    );
  });
  for (const u of [0.1, 0.4, 0.7])
    m.at(x, y + h * u, z, 0, () => m.hoop(r * 1.02, 0.045, 0, 'burnt', 0, TAU, 30));
  outward(m, [x + r * 0.98, y + h * 0.24, z], () => {
    glow(
      k,
      new THREE.CircleGeometry(r * 0.32, 20).rotateX(-HALF).translate(0, 0.05, 0),
      '#ff6a20',
      1.3,
    );
    m.hoop(r * 0.34, 0.06, 0.05, 'copper', 0, TAU, 22);
    for (const s of [-1, 1])
      m.bar(V(-r * 0.3, 0.07, s * r * 0.12), V(r * 0.3, 0.07, s * r * 0.12), 0.03, 'iron');
  });
  gauge(k, [x + r * 0.97, y + h * 0.56, z], r * 0.2, 0.7 + x + z);
}

/** Strings of beads in the door to the back. */
function beads(k: FoodKit, x: number, z: number, wide: number, high: number) {
  const { metal: m, enamel: e } = k;
  glow(k, new THREE.BoxGeometry(0.06, high, wide).translate(x, high / 2, z), '#a8401c', 0.12);
  const n = Math.round(wide / 0.16);
  for (let i = 0; i < n; i++) {
    const at = z + ((i + 0.5) / n - 0.5) * wide;
    const c = [ORANGE, GOLD, PLUM, TEAL][i % 4];
    const foot = 0.3 + 0.9 * Math.abs(Math.sin(i * 1.3));
    e.dyed(c, () => e.bar(V(x + 0.14, foot, at), V(x + 0.14, high, at), 0.05, 'sand', 5));
  }
  for (const s of [-1, 1])
    m.box([0.3, high + 0.2, 0.16], [x + 0.05, 0, z + (s * wide) / 2], 'copper');
  m.box([0.3, 0.2, wide + 0.3], [x + 0.05, high, z], 'copper');
}

/* ── What there is to eat ─────────────────────────────────── */

function bowl(e: TownForge, [x, y, z]: P3, r: number, soup: string, colour = CREAM) {
  e.dyed(colour, () =>
    e.turned(
      [
        [r * 0.45, 0],
        [r * 0.5, r * 0.1],
        [r * 0.9, r * 0.45],
        [r, r * 0.8],
      ],
      [x, y, z],
      'sand',
      { seg: 16, plate: 9 },
    ),
  );
  e.dyed(soup, () =>
    e.add(
      new THREE.CircleGeometry(r * 0.93, 14).rotateX(-HALF).translate(x, y + r * 0.68, z),
      'sand',
    ),
  );
}

/** An arm that has curled up on itself. */
function tentacle(
  e: TownForge,
  [x, y, z]: P3,
  s: number,
  colour: string,
  turn = 0,
  [n, seg] = [16, 8],
) {
  e.dyed(colour, () => {
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1);
      const a = u * 7.4;
      const far = s * (0.55 - 0.42 * u);
      const r = s * (0.24 - 0.17 * u);
      const across = Math.cos(a) * far;
      e.add(
        ball(
          [
            x + across * Math.sin(turn),
            y + s * 0.6 + Math.sin(a) * far,
            z + across * Math.cos(turn),
          ],
          r,
          [1, 1, 1],
          seg,
        ),
        'sand',
      );
    }
  });
}

/** A string of sausages between two hooks. */
function sausages(e: TownForge, a: THREE.Vector3, b: THREE.Vector3, sag: number, colour: string) {
  const n = 5;
  const at = (u: number) => {
    const p = a.clone().lerp(b, u);
    p.y -= sag * (1 - (u * 2 - 1) ** 2);
    return p;
  };
  e.dyed(colour, () => {
    for (let i = 0; i < n; i++) {
      const [p, q] = [at((i + 0.08) / n), at((i + 0.92) / n)];
      const long = p.distanceTo(q);
      const g = new THREE.CapsuleGeometry(0.13, Math.max(0.05, long - 0.26), 4, 9);
      g.applyQuaternion(
        new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), q.clone().sub(p).normalize()),
      );
      const mid = p.add(q).multiplyScalar(0.5);
      e.add(g.translate(mid.x, mid.y, mid.z), 'sand');
    }
  });
}

/** A moon fish, flat and round, hung by its back: three fins and a tail. It looks along the wall. */
function moonfish(k: FoodKit, [x, y, z]: P3, s: number, colour: string, hang: number) {
  const { enamel: e, metal: m } = k;
  m.bar(V(x, y + s * 0.5, z), V(x, hang, z), 0.03, 'iron');
  e.dyed(colour, () => {
    e.add(ball([x, y, z], s * 0.55, [0.32, 0.86, 1], 18), 'sand');
    const fin = (pts: [number, number][]) => {
      const g = new THREE.ExtrudeGeometry(
        new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(-a * s, b * s))),
        { depth: 0.04, bevelEnabled: false },
      );
      e.add(g.rotateY(HALF).translate(x - 0.02, y, z), 'sand');
    };
    fin([
      [0.45, 0.06],
      [0.95, 0.42],
      [0.82, 0],
      [0.95, -0.42],
      [0.45, -0.06],
    ]);
    fin([
      [-0.15, 0.4],
      [0.25, 0.78],
      [0.36, 0.3],
    ]);
    fin([
      [-0.1, -0.4],
      [0.3, -0.74],
      [0.36, -0.28],
    ]);
  });
  e.dyed('#e8b04a', () => e.add(ball([x + s * 0.13, y + s * 0.1, z - s * 0.33], s * 0.08), 'sand'));
  e.dyed('#120c10', () =>
    e.add(ball([x + s * 0.19, y + s * 0.1, z - s * 0.34], s * 0.045), 'sand'),
  );
}

/** A haunch of something with a bone in it. */
function ham(k: FoodKit, [x, y, z]: P3, s: number, colour: string, hang: number) {
  k.metal.bar(V(x, y + s, z), V(x, hang, z), 0.03, 'iron');
  k.enamel.dyed(colour, () =>
    k.enamel.turned(
      [
        [0.02, -s * 0.7],
        [s * 0.3, -s * 0.6],
        [s * 0.44, -s * 0.25],
        [s * 0.36, s * 0.15],
        [s * 0.15, s * 0.6],
        [s * 0.1, s * 0.75],
      ],
      [x, y, z],
      'sand',
      { seg: 14, plate: 9 },
    ),
  );
  k.enamel.dyed(CREAM, () =>
    k.enamel.bar(V(x, y + s * 0.6, z), V(x, y + s, z), s * 0.09, 'sand', 7),
  );
}

/** A wheel of moon cheese with its craters, a wedge out of it. */
function cheese(e: TownForge, [x, y, z]: P3, r: number, h: number, colour: string, turn = 0) {
  e.dyed(colour, () => {
    e.add(
      new THREE.CylinderGeometry(r, r, h, 24, 1, false, turn, TAU * 0.86).translate(
        x,
        y + h / 2,
        z,
      ),
      'sand',
    );
    for (const a of [turn, turn + TAU * 0.86]) {
      const g = new THREE.PlaneGeometry(r, h).translate(r / 2, 0, 0);
      g.rotateY(a - HALF).translate(x, y + h / 2, z);
      const back = g.clone();
      back.index?.array.reverse();
      e.add(g, 'sand');
      e.add(back, 'sand');
    }
  });
  e.dyed('#6a4216', () => {
    for (let i = 0; i < 9; i++) {
      const a = turn + 0.3 + i * 0.56;
      const far = i % 3 ? r * (0.35 + 0.2 * (i % 2)) : r * 0.99;
      const up = i % 3 ? h : h * 0.5;
      e.add(
        ball(
          [x + Math.sin(a) * far, y + up, z + Math.cos(a) * far],
          r * 0.12,
          i % 3 ? [1, 0.12, 1] : [0.5, 1, 0.5],
          6,
        ),
        'sand',
      );
    }
  });
}

/** Eggs of three planets, in a heap. */
function eggs(e: TownForge, [x, y, z]: P3, r: number, colour: string, n = 7, seg = 9) {
  e.dyed(colour, () => {
    for (let i = 0; i < n; i++) {
      const top = i >= n - 2;
      const a = i * 2.4;
      const far = top ? r * 0.6 : r * 1.5;
      e.add(
        ball(
          [x + Math.cos(a) * far * 0.8, y + r + (top ? r * 1.4 : 0), z + Math.sin(a) * far],
          r,
          [1, 1.15, 1],
          seg,
        ),
        'sand',
      );
    }
  });
}

/** A fruit nobody should pick with bare hands. */
function spiky(e: TownForge, [x, y, z]: P3, r: number, colour: string) {
  e.dyed(colour, () => {
    e.add(ball([x, y + r, z], r, [1, 1, 1], 10), 'sand');
    for (let i = 0; i < 16; i++) {
      const h = 1 - (2 * (i + 0.5)) / 16;
      const q = Math.sqrt(1 - h * h);
      const d = V(Math.cos(i * 2.4) * q, h, Math.sin(i * 2.4) * q);
      const g = new THREE.ConeGeometry(r * 0.16, r * 0.6, 5).translate(0, r * 1.2, 0);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d));
      e.add(g.translate(x, y + r, z), 'sand');
    }
  });
}

const PICKLED = ['tentacle', 'eye', 'eggs', 'spiky'] as const;
/** A jar with a copper lid, full of something bright, and what floats in it. */
function jar(
  k: FoodKit,
  [x, y, z]: P3,
  r: number,
  h: number,
  colour: string,
  what: (typeof PICKLED)[number],
) {
  const { metal: m, enamel: e, panes } = k;
  const at = m.place;
  const hold = r * 0.62;
  if (what === 'tentacle') tentacle(e, [x, y + h * 0.18, z], hold, '#c83a78', 0, [12, 6]);
  else if (what === 'spiky') spiky(e, [x, y + h * 0.2, z], hold * 0.8, GOLD);
  else if (what === 'eggs') eggs(e, [x, y + 0.04, z], hold * 0.42, CREAM, 6, 7);
  else {
    // It looks back.
    e.dyed('#efe4c8', () => e.add(ball([x, y + h * 0.42, z], hold, [1, 1, 1], 12), 'sand'));
    e.dyed('#c8762a', () =>
      e.add(ball([x + hold * 0.72, y + h * 0.42, z], hold * 0.48, [0.7, 1, 1], 12), 'sand'),
    );
    e.dyed('#0c0808', () =>
      e.add(ball([x + hold * 0.98, y + h * 0.42, z], hold * 0.26, [0.6, 1, 1], 10), 'sand'),
    );
  }
  // The light stands behind it, so what floats is seen against it.
  glow(
    k,
    new THREE.PlaneGeometry(r * 1.7, h * 0.8).rotateY(HALF).translate(x - r * 0.9, y + h * 0.44, z),
    colour,
    0.85,
  );
  panes.add(
    new THREE.CylinderGeometry(r, r, h * 0.86, 18, 1, true).translate(x, y + h * 0.44, z),
    at,
    colour,
    0.34,
  );
  panes.add(
    new THREE.CylinderGeometry(r * 1.03, r * 1.03, h, 18, 1, true, HALF - 0.75, 0.22).translate(
      x,
      y + h / 2,
      z,
    ),
    at,
    '#fff0d8',
    0.4,
  );
  m.shaft([r * 0.9, r * 0.86, h * 0.14], [x, y + h, z], 'copper', { seg: 16 });
}

/* ── The rooms ────────────────────────────────────────────── */

/** Floor, back wall, sides and ceiling of a room open to the street. */
function shell(
  k: FoodKit,
  w: number,
  deep: number,
  high: number,
  wall: string,
  floor = [CREAM, DARK],
) {
  const { enamel: e } = k;
  const half = w / 2 - 0.9;
  // The floor is laid in big squares of two colours.
  const n = Math.round((half * 2) / 1.3);
  const d = Math.round(deep / 1.3);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < d; j++)
      e.dyed(floor[(i + j) % 2], () =>
        e.box(
          [deep / d, 0.08, (half * 2) / n],
          [-(j + 0.5) * (deep / d), 0, ((i + 0.5) / n - 0.5) * half * 2],
          'sand',
          { plate: 9 },
        ),
      );
  // The wall is tall tiles, so that every lamp lies on it.
  const tiles = Math.round((half * 2) / 1.1);
  e.dyed(wall, () => {
    for (let i = 0; i < tiles; i++)
      for (let j = 0; j < 4; j++)
        e.box(
          [0.2, high / 4 - 0.03, (half * 2) / tiles - 0.03],
          [-deep + 0.1, (j * high) / 4, ((i + 0.5) / tiles - 0.5) * half * 2],
          'sand',
          { plate: 9 },
        );
    for (const s of [-1, 1])
      e.box([deep, high, 0.24], [-deep / 2, 0, s * half], 'sand', { plate: 2 });
  });
  e.dyed('#5a2c1a', () =>
    e.box([deep, 0.3, half * 2], [-deep / 2, high, 0], 'sand', { plate: 1.6 }),
  );
}

/** A counter along the street with round ends: enamel flutes under a copper top. */
function counter(k: FoodKit, x: number, from: number, to: number, colour: string, second: string) {
  const { enamel: e, metal: m } = k;
  const n = Math.round((to - from) / 0.62);
  const each = (to - from) / n;
  for (let i = 0; i < n; i++)
    e.dyed(i % 4 === 3 ? second : colour, () =>
      e.shaft(
        [each * 0.5, each * 0.5, COUNTER - 0.36],
        [x, 0.18, from + (i + 0.5) * each],
        'sand',
        {
          seg: 12,
          plate: 9,
        },
      ),
    );
  m.dyed(DARK, () =>
    m.box([0.7, COUNTER - 0.2, to - from], [x - 0.32, 0, (from + to) / 2], 'iron'),
  );
  m.dyed(COPPER, () => {
    m.box([1.25, 0.14, to - from], [x - 0.12, COUNTER - 0.14, (from + to) / 2], 'copper', {
      plate: 1.8,
    });
    for (const z of [from, to])
      m.shaft([0.62, 0.62, 0.14], [x - 0.12, COUNTER - 0.14, z], 'copper', { seg: 22, plate: 9 });
  });
  // A rail for your feet.
  m.bar(V(x + 0.62, 0.45, from), V(x + 0.62, 0.45, to), 0.06, 'copper', 7);
}

/** The steam kitchen: three boilers in a row, soup at a long counter on the street. */
function kitchen(k: FoodKit, w: number, high: number) {
  const { metal: m, enamel: e } = k;
  shell(k, w, DEEP.kitchen, high, TEAL);
  waves(e, -DEEP.kitchen + 0.24, 2.6, -w / 2 + 1, w / 2 - 1);
  counter(k, -0.35, -8.4, 5.2, ORANGE, CREAM);
  for (const z of [-7.4, -5.6, -3.7, -1, 0.8, 2.6, 4.4]) stool(k, 1, z);
  // The range, its fire under the boilers, and one great pipe that all three feed.
  m.dyed(DARK, () => m.box([1.7, 0.9, 13], [-4.2, 0, -1.4], 'iron', { plate: 1.6 }));
  for (const [z, r, h] of [
    [-6.2, 0.82, 2.7],
    [-1.4, 1.1, 3.1],
    [3.2, 0.82, 2.7],
  ])
    boiler(k, [-4.1, 0.9, z], r, h, high - 0.5);
  m.dyed(COPPER, () =>
    m.pipe(
      [
        [-4.1, high - 0.5, -9.8],
        [-4.1, high - 0.5, 0],
        [-4.1, high - 0.5, 9.8],
      ],
      0.26,
      'copper',
      12,
    ),
  );
  for (const z of [-3.9, 1]) wheel(k, [-3.75, 2.2, z], 0.36);
  for (const z of [-4.1, 1.2]) gauge(k, [-3.82, high - 0.5, z], 0.24, z);
  // Baskets of dumplings, one on another, and bowls that wait.
  for (const [z, n] of [
    [-3, 4],
    [-2.25, 3],
    [1.6, 5],
  ])
    for (let i = 0; i < n; i++) {
      const y = COUNTER + i * 0.26;
      m.dyed('#a87a42', () =>
        m.shaft([0.34, 0.34, 0.23], [-0.62, y, z], 'sand', { seg: 16, plate: 9 }),
      );
      m.at(-0.62, y + 0.2, z, 0, () => m.hoop(0.35, 0.03, 0, 'burnt', 0, TAU, 18));
    }
  for (const [z, soup] of [
    [-5.6, '#b8562a'],
    [-1, '#c89040'],
    [2.6, '#8a3a5a'],
    [4.4, '#c89040'],
  ] as const) {
    bowl(e, [-0.02, COUNTER, z], 0.34, soup);
    e.dyed('#e8d8b0', () => {
      for (let i = 0; i < 3; i++)
        e.add(ball([-0.05 + 0.1 * i, COUNTER + 0.25, z + 0.1 * (i - 1)], 0.075), 'sand');
    });
  }
  tentacle(e, [0, COUNTER + 0.12, -5.5], 0.3, '#b0568a', 0.4);
  for (let i = 0; i < 5; i++)
    bowl(e, [-0.7, COUNTER + i * 0.12, -7.6], 0.32, CREAM, i % 2 ? TEAL : CREAM);
  lampMushroom(k, [-1.55, 0, -5.1], [-0.9, 3.8, -4.6], 0.95, 'fly');
  lampMushroom(k, [-1.55, 0, 2.8], [-0.9, 3.9, 2.2], 1, 'honey');
  m.lamp(-3, 2.6, -1.4, 9, 2.2, 0);
  beads(k, -DEEP.kitchen + 0.3, 8.4, 2.4, 4);
}

/** An outline like a running track, `out` from the ring's own line. */
function track(out: number, hole = false): THREE.Path {
  const { half } = RING;
  const r = RING.r + out;
  const p = hole ? new THREE.Path() : new THREE.Shape();
  p.absarc(0, half, r, 0, Math.PI, false);
  p.absarc(0, -half, r, Math.PI, TAU, false);
  p.closePath();
  return p;
}
/** A slab of the ring between two outlines, standing on y. */
function ringSlab(
  f: TownForge,
  inner: number,
  outer: number,
  y: number,
  h: number,
  colour: string,
) {
  const s = track(outer) as THREE.Shape;
  s.holes.push(track(inner, true));
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 14 });
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.4, uv.getY(i) * 0.4);
  f.dyed(colour, () => f.add(g.rotateX(-HALF).translate(RING.x, y, RING.z), 'sand'));
}

/** The diner: a ring of a counter that carries the dishes round under glass, before a great rainbow. */
export function dinerRoom(k: FoodKit, h: number, glass: number, zg: number) {
  const { metal: m, enamel: e } = k;
  const deep = DEEP.diner;
  const x = -deep;
  const high = h - 1.9;
  e.at(0, 0, zg, 0, () => shell(k, glass + 1.8, deep, high, '#1d4c50', [ORANGE, CREAM]));
  // The rainbow comes up behind the ring like a sun, and two small ones beside it.
  rainbow(e, [x + 0.24, 1.2, zg], 5.7, 0.68);
  for (const s of [-1, 1])
    rainbow(e, [x + 0.26, 0.1, zg + s * 6.6], 1.9, 0.36, [CREAM, TEAL, GOLD]);
  glow(
    k,
    new THREE.CircleGeometry(2.3, 32, 0, Math.PI).rotateY(HALF).translate(x + 0.3, 1.2, zg),
    '#ff8a3a',
    0.95,
  );
  // The ring: a fat orange foot, a cream lip, and the track in it.
  ringSlab(e, -0.42, 0.3, 0.08, COUNTER - 0.5, ORANGE);
  ringSlab(e, -0.5, 0.42, COUNTER - 0.42, 0.14, GOLD);
  ringSlab(e, -0.56, 0.6, COUNTER - 0.28, 0.24, CREAM);
  ringSlab(m, -0.24, 0.24, COUNTER - 0.03, 0.02, DARK);
  k.tubes.tube(
    track(0.45)
      .getSpacedPoints(48)
      .slice(0, -1)
      .map((p) => m.where(RING.x + p.x, COUNTER - 0.62, RING.z - p.y)),
    'rose',
    { closed: true },
  );
  for (const z of [-4, -2, 0, 2, 4]) {
    stool(k, -0.8, RING.z + z, 'violet');
    stool(k, -6.05, RING.z + z, 'violet');
  }
  // A steam organ stands in the ring: one boiler with five pipes.
  boiler(k, [RING.x, 0.1, RING.z - 3.1], 0.72, 3.9, 6.6);
  m.dyed(COPPER, () => {
    for (let i = -2; i <= 2; i++)
      m.pipe(
        [
          [RING.x, 3.2, RING.z - 3.1],
          [RING.x, 4.1, RING.z - 3.1 + i * 0.5],
          [RING.x, 6.4 - Math.abs(i) * 0.6, RING.z - 3.1 + i * 0.62],
        ],
        0.12,
        'copper',
        9,
      );
  });
  lampMushroom(
    k,
    [RING.x - 0.2, 0.08, RING.z + 3.7],
    [RING.x + 0.4, 4.9, RING.z + 2.4],
    1.45,
    'chestnut',
  );
  m.lamp(-5.4, 3.4, zg, 12, 2.6, 0);
  m.lamp(-1, 3.6, zg - 4, 10, 2, 0);
  m.lamp(x + 1.6, 5.2, zg, 9, 0.7, 0);
}

/** A glass case with a round shoulder, lit inside: what lies in it is for sale. */
function showcase(k: FoodKit, from: number, to: number, colour: string) {
  const { metal: m, enamel: e, panes } = k;
  const [mid, long] = [(from + to) / 2, to - from];
  e.dyed(colour, () => e.box([1.5, 0.95, long], [-0.7, 0, mid], 'sand', { plate: 1.6 }));
  e.dyed(CREAM, () => {
    e.box([1.56, 0.12, long + 0.06], [-0.7, 0.95, mid], 'sand', { plate: 9 });
    e.box([0.9, 0.06, long - 0.1], [-0.95, 1.72, mid], 'sand', { plate: 9 });
  });
  glow(k, new THREE.BoxGeometry(0.05, 1.3, long - 0.1).translate(-1.42, 1.75, mid), '#ffb870', 0.5);
  m.dyed(COPPER, () => {
    m.box([0.75, 0.12, long + 0.1], [-1.1, 2.42, mid], 'copper', { plate: 1.8 });
    const n = Math.round(long / 2.6);
    for (let i = 0; i <= n; i++) {
      const z = from + (i / n) * long;
      m.pipe(
        [
          [0.02, 1.05, z],
          [0, 1.7, z],
          [-0.3, 2.3, z],
          [-0.8, 2.48, z],
        ],
        0.045,
        'copper',
        6,
      );
    }
  });
  // Its round shoulder, and the upright pane under it.
  panes.add(
    new THREE.PlaneGeometry(long, 0.7).rotateY(HALF).translate(0.03, 1.4, mid),
    m.place,
    '#ffe8c8',
    0.1,
  );
  const shoulder = new THREE.PlaneGeometry(long, 0.95).rotateX(-0.85).rotateY(HALF);
  panes.add(shoulder.translate(-0.33, 2.08, mid), m.place, '#ffe8c8', 0.16);
  m.lamp(-0.5, 2.1, mid - long * 0.25, 5, 1.1, 0);
  m.lamp(-0.5, 2.1, mid + long * 0.25, 5, 1.1, 0);
}

/** The first delicatessen: a wall of bright jars, and a case of everything else. */
function jars(k: FoodKit, w: number, high: number) {
  const { metal: m, enamel: e } = k;
  shell(k, w, DEEP.jars, high, PLUM);
  const x = -DEEP.jars + 0.75;
  const LIQUID = ['#4fc0a8', '#ff8a3a', '#e0508a', '#5a8ae0', '#ffb84a'];
  for (const [i, y] of [0.9, 2.5, 4.05].entries()) {
    m.dyed('#5a3420', () => m.box([1, 0.12, 14.4], [x, y - 0.12, -1.6], 'copper', { plate: 2 }));
    const n = 12 - i;
    for (let j = 0; j < n; j++) {
      const big = 0.8 + 0.2 * Math.abs(Math.sin(j * 2.1 + i));
      jar(
        k,
        [x + 0.1, y, -8.3 + (j + 0.5) * (13.4 / n)],
        0.44 * big,
        (i === 2 ? 0.95 : 1.2) * big,
        LIQUID[(j * 2 + i) % 5],
        PICKLED[(j + i * 2) % 4],
      );
    }
  }
  for (const z of [-8.7, 5.5]) m.box([0.9, 4.4, 0.14], [x, 0, z], 'copper', { plate: 2 });
  showcase(k, -7.6, 3.6, TEAL);
  const on = 1.08;
  cheese(e, [-0.72, on, -6.9], 0.42, 0.34, '#e0a83a', 0.8);
  tentacle(e, [-0.6, on, -5.7], 0.42, '#c83a78');
  eggs(e, [-0.7, on, -4.5], 0.15, '#3f9aa8');
  spiky(e, [-0.65, on, -3.4], 0.24, '#c84a3a');
  cheese(e, [-0.72, on, -2.2], 0.42, 0.3, '#b8c0b0', 2);
  eggs(e, [-0.7, on, -1], 0.16, '#d04a80');
  tentacle(e, [-0.6, on, 0.3], 0.42, '#3a5cc8');
  spiky(e, [-0.65, on, 1.5], 0.26, GOLD);
  eggs(e, [-0.7, on, 2.7], 0.15, CREAM);
  for (let i = 0; i < 8; i++)
    e.dyed([ORANGE, '#a84a6a', GOLD][i % 3], () =>
      e.add(
        new THREE.CapsuleGeometry(0.11, 0.7, 4, 9)
          .rotateX(HALF)
          .translate(-1.05, 1.9, -6.8 + i * 1.4),
        'sand',
      ),
    );
  // Old brass scales on the case, and the great steel wheel that slices.
  m.at(-1.1, 2.54, -4.6, 0, () => {
    m.shaft([0.3, 0.2, 0.14], [0, 0, 0], 'copper', { seg: 14 });
    m.bar(V(0, 0.1, 0), V(0, 0.75, 0), 0.05, 'copper');
    m.bar(V(0, 0.75, -0.55), V(0, 0.68, 0.55), 0.04, 'copper');
    for (const [z, y] of [
      [-0.55, 0.42],
      [0.55, 0.35],
    ]) {
      m.shaft([0.12, 0.27, 0.07], [0, y, z], 'copper', { seg: 14 });
      for (const s of [-1, 1]) m.bar(V(0, y + 0.33, z), V(s * 0.24, y + 0.06, z), 0.015, 'copper');
    }
  });
  gauge(k, [-0.85, 3, 2.7], 0.3, 1);
  m.box([0.3, 0.7, 0.8], [-1.05, 2.5, 2.7], 'copper');
  lampMushroom(k, [-1.95, 0, -2.7], [-1.3, 4, -2], 1.05, 'violet');
  beads(k, -DEEP.jars + 0.3, 7.5, 2.2, 4);
  m.lamp(-3, 2.6, -5, 8, 1.6, 0);
  m.lamp(-3, 2.6, 2, 8, 1.6, 0);
}

/** The second: a smoking drum like the front of a locomotive, moon fish and hams on their hooks. */
function smokehouse(k: FoodKit, w: number, high: number) {
  const { metal: m, enamel: e } = k;
  shell(k, w, DEEP.smokehouse, high, '#8a4a2a', [TEAL, CREAM]);
  rainbow(e, [-DEEP.smokehouse + 0.24, 1.1, 5.6], 3.6, 0.5);
  // The drum lies with its door to the street.
  const [z0, r] = [-6.6, 1.95];
  outward(m, [-DEEP.smokehouse + 0.2, 2.25, z0], () => {
    m.dyed('#2a201c', () => m.shaft([r, r, 2.2], [0, 0, 0], 'iron', { seg: 34, plate: 1.4 }));
    m.dyed(COPPER, () => {
      m.hoop(r, 0.12, 2.2, 'copper', 0, TAU, 40);
      m.hoop(r * 0.66, 0.09, 2.24, 'copper', 0, TAU, 34);
      m.round(16, () => m.add(ball([r * 0.84, 2.24, 0], 0.07, [1, 1, 1], 6), 'copper'));
    });
    glow(
      k,
      new THREE.CircleGeometry(r * 0.64, 32).rotateX(-HALF).translate(0, 2.22, 0),
      '#ff5a1c',
      0.7,
    );
    m.dyed(DARK, () => {
      for (let i = -3; i <= 3; i++) {
        const q = Math.sqrt((r * 0.64) ** 2 - (i * 0.34) ** 2);
        m.bar(V(-q, 2.26, i * 0.34), V(q, 2.26, i * 0.34), 0.06, 'iron');
      }
    });
  });
  for (const s of [-1, 1])
    m.dyed(COPPER, () =>
      m.pipe(
        [
          [-4.4, 3.9, z0 + s * 0.8],
          [-4.4, 4.7, z0 + s * 0.8],
          [-4.4, high, z0 + s * 1.2],
        ],
        0.28,
        'copper',
        11,
      ),
    );
  gauge(k, [-2.98, 4.55, z0], 0.34, 2.2);
  wheel(k, [-2.98, 2.25, z0 + 2.6], 0.42);
  m.lamp(-1.8, 2.3, z0, 8, 3, 0);
  // Two rails under the ceiling, with what has hung in the smoke.
  for (const x of [-0.7, -2.9])
    m.bar(V(x, high - 0.35, -9.5), V(x, high - 0.35, 9.5), 0.07, 'iron');
  const hook = high - 0.35;
  moonfish(k, [-0.7, 3.75, -7.9], 1.25, '#4a78c0', hook);
  moonfish(k, [-0.7, 3.65, -5.7], 1.45, '#d08a2c', hook);
  moonfish(k, [-0.7, 3.8, 6.8], 1.3, '#a04a8a', hook);
  moonfish(k, [-0.7, 3.7, 9], 1.35, '#4a78c0', hook);
  for (const [z, s, c] of [
    [-2.9, 0.62, '#a8453a'],
    [-1.9, 0.7, '#7a3038'],
    [4.6, 0.66, '#a8453a'],
  ] as const)
    ham(k, [-0.7, 3.95, z], s, c, hook);
  sausages(e, V(-2.9, hook, -2.4), V(-2.9, hook, 0.2), 1.3, '#9a3f52');
  sausages(e, V(-2.9, hook, 0.2), V(-2.9, hook, 2.8), 1.1, '#b8623a');
  showcase(k, -3.4, 5.4, ORANGE);
  const on = 1.08;
  [-2.7, -1.5, 0, 1.4, 2.8, 4.4].forEach((z, i) => {
    if (i % 2) cheese(e, [-0.72, on, z], 0.45, 0.32, ['#e0a83a', '#c8b8a0', '#d87a3a'][i >> 1], i);
    else ham(k, [-0.7, on + 0.42, z], 0.55, '#a04038', on + 1);
  });
  for (let i = 0; i < 3; i++)
    cheese(
      e,
      [-1.1, 2.54 + i * 0.36, 4.3],
      0.5 - i * 0.07,
      0.34,
      i % 2 ? '#c8b8a0' : '#e0a83a',
      1.2 + i,
    );
  lampMushroom(k, [-2, 0, 3.3], [-1.5, 4, 2.2], 1.05, 'chestnut');
  // Barrels on the pavement, their lids off.
  for (const [z, c] of [
    [7.4, '#3f9aa8'],
    [9.2, '#d04a80'],
  ] as const) {
    m.dyed('#6b3a26', () =>
      m.shaft([0.55, 0.62, 1.2], [0.8, 0, z], 'copper', { seg: 18, plate: 0.8 }),
    );
    for (const y of [0.25, 0.95])
      m.at(0.8, y, z, 0, () => m.hoop(0.62, 0.04, 0, 'iron', 0, TAU, 22));
    eggs(e, [0.8, 1.14, z], 0.2, c, 9);
  }
}

const ROOMS: Record<Exclude<FoodKind, 'diner'>, (k: FoodKit, w: number, high: number) => void> = {
  kitchen,
  jars,
  smokehouse,
};
/** The ground floor of a brick house where they cook: `high` to the floor over it. */
export function foodFront(k: FoodKit, f: Front, w: number, high: number) {
  if (f.food && f.food !== 'diner') ROOMS[f.food](k, w, high - 0.4);
}

/* ── What moves ───────────────────────────────────────────── */

/** A dish: its plate, and something nobody has a name for. */
function dish(kind: number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const add = (g: THREE.BufferGeometry, colour: string) => {
    const own = g.index ? g.toNonIndexed() : g;
    own.deleteAttribute('uv');
    const c = new THREE.Color(colour);
    const n = own.attributes.position.count;
    own.setAttribute(
      'color',
      new THREE.BufferAttribute(
        Float32Array.from({ length: n * 3 }, (_, i) => [c.r, c.g, c.b][i % 3]),
        3,
      ),
    );
    parts.push(own);
  };
  add(
    new THREE.CylinderGeometry(0.36, 0.2, 0.08, 20).translate(0, 0.04, 0),
    [CREAM, TEAL, GOLD][kind],
  );
  if (kind === 0) {
    // A small planet with its ring.
    add(ball([0, 0.26, 0], 0.16, [1, 1, 1], 14), '#c84a0e');
    add(
      new THREE.TorusGeometry(0.25, 0.022, 5, 24).rotateX(HALF + 0.35).translate(0, 0.26, 0),
      '#f0d8a0',
    );
  } else if (kind === 1) {
    for (let i = 0; i < 12; i++) {
      const a = i * 0.62;
      const far = 0.2 - i * 0.013;
      add(
        ball(
          [Math.cos(a) * far, 0.14 + i * 0.022, Math.sin(a) * far],
          0.075 - i * 0.004,
          [1, 1, 1],
          7,
        ),
        '#b01858',
      );
    }
  } else
    for (let i = 0; i < 4; i++)
      add(
        ball(
          [Math.cos(i * 1.57) * 0.12, 0.16 + (i % 2) * 0.05, Math.sin(i * 1.57) * 0.12],
          0.1,
          [1, 0.85, 1],
          9,
        ),
        ['#3a5cc8', '#f0d8a0'][i % 2],
      );
  const g = mergeGeometries(parts) as THREE.BufferGeometry;
  for (const p of parts) p.dispose();
  return g;
}

/** What of the kitchens breathes and goes round, in the whole street's space. */
export function streetFood(): { meshes: THREE.Mesh[]; tick(t: number): void } {
  const house = houseOf('diner');
  const kinds = [0, 1, 2].map((kind) => {
    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.35,
    });
    // Each has a small lamp under its glass.
    mat.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * 0.75;',
      );
    };
    mat.customProgramCacheKey = () => 'street-dish';
    inNeon(inAir(mat, { key: 'street-dish', ownSand: true, flat: true }), 0.2);
    return new THREE.InstancedMesh(dish(kind), mat, DISHES / 3);
  });
  // Under glass: half a bubble with a knob on it.
  const bubble = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.35, 18, 8, 0, TAU, 0, HALF).translate(0, 0.08, 0),
    new THREE.MeshBasicMaterial({
      color: '#ffe8c8',
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    }),
    DISHES,
  );
  bubble.renderOrder = 4;
  for (const m of [...kinds, bubble]) {
    m.frustumCulled = false;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  }
  const at = (food: FoodKind, x: number, y: number, z: number) => {
    const [a, b] = inStreet(houseOf(food), x, z);
    return V(a, y, b);
  };
  const steam = smokes(
    [
      { at: at('kitchen', -3.1, 3.4, -4), wide: 0.34, high: 2.6 },
      { at: at('kitchen', -3.1, 3.4, 1.2), wide: 0.34, high: 2.6 },
      { at: at('kitchen', -0.6, 3, -2.7), wide: 0.2, high: 2.2 },
      { at: at('kitchen', -0.6, 3.2, 1.6), wide: 0.2, high: 2.2 },
      { at: at('kitchen', 0.6, 5.9, -9), wide: 0.5, high: 7 },
      { at: at('diner', RING.x, 6.2, RING.z - 3.1), wide: 0.3, high: 2.4 },
      { at: at('smokehouse', -2.6, 3.9, -6.6), wide: 0.3, high: 2 },
      { at: at('smokehouse', 0.6, 5.9, -10), wide: 0.5, high: 8 },
    ],
    '#c0a090',
    '#ffd0a0',
    0.8,
    0.14,
  );
  const [m, up] = [new THREE.Matrix4(), V(0, 1, 0)];
  const [q, one] = [new THREE.Quaternion(), V(1.25, 1.25, 1.25)];
  return {
    meshes: [...kinds, bubble, steam],
    tick(t) {
      for (let i = 0; i < DISHES; i++) {
        const [x, z, turn] = dishAt(i, t);
        const [a, b] = inStreet(house, x, z);
        m.compose(V(a, COUNTER, b), q.setFromAxisAngle(up, turn), one);
        kinds[i % 3].setMatrixAt(Math.floor(i / 3), m);
        bubble.setMatrixAt(i, m);
      }
      for (const k of [...kinds, bubble]) k.instanceMatrix.needsUpdate = true;
    },
  };
}
