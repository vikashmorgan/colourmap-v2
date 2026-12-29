/**
 * The three great bridges of the Mars city, drawn from lib/art/mars-bridges.ts (docs/specs/
 * drive-space.md, "Round 53"): the Lyre, the Eye and the Crescent, in the copper of the works, with
 * a coarse copy each for far away. Asked 2026-12-29: "The big bridges between buildings can be more
 * original, more interesting."
 */

import * as THREE from 'three';
import {
  EYE,
  eyeLid,
  eyeMiddle,
  LYRE_BAR,
  LYRES,
  longOf,
  lyreArm,
  MARS_BRIDGES,
  type MarsBridge,
  MOON,
  MOON_HOMES,
  MOON_LANTERNS,
  moonAt,
  onBridge,
} from '@/lib/art/mars-bridges';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { copperSkin, Forge, halos, nearAndFar, type Spill } from './copper';
import { porthole } from './flat-domes';
import { AIR, inAir } from './mars-air';
import { arc, type Line, prism } from './prism';
import { later } from './slices';

const HALF = Math.PI / 2;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** A run of the deck from s0 to s1: plates, a rail and a line of light along each edge, lamps. */
function deck(f: Forge, b: MarsBridge, s0: number, s1: number) {
  const l = s1 - s0;
  const x = (s0 + s1) / 2;
  const [h, w] = [b.thick, b.half];
  f.box([l, h * 0.6, w * 2], [x, -h * 0.1, 0], 'burnt', { plate: 9 });
  f.box([l, h * 0.4, w * 1.3], [x, -h * 0.5, 0], 'iron');
  for (const s of [-1, 1]) {
    f.box([l, 1.8, 2.4], [x, h * 0.5, s * w], 'sand');
    f.box([l, 0.9, 0.9], [x, -h * 0.22, s * (w + 0.3)], 'neon');
    for (let d = 12; d < l; d += 24) {
      f.bar(V(s0 + d, h * 0.5, s * w), V(s0 + d, h * 0.5 + 8, s * w), 0.8, 'iron');
      f.lamp(s0 + d, h * 0.5 + 9, s * w, 26, 0.8, 7);
    }
  }
}

const steps = (a: number, b: number, n: number) =>
  Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

/* ── The Lyre ──────────────────────────────────────────────── */

/** Round arches under the deck from pillar to pillar, and the lyres over it. */
function lyreBridge(f: Forge, b: MarsBridge) {
  deck(f, b, 0, longOf(b));
  const feet = steps(0, 4, 4).map((i) => i * b.every);
  for (const [i, s] of feet.entries()) {
    const to = feet[i + 1] ?? longOf(b);
    const r = (to - s) / 2 - 7;
    // The arch: a slim bow, its corners open but for rings that shrink toward the crown.
    if (r > 40)
      f.at(s + r + 7, -b.y, 0, 0, () => {
        const rise = b.y - 74;
        const bow = (k: number): Line =>
          arc(1, 0, 0, Math.PI, 26).map(([x, y]) => [x * (r + k), 66 + y * (rise + k)]);
        for (const z of [-10, 10])
          f.at(0, 0, z, 0, () => {
            prism(f, bow(0), bow(5), 5, 'copper', { across: 1, through: 1 });
            for (const t of [-1, 1])
              for (const [x, y, q] of [
                [r * 0.88, b.y - 19, 12],
                [r * 0.63, b.y - 12, 5.6],
              ])
                f.at(t * x, y, 0, new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), HALF), () =>
                  f.hoop(q, 1.5, 0, 'sand', 0, Math.PI * 2, 24),
                );
          });
      });
    if (!i) continue;
    // The pillar, waisted, a collar where the arches spring.
    f.turned(
      [
        [13, 0],
        [10, 10],
        [6.4, 40],
        [7, 62],
        [11, 72],
        [11, 72],
        [8, 78],
        [7, b.y - 6],
      ],
      [s, -b.y, 0],
      'burnt',
      { seg: 20, plate: 8 },
    );
    f.at(s, -b.y + 72, 0, 0, () => f.hoop(11.4, 0.9, 0, 'neon', 0, Math.PI * 2, 24));
  }
  for (const y of LYRES)
    f.at(y.s, 0, 0, HALF, () => {
      const us = steps(0, 1, 26);
      for (const s of [-1, 1]) {
        const edge = (k: number): Line =>
          us.map((u) => {
            const [w, up] = lyreArm(y, u);
            // Thick in the belly, thin at the neck and the tip.
            return [s * (w + k * (1.4 + 3.4 * Math.sin(Math.PI * Math.min(1, u * 1.2)))), up];
          });
        prism(f, edge(-1), edge(1), 8, 'copper', { across: 1, through: 1, ends: true, plate: 7 });
        f.pipe(
          us
            .filter((_, i) => i % 2 === 0)
            .map((u) => {
              const [w, up] = lyreArm(y, u);
              return [s * (w + 5.4 * Math.sin(Math.PI * Math.min(1, u * 1.1)) + 1), up, 0];
            }),
          0.9,
          'neon',
          4,
        );
        const [tip, high] = lyreArm(y, 1);
        f.shaft([3.4, 0.4, 8], [s * tip, high, 0], 'sand', { seg: 14 });
        f.lamp(s * tip, high + 3, 0, 40, 1, 16);
        // The foot, clasping the deck's edge.
        f.box([9, 14, 16], [s * 19, -7, 0], 'burnt', { taper: 0.8 });
      }
      // The bar, a round window at its middle, and the strings the pulse runs down.
      const [w, up] = lyreArm(y, LYRE_BAR);
      f.bar(V(-w, up, 0), V(w, up, 0), 4.6, 'sand', 8);
      for (const t of [-1, 1])
        f.at(0, up, t * 3.6, t > 0 ? -HALF : HALF, () => porthole(f, y.w * 0.13));
      f.lamp(0, up, 0, 60, 1.4, y.w * 0.7);
      for (let i = -3; i <= 3; i++) {
        const x = (i / 3) * w * 0.8;
        const foot = (i / 3) * 13;
        f.bar(V(x, up, 0), V(foot, 4, 0), 0.75, 'neon');
      }
    });
}

/* ── The Eye ───────────────────────────────────────────────── */

function eyeBridge(f: Forge, b: MarsBridge) {
  const [s0, s1] = b.free;
  const mid = eyeMiddle(b);
  const rim = EYE.r + EYE.thick;
  deck(f, b, 0, mid - rim + 1);
  deck(f, b, mid + rim - 1, longOf(b));
  // The two lids, thickest in the middle.
  const ss = steps(s0, s1, 40);
  for (const k of [-1, 1]) {
    const edge = (off: number): Line =>
      ss.map((s) => {
        const u = Math.sin((Math.PI * (s - s0)) / (s1 - s0));
        return [s, k * (eyeLid(b, s) + off * (2 + 3.4 * u))];
      });
    for (const z of [-b.half + 2, b.half - 2])
      f.at(0, 0, z, 0, () => {
        prism(f, edge(-1), edge(1), 4, 'copper', { across: 1, through: 1, plate: 8 });
        f.pipe(
          ss
            .filter((_, i) => i % 2 === 0)
            .map((s) => [
              s,
              k * (eyeLid(b, s) - 3 - 2 * Math.sin((Math.PI * (s - s0)) / (s1 - s0))),
              0,
            ]),
          0.7,
          'neon',
          4,
        );
      });
    // Lashes: ribs from the deck to the lid, leaning out from the ring; ties across.
    for (let i = 1; i < 20; i++) {
      const s = s0 + ((s1 - s0) * i) / 20;
      const lid = k * eyeLid(b, s);
      f.bar(V(s, lid, -b.half + 2), V(s, lid, b.half - 2), 1.8, 'sand');
      const from = s < mid ? Math.min(s + 9, mid - rim) : Math.max(s - 9, mid + rim);
      if (Math.abs(s - mid) < rim + 2 || Math.abs(lid) < 7) continue;
      for (const z of [-b.half + 2, b.half - 2])
        f.bar(V(from, k * b.thick * 0.4, z), V(s, lid, z), 1.5, 'sand', 5);
    }
  }
  // The ring: a gallery with windows round its rim, light round the opening.
  const lay = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), HALF);
  f.at(mid, 0, 0, lay, () => {
    const [r, w] = [EYE.r, b.half + 3];
    f.turned(
      [
        [r, -w],
        [r + EYE.thick, -w * 0.86],
        [r + EYE.thick, -w * 0.86],
        [r + EYE.thick, w * 0.86],
        [r + EYE.thick, w * 0.86],
        [r, w],
        [r, w],
        [r - 1, 0],
        [r, -w],
      ],
      [0, 0, 0],
      'burnt',
      { seg: 56, plate: 8 },
    );
    for (const y of [-w, w]) {
      f.hoop(r + EYE.thick * 0.6, 1.9, y * 0.96, 'sand', 0, Math.PI * 2, 60);
      f.hoop(r + 0.6, 1, y * 1.02, 'neon', 0, Math.PI * 2, 60);
      f.hoop(r - 0.6, 0.6, y * 0.4, 'neon', 0, Math.PI * 2, 60);
    }
    f.round(18, () => {
      f.at(r + EYE.thick + 0.2, 0, 0, 0, () => porthole(f, 3.6));
      for (const y of [-w * 0.62, w * 0.62]) f.box([1.4, 2, 7], [r + EYE.thick, y, 0], 'copper');
    });
  });
  f.lamp(mid, 0, 0, 110, 1.8, 74);
  for (const k of [-1, 1]) f.lamp(mid, k * EYE.lid * 0.8, 0, 60, 1, 0);
}

/* ── The Crescent ──────────────────────────────────────────── */

/** A house of the bridge: a drum with round windows, a dome, a lit ring at its brow. */
function home(f: Forge, r: number) {
  f.shaft([r, r * 0.98, r * 0.8], [0, 0, 0], 'burnt', { seg: 24, plate: 5 });
  f.round(8, () => f.at(r, r * 0.42, 0, 0, () => porthole(f, r * 0.17)));
  f.hoop(r * 1.02, r * 0.05, r * 0.82, 'neon', 0, Math.PI * 2, 28);
  f.turned(Forge.curve(r * 1.04, 0.86, 0.04, HALF, 9), [0, r * 0.84, 0], 'copper', {
    seg: 26,
    plate: 5,
  });
  f.shaft([r * 0.16, r * 0.1, r * 0.3], [0, r * 1.7, 0], 'sand', { seg: 10 });
  f.lamp(0, r * 0.5, r * 1.6, r * 3, 0.9, 0);
}

function crescentBridge(f: Forge, b: MarsBridge) {
  deck(f, b, 0, longOf(b));
  const [s0, s1] = b.free;
  const ss = steps(s0, s1, 48);
  const edge = (high: number): Line => ss.map((s) => [s, moonAt(b, s, high)]);
  // The moon leans on nothing: one clean blade, light along its inner edge.
  prism(f, edge(MOON.under), edge(MOON.over), 9, 'sand', { across: 2, through: 1, plate: 9 });
  for (const z of [-5, 5])
    f.at(0, 0, z, 0, () => {
      const rim = (h: number, up: number): [number, number, number][] =>
        ss.filter((_, i) => i % 2 === 0).map((s) => [s, moonAt(b, s, h) + up, 0]);
      f.pipe(rim(MOON.over, 0), 1.3, 'copper', 6);
      f.pipe(rim(MOON.under, -0.6), 0.9, 'neon', 4);
    });
  const mid = (s0 + s1) / 2;
  // Three round windows in the thick of it, the middle one great.
  for (const [d, r] of [
    [0, 9],
    [-38, 6],
    [38, 6],
  ]) {
    const s = mid + d;
    const y = (moonAt(b, s, MOON.under) + moonAt(b, s, MOON.over)) / 2;
    for (const t of [-1, 1])
      f.at(s, y, t * 4.8, t > 0 ? -HALF : HALF, () => porthole(f, r, d === 0));
    f.lamp(s, y, 0, 50, 1, r * 3);
  }
  for (let i = 1; i < 18; i++) {
    const s = s0 + ((s1 - s0) * i) / 18;
    for (const z of [-1, 1])
      f.bar(
        V(s, moonAt(b, s, MOON.under), z * 3),
        V(s, b.thick / 2, z * (b.half - 1)),
        0.9,
        'iron',
      );
  }
  for (const h of MOON_HOMES) f.at(h.s, b.thick * 0.4, 0, 0, () => home(f, h.r * 0.92));
  // The lanterns under it: drops of glass in copper, on stems.
  for (const { s, r, drop } of MOON_LANTERNS)
    f.at(s, -drop, 0, 0, () => {
      f.bar(V(0, r * 0.7, 0), V(0, drop - b.thick / 2, 0), 1.8, 'iron', 6);
      f.turned(Forge.curve(r, 0.8, 0, HALF, 7), [0, 0, 0], 'copper', { seg: 22, plate: 5 });
      f.turned(Forge.curve(r * 0.9, 1.25, -HALF, 0, 7), [0, 0, 0], 'amber', { seg: 18 });
      f.hoop(r, r * 0.09, 0, 'sand', 0, Math.PI * 2, 26);
      f.round(6, () =>
        f.pipe(
          [
            [r * 0.95, 0, 0],
            [r * 0.72, -r * 0.8, 0],
            [0.3, -r * 1.24, 0],
          ],
          r * 0.05,
          'sand',
          4,
        ),
      );
      f.shaft([0.4, r * 0.12, r * 0.4], [0, -r * 1.6, 0], 'sand', { seg: 8 });
      f.lamp(0, -r * 0.4, 0, r * 5, 1.4, r * 2.8);
    });
}

const BUILD = { lyre: lyreBridge, eye: eyeBridge, crescent: crescentBridge } as const;

export function skyBridges(): THREE.Group {
  const group = new THREE.Group();
  const sun = V(...MARS_LIGHT);
  const metal = inAir(copperSkin(), { key: 'cliff' });
  const dress = (m: THREE.Material) => {
    if (!m.userData.air) inAir(m, { key: `cliff-${m.type}` });
  };
  const spills: Spill[] = [];
  for (const b of MARS_BRIDGES) {
    const one = new THREE.Group();
    one.userData.bridge = b.kind;
    // Its lamps shine from the first; the metal takes its turn (slices.ts).
    group.add(one);
    later(() => {
      const [dx, dz] = [b.to[0] - b.from[0], b.to[1] - b.from[1]];
      const made = nearAndFar(
        (f) => f.at(b.from[0], b.y, b.from[1], -Math.atan2(dz, dx), () => BUILD[b.kind](f, b)),
        sun,
        [],
        metal,
        V(...onBridge(b, longOf(b) / 2)),
        longOf(b) / 2,
        dress,
      );
      one.add(made.works);
      spills.push(...made.spills);
    });
  }
  later(() => group.add(halos(spills, AIR.uAirT)));
  return group;
}
