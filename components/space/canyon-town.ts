/**
 * The town in the canyon (docs/specs/drive-canyon-race.md, "Where people live"): dark metal houses of
 * terraces under domes, blocks of old machinery people moved into, half domes out of the cliff with
 * walks between them, and thin towers. Asked 2026-12-28: "dark metal domes with terraces in some part
 * of the canyon, like a zone of inhabitation, and buildings inspired by the images I gave you". Where
 * they stand is lib/art/space-canyon-town.ts; the dome is the Mars Rally's (rally-mines.ts).
 */

import * as THREE from 'three';
import { MARS_GROUND } from '@/lib/art/space';
import { besideCanyon, canyonAt, canyonProfile, faceAt } from '@/lib/art/space-canyon-land';
import { decksOf, HOMES, type Home, homeOff } from '@/lib/art/space-canyon-town';
import { beside, rail, settle, stairs, V } from './canyon-mine';
import { Forge, halos, type Tone } from './copper';
import { AIR } from './mars-air';
import { chance } from './mars-land';
import { mineDome } from './rally-mines';
import { later } from './slices';

/** Dark metal, brown where the dust lies on it. */
export const DARK: Record<Tone, string> = {
  sand: '#74634f',
  copper: '#473a32',
  burnt: '#322a26',
  iron: '#1f1b19',
};
/** The machine blocks: the same metal under old orange paint. */
const PAINTED: Record<Tone, string> = {
  sand: '#7e5434',
  copper: '#633a25',
  burnt: '#3d2b22',
  iron: '#221c19',
};

const TAU = Math.PI * 2;
const HALF = Math.PI / 2;
/** Which way a home looks: its -x to the way. */
const turnOf = (h: Home) => (h.side > 0 ? 0 : Math.PI);

/** A railing round a deck, open where the stairs come up. */
function ring(f: Forge, r: number, y: number, open = 0.16) {
  const [from, arc] = [Math.PI + open, TAU - open * 2];
  for (const h of [1.1, 2.2]) f.hoop(r, 0.13, y + h, 'sand', from, arc, 40);
  const n = Math.round(r * 1.5);
  for (let i = 0; i <= n; i++) {
    const a = from + (arc * i) / n;
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
    f.bar(V(x, y, z), V(x, y + 2.2, z), 0.14, 'iron');
  }
}

/** Gold windows in the side of a drum that looks to the way, dark ones among them. */
function panes(f: Forge, r: number, y: number, h: number, seed: number) {
  const n = Math.max(6, Math.round(r * 0.85));
  const c = chance(seed);
  for (let i = 0; i < n; i++) {
    const a = Math.PI + ((i - (n - 1) / 2) / n) * 3.9;
    const lit = c() < 0.72;
    const wide = Math.min(2.6, (r * 3.9) / n - 0.7);
    f.at(Math.cos(a) * r, y, Math.sin(a) * r, -a, () => {
      f.box([0.35, h, wide], [0.05, 0, 0], lit ? 'window' : 'iron');
      f.box([0.6, 0.25, wide + 0.5], [0.1, h, 0], 'sand');
    });
  }
}

/** Three round decks one on the other, each a house with a walk round it, and a dome on top. */
export function terraces(f: Forge, r: number, seed: number) {
  const decks = decksOf(r);
  const c = chance(seed);
  const seg = 36;
  f.shaft([r * 1.2, r * 1.12, 12], [0, -11, 0], 'burnt', { seg, plate: 4 });
  let low = 0.8;
  decks.forEach((d, i) => {
    const wall = d.r - r * 0.16;
    const high = d.y - low;
    f.shaft([wall * 1.02, wall, high], [0, low, 0], i === 1 ? 'copper' : 'burnt', {
      seg,
      plate: 3,
    });
    panes(f, wall * 1.012, low + high * 0.3, high * 0.42, seed + i);
    // The deck: a saucer with a thick lip, wider than the wall under it.
    f.turned(
      [
        [wall * 0.98, d.y - 1.5],
        [d.r + 0.3, d.y - 0.75],
        [d.r + 0.3, d.y - 0.75],
        [d.r + 0.3, d.y],
        [d.r + 0.3, d.y],
        [0.01, d.y],
      ],
      [0, 0, 0],
      i === 1 ? 'burnt' : 'copper',
      { seg, plate: 3 },
    );
    ring(f, d.r, d.y);
    // Brackets under the lip.
    f.round(14, () =>
      f.bar(V(wall, d.y - high * 0.55, 0), V(d.r - 0.2, d.y - 0.9, 0), 0.3, 'iron'),
    );
    // What stands about on it: a flask, a bench, a lamp on a pole.
    for (const k of [-1, 1]) {
      const a = Math.PI + k * (0.7 + 0.7 * c());
      const [x, z] = [Math.cos(a) * (d.r - 1), Math.sin(a) * (d.r - 1)];
      f.bar(V(x, d.y, z), V(x, d.y + 4.2, z), 0.16, 'iron');
      f.shaft([0.55, 0.35, 0.8], [x, d.y + 3.6, z], 'neon', { seg: 8 });
      f.lamp(x, d.y + 3.8, z, 18, 1.1, 6);
    }
    low = d.y;
  });
  const top = decks[2];
  f.at(0, top.y, 0, 0, () => mineDome(f, r * 0.5, seed, 0.72));
  // Stairs along the wall up to the first deck, off the way, and from each deck to the next.
  f.at(-decks[0].r - 1.5, 0, 0, HALF, () => stairs(f, -1, decks[0].y + 0.3, 0, 2.8, -1));
  for (let i = 0; i < 2; i++) {
    const [a, b] = [decks[i], decks[i + 1]];
    const n = 9;
    for (let k = 0; k < n; k++) {
      const u = (k + 0.5) / n;
      const at = Math.PI + (i ? -1 : 1) * (0.95 + u * 0.75);
      const x = a.r - r * 0.16 + 0.9;
      f.at(Math.cos(at) * x, a.y + (b.y - a.y) * u, Math.sin(at) * x, -at, () =>
        f.box([1.9, 0.25, 1.5], [0, 0, 0], 'sand'),
      );
    }
  }
  // Flasks and a pipe behind, and a mast with a blinking light.
  for (const [x, z, h] of [
    [r * 0.72, r * 0.95, r * 0.8],
    [r * 0.95, -r * 0.7, r * 0.6],
  ]) {
    f.shaft([r * 0.17, r * 0.17, h], [x, -1, z], 'copper', { seg: 16, plate: 2 });
    f.turned(Forge.curve(r * 0.17, 0.7, 0, HALF, 5), [x, h - 1, z], 'sand', { seg: 16 });
    f.hoop(r * 0.18, 0.22, h * 0.55, 'iron', 0, TAU, 18);
  }
  const peak = top.y + r * 0.42;
  f.bar(V(r * 0.12, peak, 0), V(r * 0.12, peak + r * 0.75, 0), 0.24, 'iron');
  f.bar(V(r * 0.12, peak + r * 0.5, -1.6), V(r * 0.12, peak + r * 0.54, 1.6), 0.14, 'iron');
  f.lamp(r * 0.12, peak + r * 0.76, 0, 12, 0.8, 5, 2.4);
}

/** A tall block of old machinery on legs, leaning a little, with balconies, pipes and lit rooms. */
export function works(f: Forge, r: number, seed: number) {
  const c = chance(seed);
  const lean = new THREE.Quaternion().setFromEuler(
    new THREE.Euler((c() - 0.5) * 0.06, 0, 0.035 + 0.03 * c()),
  );
  const legs = r * 0.5;
  for (const x of [-0.75, 0.75])
    for (const z of [-0.8, 0.8]) {
      f.bar(V(x * r * 1.1, -9, z * r * 1.1), V(x * r * 0.9, legs + 2, z * r * 0.9), 1.6, 'iron');
      f.box([4.4, 3, 4.4], [x * r * 1.08, -2, z * r * 1.08], 'burnt', { taper: 0.8, plate: 2 });
    }
  f.truss(V(-r * 0.8, 1, -r * 0.8), V(-r * 0.7, legs, r * 0.7), 1.8, 0.4, 'burnt');
  f.at(0, legs, 0, lean, () => {
    let y = 0;
    let wide = r * 0.92;
    let z0 = 0;
    for (let i = 0; i < 4; i++) {
      const high = r * (0.42 + 0.3 * c());
      const long = wide * (0.95 + 0.3 * c());
      f.box(
        [wide * 2, high, long * 2],
        [0, y, z0],
        (['copper', 'burnt', 'sand', 'copper'] as const)[i],
        {
          taper: 0.97,
          plate: 4,
        },
      );
      f.box([wide * 2.14, 0.9, long * 2.1], [0, y + high - 0.5, z0], 'iron', { plate: 5 });
      // Boxes, fins and vents hung on the face, and between them the rooms with their light on.
      const face = -wide - 0.1;
      for (let k = 0; k < 6; k++) {
        const z = z0 + (c() * 2 - 1) * long * 0.8;
        const h = high * (0.2 + 0.4 * c());
        f.box(
          [0.8 + 1.6 * c(), h, 1.4 + 3 * c()],
          [face, y + c() * (high - h), z],
          k % 2 ? 'burnt' : 'iron',
        );
      }
      const n = 4 + Math.floor(3 * c());
      for (let k = 0; k < n; k++) {
        if (c() < 0.3) continue;
        const z = z0 + ((k + 0.5) / n - 0.5) * long * 1.7;
        f.box([0.5, high * 0.24, 1.7], [face - 0.1, y + high * 0.5, z], 'window');
        f.box([0.9, 0.3, 2.3], [face - 0.2, y + high * 0.75, z], 'iron');
      }
      if (i < 3) {
        // A balcony on its brackets, one end farther out than the other.
        const [a, b] = [z0 - long * (0.4 + 0.5 * c()), z0 + long * (0.4 + 0.5 * c())];
        f.box([3.4, 0.4, b - a], [face - 1.6, y + high * 0.2, (a + b) / 2], 'burnt', { plate: 2 });
        rail(f, face - 3.2, y + high * 0.2 + 0.4, a, b);
        for (const z of [a + 1, b - 1])
          f.bar(V(face - 3, y + high * 0.2, z), V(face, y - high * 0.1, z), 0.35, 'iron');
        f.lamp(face - 3, y + high * 0.2 + 3.4, a + 1.5, 22, 1.2, 7);
      }
      y += high;
      wide *= 0.78 + 0.14 * c();
      z0 += (c() - 0.5) * r * 0.3;
    }
    // Pipes down its sides, a crane's arm and the mast.
    for (const k of [-1, 1])
      f.pipe(
        [
          [-r * 0.5, y * 0.9, k * r * 0.5],
          [-r * 0.7, y * 0.86, k * r * 1.1],
          [-r * 0.7, y * 0.4, k * r * 1.16],
          [-r * 0.6, -legs, k * r * 1.2],
        ],
        0.7,
        k > 0 ? 'copper' : 'iron',
        8,
      );
    f.truss(V(0, y, z0), V(-r * 1.25, y + r * 0.42, z0 + r * 0.5), 1.6, 0.35, 'copper');
    f.bar(
      V(-r * 1.25, y + r * 0.42, z0 + r * 0.5),
      V(-r * 1.25, y - r * 0.5, z0 + r * 0.5),
      0.12,
      'iron',
    );
    f.shaft([1.3, 1, 1.8], [-r * 1.25, y - r * 0.62, z0 + r * 0.5], 'burnt', { seg: 10 });
    f.bar(V(r * 0.2, y, z0), V(r * 0.2, y + r * 1.1, z0), 0.3, 'iron');
    f.lamp(r * 0.2, y + r * 1.12, z0, 14, 0.9, 6, 2.1);
  });
}

/** Half a dome out of the rock on a round balcony, props under it. */
export function cliffHome(f: Forge, r: number, seed: number) {
  f.turned(
    [
      [r * 0.3, -r * 0.55],
      [r * 1.2, -0.8],
      [r * 1.2, -0.8],
      [r * 1.2, 0],
      [r * 1.2, 0],
      [0.01, 0],
    ],
    [0, 0, 0],
    'burnt',
    { seg: 30, plate: 3 },
  );
  ring(f, r * 1.17, 0, 0);
  f.shaft([r * 0.9, r * 0.88, r * 0.42], [0, 0, 0], 'copper', { seg: 30, plate: 3 });
  panes(f, r * 0.9, r * 0.12, r * 0.2, seed);
  f.at(0, r * 0.4, 0, 0, () => mineDome(f, r * 0.84, seed, 0.62));
  for (const z of [-0.7, 0, 0.7])
    f.bar(V(-r * 0.8, -1, z * r), V(r * 0.5, -r * 1.3, z * r * 0.8), 0.6, 'iron');
  f.lamp(-r * 1.05, 3.4, 0, 26, 1.4, 8);
}

/** A thin tower with saucers on it, each a room with light all round. */
export function spire(f: Forge, r: number, seed: number) {
  const c = chance(seed);
  const high = r * (9 + 2 * c());
  f.shaft([r * 1.5, r, 12], [0, -9, 0], 'burnt', { seg: 18, plate: 3 });
  f.shaft([r * 0.62, r * 0.34, high], [0, 2, 0], 'copper', { seg: 16, plate: 3 });
  [0.42, 0.68, 0.93].forEach((u, i) => {
    const [y, w] = [high * u, r * (1.75 - i * 0.42)];
    f.turned(
      [
        [r * 0.4, y - w * 0.4],
        [w, y - 0.6],
        [w, y - 0.6],
        [w, y],
        [w, y],
        [w * 0.8, y],
        [w * 0.8, y],
        [w * 0.74, y + w * 0.34],
        [w * 0.74, y + w * 0.34],
        [w * 0.9, y + w * 0.36],
        [r * 0.3, y + w * 0.62],
      ],
      [0, 0, 0],
      i % 2 ? 'burnt' : 'copper',
      { seg: 24, plate: 2.4 },
    );
    panes(f, w * 0.79, y + w * 0.06, w * 0.2, seed + i);
    ring(f, w * 0.97, y, 0);
  });
  f.round(3, () =>
    f.pipe(
      [
        [r * 0.7, -4, 0],
        [r * 0.62, high * 0.2, 0],
        [r * 0.5, high * 0.4, 0],
      ],
      0.35,
      'iron',
      6,
    ),
  );
  f.bar(V(0, high * 1.02, 0), V(0, high * 1.24, 0), 0.22, 'iron');
  f.lamp(0, high * 1.25, 0, 14, 0.9, 6, 2.8);
  f.lamp(-r * 1.6, high * 0.44, 0, 24, 1.1, 7);
}

/** Boards on two beams from one place to another, with a rail on both sides. It sags. */
function walk(f: Forge, a: THREE.Vector3, b: THREE.Vector3) {
  const n = Math.max(4, Math.round(a.distanceTo(b) / 2.2));
  const side = V(b.z - a.z, 0, a.x - b.x).setLength(1.3);
  const at = (i: number, k = 0, up = 0) => {
    const u = i / n;
    return a
      .clone()
      .lerp(b, u)
      .addScaledVector(side, k)
      .add(V(0, up - 5 * u * (1 - u), 0));
  };
  for (let i = 0; i <= n; i++) {
    f.bar(at(i, -1), at(i, 1), 0.7, i % 3 ? 'burnt' : 'copper');
    for (const k of [-1, 1]) {
      if (i % 2 === 0) f.bar(at(i, k), at(i, k, 2.2), 0.13, 'iron');
      if (i < n) f.bar(at(i, k, 2.2), at(i + 1, k, 2.2), 0.12, 'sand');
      if (i < n) f.bar(at(i, k, -0.4), at(i + 1, k, -0.4), 0.34, 'iron');
    }
  }
}

/** Where a cliff home's floor is, `out` metres in front of the rock's face. */
function perch(h: Home, along = 0, out = 0): THREE.Vector3 {
  const s = h.s + along;
  const [x, z] = besideCanyon(s, h.side * (faceAt(h.s, h.side, h.out) - out));
  return V(x, canyonProfile(h.s, 0) + h.out, z);
}

/** Walks from each cliff home to the next on that wall, and a ladder down from the lowest. */
function walks(f: Forge) {
  const up = HOMES.filter((h) => h.kind === 'cliff');
  up.forEach((a, i) => {
    const b = up[i + 1];
    if (b && b.side === a.side && b.s - a.s < 90)
      walk(f, perch(a, a.r * 0.9, a.r * 0.5), perch(b, -b.r * 0.9, b.r * 0.5));
    const top = perch(a, -a.r * 0.7, a.r * 0.5);
    const foot = perch(a, -a.r * 0.7, a.r * 0.5 + 9);
    foot.y = canyonProfile(a.s, a.side * (faceAt(a.s, a.side, a.out) - a.r * 0.5 - 9));
    const run = V(foot.z - top.z, 0, top.x - foot.x).setLength(0.7);
    for (const k of [-1, 1])
      f.bar(
        top.clone().addScaledVector(run, k),
        foot.clone().addScaledVector(run, k),
        0.2,
        'burnt',
      );
    const n = Math.round(top.distanceTo(foot) / 1.4);
    for (let j = 1; j < n; j++) {
      const p = top.clone().lerp(foot, j / n);
      f.bar(p.clone().addScaledVector(run, -1), p.clone().addScaledVector(run, 1), 0.12, 'iron');
    }
  });
  // Small lamps on wires over the yards, from house to house.
  const low = HOMES.filter((h) => h.kind !== 'cliff');
  low.forEach((a, i) => {
    const b = low[i + 1];
    if (!b || b.side !== a.side || b.s - a.s > 70) return;
    const end = (h: Home): [number, number, number] => {
      const [x, z] = besideCanyon(h.s, homeOff(h) - h.side * h.r * 0.5);
      return [x, canyonProfile(h.s, homeOff(h)) + (h.kind === 'spire' ? 21 : h.r * 1.05), z];
    };
    const [p, q] = [end(a), end(b)];
    f.cable(p, q, 5, 0.1);
    for (let k = 1; k < 8; k++) {
      const u = k / 8;
      const [x, y, z] = p.map((v, j) => v + (q[j] - v) * u);
      const drop = y - 20 * u * (1 - u);
      f.shaft([0.3, 0.42, 0.7], [x, drop - 0.9, z], 'neon', { seg: 7 });
      if (k % 2) f.lamp(x, drop - 1, z, 12, 0.7, 3.4);
    }
  });
}

export function townView(): THREE.Group {
  const group = new THREE.Group();
  group.position.y = MARS_GROUND;
  const spills: Forge['spills'] = [];
  const lot = (name: string, tones: Record<Tone, string>, build: (f: Forge) => void) =>
    later(() => {
      const f = new Forge(false, tones);
      build(f);
      spills.push(...settle(group, f, name));
    });
  const make = { terraces, works, spire };
  // By yard, so what is behind you is not drawn.
  for (const [from, to] of [
    [0, 1330],
    [1330, 9999],
  ])
    for (const side of [1, -1] as const)
      for (const painted of [false, true]) {
        const list = HOMES.filter(
          (h) => h.side === side && h.s > from && h.s < to && (h.kind === 'works') === painted,
        );
        if (!list.length) continue;
        lot(painted ? 'works' : 'homes', painted ? PAINTED : DARK, (f) => {
          for (const h of list) {
            if (h.kind === 'cliff')
              f.at(...perch(h, 0, h.r * 0.35).toArray(), canyonAt(h.s).yaw + turnOf(h), () =>
                cliffHome(f, h.r, h.seed),
              );
            else {
              const { kind } = h;
              beside(f, h.s, homeOff(h), 0, turnOf(h), () => make[kind](f, h.r, h.seed));
            }
          }
        });
      }
  lot('walks', DARK, walks);
  later(() => group.add(halos(spills, AIR.uAirT)));
  return group;
}
