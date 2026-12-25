/**
 * The great temple of the jungle (lib/art/jungle-temple.ts): seven levels of old stone climbing from
 * the red lake to the clock temple, a blue-green river falling down the middle of them, streams
 * down both sides, bridges over every fall, and a pair of lesser temples on each level.
 */

import * as THREE from 'three';
import { COURT_BACK, dice, LEVELS, TEMPLE } from '@/lib/art/jungle-land';
import {
  BELL,
  CROSSINGS,
  type Crossing,
  PAVED,
  RIVER_HALF,
  SIDE_TEMPLES,
  type SideTemple,
  STAIR,
  STREAM_HALF,
  streamAt,
  streamX,
} from '@/lib/art/jungle-temple';
import { meeting, worldTime } from '@/lib/art/super-clock';
import { Forge, type Paint } from './copper';
import { type Vine, vines } from './jungle-plants';
import { BASIN, templeRivers } from './jungle-river';
import { carved, eye, type Mover, moving, STAND, stoneRing, type Yard } from './jungle-stone';

const TAU = Math.PI * 2;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** The flower of circles, `r` across its half, in a face that looks along +z. */
function flower(y: Yard, x: number, h: number, z: number, r: number) {
  const g = new THREE.CircleGeometry(r * 0.99, 56);
  const [p, uv] = [g.attributes.position, g.attributes.uv];
  for (let i = 0; i < p.count; i++) uv.setXY(i, 2000 + p.getX(i) / r, p.getY(i) / r);
  g.translate(x, h, z + r * 0.09);
  y.stone.add(g, 'sand');
  y.at(x, h, z, STAND, () => stoneRing(y.stone, r * 1.1, r * 0.2, r * 0.3, 28));
}

/** A wall `w` thick along x, its outline given, cut through by arches from below. */
function pierced(f: Forge, outline: THREE.Shape, z: number, w: number, paint: Paint) {
  const g = new THREE.ExtrudeGeometry(outline, {
    depth: w,
    bevelEnabled: false,
    curveSegments: 14,
  });
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 13, uv.getY(i) / 9);
  g.translate(0, 0, z - w / 2);
  f.add(g, paint);
}

/** A small humped bridge over the river, just above where it falls. */
function hump(y: Yard, c: Crossing) {
  const s = new THREE.Shape();
  const top = (u: number) => c.foot + 3 + (c.y - c.foot - 3) * Math.cos((u * Math.PI) / 2);
  s.moveTo(-c.half, c.foot - 2);
  for (let i = 0; i <= 20; i++) s.lineTo(-c.half + (i / 20) * c.half * 2, top(i / 10 - 1));
  s.lineTo(c.half, c.foot - 2);
  const r = RIVER_HALF + 1;
  s.lineTo(r, c.foot - 2);
  for (let i = 0; i <= 16; i++) {
    const a = (i / 16) * Math.PI;
    s.lineTo(Math.cos(a) * r, c.foot + 1 + Math.sin(a) * (c.y - c.foot - 4.5));
  }
  s.lineTo(-r, c.foot - 2);
  pierced(y.stone, s, c.z, c.w, 'sand');
  for (const e of [-1, 1]) {
    const z = c.z + (e * c.w) / 2;
    // Its parapet, stone after stone, a lamp at each end and one on the crown.
    for (let i = 0; i <= 14; i++) {
      const u = i / 7 - 1;
      y.stone.box(
        [3.4, 3.6, 1.6],
        [u * c.half * 0.97, top(u) - 0.6, z],
        i % 2 ? 'burnt' : 'copper',
      );
    }
    for (const x of [-c.half, c.half]) {
      y.stone.box([5, 13, 5], [x, c.foot, z], 'burnt', { taper: 0.8, plate: 4 });
      y.copper.gilded(() =>
        y.copper.turned(Forge.curve(2.6, 1.1, 0, Math.PI / 2), [x, c.foot + 13, z], 'copper', {
          seg: 14,
        }),
      );
    }
    y.copper.lamp(0, c.y + 2, z + e, 30, 1.2, 10);
  }
}

/** A great bridge from temple to temple: a tall arch over the river, lesser ones either side. */
function viaduct(y: Yard, c: Crossing) {
  const s = new THREE.Shape();
  s.moveTo(-c.half, c.foot - 2);
  s.lineTo(-c.half, c.y);
  s.lineTo(c.half, c.y);
  s.lineTo(c.half, c.foot - 2);
  // From the right: two side arches, the great one, two more.
  const side = (c.half - 40) / 2;
  const holes: [number, number, number][] = [
    [40 + side * 1.5, side / 2 - 4.5, c.y - 7],
    [40 + side * 0.5, side / 2 - 4.5, c.y - 7],
    [0, 35, c.y - (c.y - c.foot > 60 ? 8 : 5)],
    [-40 - side * 0.5, side / 2 - 4.5, c.y - 7],
    [-40 - side * 1.5, side / 2 - 4.5, c.y - 7],
  ];
  for (const [x, r, high] of holes) {
    const spring = Math.max(c.foot + 4, high - r);
    s.lineTo(x + r, c.foot - 2);
    s.lineTo(x + r, spring);
    for (let i = 1; i < 14; i++) {
      const a = (i / 14) * Math.PI;
      s.lineTo(x + Math.cos(a) * r, spring + Math.sin(a) * (high - spring));
    }
    s.lineTo(x - r, spring);
    s.lineTo(x - r, c.foot - 2);
  }
  pierced(y.stone, s, c.z, c.w, 'copper');
  carved(y.stone, [c.half * 2, 5, c.w + 2.4], [0, c.y - 1, c.z], 'sand');
  for (const e of [-1, 1]) {
    const z = c.z + e * (c.w / 2 + 0.4);
    const n = Math.round(c.half / 9);
    for (let i = -n; i <= n; i++) {
      const x = (i / n) * c.half * 0.98;
      y.stone.box([2.6, 5.4, 2], [x, c.y + 4, z], 'sand', { taper: 0.8, plate: 4 });
      if (i % 3 === 0) y.copper.lamp(x, c.y + 11, z, 24, 1, 8);
    }
    y.stone.box([c.half * 2, 1.4, 2], [0, c.y + 8.6, z], 'burnt', { plate: 6 });
  }
}

/** A lit doorway or window with a round head, in a face that looks along +z. */
function arched(y: Yard, x: number, h: number, z: number, w: number, tall: number) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(-w / 2, tall - w / 2);
  s.absarc(0, tall - w / 2, w / 2, Math.PI, 0, true);
  s.lineTo(w / 2, 0);
  const g = new THREE.ShapeGeometry(s, 7);
  g.translate(x, h, z + 0.35);
  y.copper.add(g, 'window');
  for (const e of [-1, 1])
    y.stone.box([w * 0.24, tall - w * 0.4, 2.4], [x + e * w * 0.64, h, z], 'burnt', { plate: 3 });
  y.stone.box([w * 1.9, w * 0.26, 3], [x, h + tall + w * 0.06, z], 'copper', { plate: 3 });
}

/* ── The lesser temples ───────────────────────────────────── */

/** A flight of steps in front of something, `up` high, its foot `up * 1.1` out. */
function flight(y: Yard, w: number, up: number, z: number) {
  const n = Math.max(3, Math.round(up / 2.6));
  for (let i = 0; i < n; i++)
    y.stone.box(
      [w, up * (1 - i / n), (up * 1.15) / n + 0.3],
      [0, 0, z + ((i + 0.5) * up * 1.15) / n],
      i % 2 ? 'sand' : 'copper',
      { plate: 24 },
    );
}

function dome(y: Yard, r: number, h: number, seg = 32) {
  y.copper.gilded(() => {
    y.copper.turned(Forge.curve(r, 0.95, 0, Math.PI / 2), [0, h, 0], 'copper', { seg });
    y.copper.shaft([r * 0.11, 0.2, r * 0.9], [0, h + r * 0.9, 0], 'copper', { seg: 8 });
  });
}

/** Five steps of stone, lit, with a stair up the front. */
function stepped(y: Yard) {
  const s = y.stone;
  for (let k = 0; k < 5; k++) {
    const [w, d] = [88 - 15 * k, 66 - 11 * k];
    s.box([w, 11, d], [0, k * 12, 0], k % 2 ? 'copper' : 'sand', { taper: 0.95, plate: 6 });
    carved(s, [w * 0.97, 2.4, d * 0.97], [0, k * 12 + 9.8, 0], k % 2 ? 'sand' : 'copper');
    if (k < 4)
      for (const x of [-1, 1])
        for (let i = 0; i < 3 - (k >> 1); i++)
          arched(y, x * (15 + i * 9), k * 12 + 0.6, d / 2 - 0.4, 3.6, 7.6);
  }
  flight(y, 15, 48, 11);
}

const LESSER: Record<SideTemple['kind'], (y: Yard, movers: Mover[]) => void> = {
  // A hall of columns, light inside, a gold dome over the middle.
  hall(y) {
    const s = y.stone;
    s.box([84, 8, 62], [0, 0, 0], 'burnt', { taper: 0.96, plate: 7 });
    s.box([64, 25, 40], [0, 8, -3], 'sand', { plate: 6 });
    for (let i = 0; i < 8; i++) {
      const x = -33.6 + i * 9.6;
      s.shaft([2.7, 2.2, 23], [x, 8, 22], 'sand', { seg: 10, plate: 4 });
      s.box([6.4, 2.4, 6.4], [x, 30, 22], 'copper');
      if (i < 7) arched(y, x + 4.8, 8, 17.2, 5, 15);
    }
    s.box([80, 5, 58], [0, 32, 0], 'burnt', { plate: 6 });
    carved(s, [78, 6, 56], [0, 37, 0]);
    s.box([50, 9, 38], [0, 43, 0], 'sand', { taper: 0.9, plate: 6 });
    y.at(0, 0, 0, 0, () => {
      s.shaft([17, 16.4, 9], [0, 52, 0], 'copper', { seg: 24, plate: 5 });
      y.copper.shaft([15.4, 15.4, 4], [0, 60, 0], 'window', { seg: 24 });
      s.round(14, () => s.box([1.7, 4.6, 1.7], [16, 60, 0], 'burnt'));
      dome(y, 17, 64);
    });
    y.copper.lamp(0, 22, 30, 52, 1.5, 20);
    flight(y, 26, 8, 31);
  },
  // The clock temple's child: two stepped halves and a ring between them, wheels turning in it.
  ring(y, movers) {
    const s = y.stone;
    s.box([92, 6, 66], [0, 0, 0], 'burnt', { taper: 0.97, plate: 7 });
    for (const e of [-1, 1])
      for (let k = 0; k < 4; k++) {
        const [w, d] = [32 - 6 * k, 52 - 10 * k];
        s.box([w, 12, d], [e * (13 + w / 2), 6 + k * 13, 0], k % 2 ? 'copper' : 'sand', {
          taper: 0.95,
          plate: 6,
        });
        carved(s, [w * 0.98, 2.6, d * 0.98], [e * (13 + w / 2), 16.6 + k * 13, 0], 'copper');
        if (k === 0) arched(y, e * 30, 6, d / 2, 5, 9);
        if (k === 1) eye(y, e * 26, 25.4, d / 2 - 0.4, 3);
      }
    y.at(0, 46, 2, STAND, () => {
      stoneRing(s, 25, 7, 10, 26);
      y.copper.hoop(20.6, 0.7, 0, 'copper');
    });
    flight(y, 20, 9, 33);
    y.copper.lamp(0, 46, 8, 60, 1.7, 26);
    for (const [r, speed, tilt] of [
      [17, 0.22, 0.5],
      [11.5, -0.34, 1.2],
    ])
      movers.push(
        moving(
          (f) =>
            f.gilded(() => {
              f.hoop(r, 0.9, 0, 'copper', 0, TAU, 48);
              f.at(r, 0, 0, 0, () =>
                f.turned(Forge.curve(2, 1, -Math.PI / 2, Math.PI / 2), [0, 0, 0], 'copper', {
                  seg: 14,
                }),
              );
            }),
          (g, t) => {
            g.rotation.set(Math.PI / 2 + Math.sin(t * speed) * tilt, t * speed, 0);
          },
        ),
      );
  },
  // A stepped mountain with a flower on its brow and a gold cap.
  steps(y) {
    const s = y.stone;
    stepped(y);
    s.box([22, 17, 18], [0, 60, 0], 'sand', { taper: 0.92, plate: 5 });
    arched(y, 0, 60, 9, 6, 13);
    s.box([26, 3, 22], [0, 77, 0], 'burnt');
    dome(y, 9.5, 80, 24);
    y.copper.lamp(0, 68, 16, 46, 1.5, 18);
  },
  // The same mountain with its top left open: a low gold ball at each corner, nothing else.
  roof(y) {
    stepped(y);
    y.copper.gilded(() => {
      for (const x of [-12.4, 12.4])
        for (const z of [-9.4, 9.4])
          y.copper.turned(Forge.curve(1.2, 1, 0, Math.PI / 2), [x, 60.2, z], 'copper', { seg: 14 });
    });
  },
};

/** The bell, all of gold, hung from its crown at 0: bands of carving, a deep lip, a clapper. */
function bell(f: Forge) {
  const { r, high } = BELL;
  f.gilded(() => {
    f.turned(
      [
        [0.5, -4],
        [r * 0.34, -4.4],
        [r * 0.5, -6.5],
        [r * 0.56, -10],
        [r * 0.6, -high * 0.5],
        [r * 0.68, -high * 0.72],
        [r * 0.82, -high * 0.87],
        [r, -high * 0.97],
        [r, -high * 0.97],
        [r * 0.98, -high],
        [r * 0.98, -high],
        [r * 0.86, -high * 0.97],
        [r * 0.62, -high * 0.8],
        [r * 0.5, -high * 0.5],
      ],
      [0, 0, 0],
      'copper',
      { seg: 72 },
    );
    for (const [k, out] of [
      [0.3, 0.575],
      [0.36, 0.585],
      [0.66, 0.66],
      [0.7, 0.675],
    ])
      f.hoop(r * out, 0.5, -high * k, 'copper', 0, TAU, 60);
    // Discs of the sun between the bands, and a crown of six loops to hang by.
    f.round(8, () =>
      f.at(r * 0.615, -high * 0.52, 0, 0, () =>
        f.turned(Forge.curve(3, 0.5, -Math.PI / 2, Math.PI / 2), [0, 0, 0], 'copper', { seg: 16 }),
      ),
    );
    f.round(6, () => f.bar(V(1, 0.5, 0), V(5, -4.6, 0), 1, 'copper'));
    f.bar(V(0, -5, 0), V(0, -high * 0.94, 0), 0.9, 'copper');
    f.turned(Forge.curve(3.6, 1, -Math.PI / 2, Math.PI / 2), [0, -high * 0.98, 0], 'copper', {
      seg: 20,
    });
  });
}

/* ── The levels ───────────────────────────────────────────── */

function levels(y: Yard, hung: Vine[]) {
  const s = y.stone;
  const r = dice(88);
  LEVELS.forEach((l, i) => {
    const back = LEVELS[i + 1]?.front ?? COURT_BACK;
    const low = LEVELS[i - 1]?.y ?? 1;
    const rise = l.y - low;
    const [mid, deep] = [(l.front + back) / 2, l.front - back];
    s.box([l.half * 2, l.y + 30, deep + 14], [0, -30, mid - 7], i % 2 ? 'copper' : 'sand', {
      plate: 17,
    });
    carved(s, [l.half * 2 + 3, 6.5, 3], [0, l.y - 9.5, l.front + 0.6], 'sand');
    s.box([l.half * 2 + 5, 2.4, 8], [0, l.y - 2.6, l.front - 1.6], 'burnt', { plate: 8 });
    // A course of gold in the edge, and one at the foot of the face.
    y.copper.gilded(() => {
      y.copper.box([l.half * 2 + 3.6, 3.2, 3], [0, l.y - 13.2, l.front + 0.9], 'copper');
      if (i) y.copper.box([l.half * 2 - 4, 2.2, 2], [0, low + 3, l.front + 0.8], 'copper');
    });
    // The face: buttresses, a gallery of lit arches between them, and the flower by the stairs.
    for (const side of [-1, 1]) {
      const stream = streamAt(i);
      for (let x = 82; x < l.half - 34; x += 33) {
        s.box([8, rise + 3, 8], [side * x, low - 1, l.front + 3], 'burnt', {
          taper: 0.75,
          plate: 11,
        });
        if (x > 82 && x + 33 < l.half - 34)
          for (const d of [9.5, 16.5, 23.5])
            arched(y, side * (x + d), low + 6 + rise * 0.34, l.front, 4.2, 10);
      }
      if (rise > 30) flower(y, side * 98.5, low + rise * 0.47, l.front, 11.5);
      y.copper.lamp(side * 98.5, low + rise * 0.47, l.front + 12, 34, 1, 0);
      // The parapet along the edge, open at the stairs and the stream.
      for (let x = STAIR.x + STAIR.half + 6; x < l.half; x += 8) {
        if (Math.abs(x - stream) < STREAM_HALF + 5) continue;
        s.box([5.4, 4.6, 3], [side * x, l.y, l.front - 3], 'sand', { plate: 4 });
        if (r() < 0.42)
          hung.push({ at: [side * x, l.y + 0.4, l.front + 2.6], long: 8 + rise * 0.55 * r() });
      }
      // The great stairs, with walls that hold lamps.
      const n = 15;
      for (let k = 0; k < n; k++)
        s.box(
          [STAIR.half * 2, rise * (1 - k / n) + 3, STAIR.run / n + 0.4],
          [side * STAIR.x, low - 3, l.front + ((k + 0.5) * STAIR.run) / n],
          k % 2 ? 'copper' : 'sand',
          { plate: 30 },
        );
      for (const e of [-1, 1])
        for (let k = 0; k < 4; k++) {
          const x = side * (STAIR.x + e * (STAIR.half + 2.6));
          const z = l.front + ((k + 0.5) * STAIR.run) / 4;
          const h = rise * (1 - k / 4) + 5;
          s.box([5.2, h + 3, STAIR.run / 4], [x, low - 3, z], 'burnt', { plate: 12 });
          if (e > 0 || k === 3) y.copper.lamp(x, low + h + 2, z, 24, 1, 9);
        }
      // Needles in a row along the river, smaller and smaller to the eye.
      for (const z of i < 6 ? [l.front - 34, l.front - 76] : [l.front - 34]) {
        const x = side * (RIVER_HALF + 9);
        s.box([9.6, 4, 9.6], [x, l.y, z], 'burnt');
        s.box([6.6, 30, 6.6], [x, l.y + 4, z], 'sand', { taper: 0.55, plate: 9 });
        y.copper.gilded(() =>
          y.copper.box([3.8, 5.4, 3.8], [x, l.y + 34, z], 'copper', { taper: 0.05 }),
        );
        y.copper.lamp(x, l.y + 9, z + 6, 24, 1.1, 8);
      }
      // Curbs that hold the river in, and the stream.
      const from = i === 6 ? TEMPLE.z + 128 : back;
      const long = l.front - from;
      s.box([4, 4.2, long], [side * (RIVER_HALF + 2), l.y - 1, (l.front + from) / 2], 'burnt', {
        plate: 6,
      });
      if (i < 6)
        for (let z = back + 4; z < l.front - 3; z += 6)
          for (const e of [-1, 1]) {
            const x = streamX(i, z) + e * (STREAM_HALF + 1);
            s.box([2.6, 3.4, 6.4], [side * x, l.y - 1, z], 'burnt', { plate: 9 });
          }
    }
  });
  // The sill the river leaves by, and the troughs that take the streams in.
  s.box([BASIN.half * 2 + 9, 24, 7], [0, BASIN.y - 25.2, BASIN.end - 3], 'burnt', { plate: 12 });
  for (const side of [-1, 1]) {
    const [x, z] = [side * streamAt(0), LEVELS[0].front];
    for (const e of [-1, 1])
      s.box([3, 26, 26], [x + e * (STREAM_HALF + 1.4), BASIN.y - 24, z + 13], 'burnt', {
        plate: 9,
      });
    s.box([STREAM_HALF * 2 + 6, 29, 5], [x, BASIN.y - 24, z + 25], 'burnt', { plate: 9 });
  }
}

export interface GreatTemple {
  group: THREE.Group;
  update(t: number): void;
}

/** Lays its stone in `y`; what flows, hangs and turns comes back. */
export function greatTemple(y: Yard): GreatTemple {
  const hung: Vine[] = [];
  levels(y, hung);
  for (const p of PAVED)
    y.at(p.x, p.y + 0.4, p.z, 0, () => {
      const g = new THREE.CircleGeometry(p.r, 56);
      const [at, uv] = [g.attributes.position, g.attributes.uv];
      for (let i = 0; i < at.count; i++) uv.setXY(i, 2000 + at.getX(i) / p.r, at.getY(i) / p.r);
      g.rotateX(-Math.PI / 2);
      y.stone.add(g, 'sand');
      y.copper.gilded(() => y.copper.hoop(p.r * 1.02, 0.7, 0, 'copper', 0, TAU, 60));
    });
  // A lip of gold on every step of the clock temple.
  y.copper.gilded(() => {
    for (const side of [-1, 1])
      for (let k = 0; k < 6; k++) {
        const [w, d] = [150 - 19 * k, 218 - 27 * k];
        y.copper.box(
          [w * 0.96, 1.8, d * 0.97],
          [side * (37 + 2 * k + w / 2), TEMPLE.y + 30.6 + 28 * k, TEMPLE.z],
          'copper',
        );
      }
  });
  for (const c of CROSSINGS) (c.great ? viaduct : hump)(y, c);
  const group = new THREE.Group();
  group.add(...templeRivers());
  const movers: Mover[] = [];
  for (const t of SIDE_TEMPLES) {
    const mine: Mover[] = [];
    y.at(t.x, t.y, t.z, 0, () => LESSER[t.kind](y, mine));
    for (const m of mine) {
      const at = new THREE.Group();
      at.position.set(t.x, t.y + 46, t.z + 2);
      at.add(m.g);
      group.add(at);
      movers.push(m);
    }
  }
  const rung = moving(bell, (g, t) => {
    // It leans with the breath of the place, and swings out when the rings of the clock meet.
    g.rotation.x = (0.07 + 0.38 * meeting(worldTime())) * Math.sin((t * TAU) / 6.25);
  });
  const beam = new THREE.Group();
  beam.position.set(0, BELL.y, BELL.z);
  beam.add(rung.g);
  group.add(beam);
  movers.push(rung);
  y.copper.lamp(0, BELL.y - BELL.high - 6, BELL.z, 60, 1.8, 0);
  group.add(vines(hung));
  return {
    group,
    update(t) {
      for (const m of movers) m.move(m.g, t);
    },
  };
}
