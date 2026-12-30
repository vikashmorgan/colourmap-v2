/**
 * The jukebox (docs/specs/drive-biker-bar.md): "vintage badass real, a touch of 60s Americana n
 * rocknroll. Jukebox" (2026-12-29). Chrome and light in the shape of a ship's intake, fed by the old
 * ship's heart through one glass pipe. Its records stand in a fan behind the glass, and one of them
 * has no name.
 */

import * as THREE from 'three';
import { ball, box, inAt, LOOKS, lathe } from '@/components/jazz/furniture';
import { lit } from '@/components/jazz/neon';
import { bend, type Kit, place, STUFF, type Stuff, tube, V } from '@/components/lake/kit';

export const JUKE = { half: 0.52, high: 1.62, deep: 0.3 } as const;
const CHROME: Stuff = { colour: '#d8c8ae', metal: 1, rough: 0.09, wood: -1 };
const WALNUT: Stuff = { colour: '#4a1c0c', metal: 0, rough: 0.18, wood: 1 };
const LABELS = ['#b5341a', '#c98a2a', '#c4ae86', '#2f6a5c', '#8a2412'];

/** An arch: straight sides from the floor, half a circle over them. */
const arch = (half: number, high: number, foot = 0, n = 28): [number, number][] => [
  [-half, foot],
  ...Array.from({ length: n + 1 }, (_, i): [number, number] => {
    const a = Math.PI * (1 - i / n);
    return [Math.cos(a) * half, high - half + Math.sin(a) * half];
  }),
  [half, foot],
];
const shape = (pts: [number, number][]) =>
  new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
const slab = (pts: [number, number][], deep: number, round = 0.012) =>
  new THREE.ExtrudeGeometry(shape(pts), {
    depth: deep,
    bevelSize: round,
    bevelThickness: round,
    bevelSegments: 3,
    curveSegments: 6,
  });
const line = (pts: [number, number][], z: number, r: number, sides = 14) =>
  bend(
    pts.map(([x, y]) => V(x, y, z)),
    r,
    0.04,
    sides,
  );

/** Stands on the floor at `at`, looking along +z. `glass` takes what shines; the record that turns
 * comes back. */
export function jukebox(k: Kit, glass: Kit, at: THREE.Matrix4) {
  const a = inAt(k, at);
  const g = inAt(glass, at);
  const { half, high, deep } = JUKE;
  a.add(slab(arch(half, high, 0.05), deep * 2), WALNUT, 0, 0, -deep);
  a.add(box(half * 2 + 0.07, 0.13, deep * 2 + 0.09), CHROME, 0, 0.075, 0.01);
  a.add(box(half * 2 + 0.08, 0.012, deep * 2 + 0.1), STUFF.brass, 0, 0.145, 0.01);
  const front = deep + 0.012;
  // Two great tubes of light round the front, held by chrome collars; a thin cool one within.
  g.add(line(arch(half - 0.06, high - 0.06, 0.2), front + 0.03, 0.04), lit('#e8480c'));
  g.add(line(arch(half - 0.06, high - 0.06, 0.2), front + 0.056, 0.019), lit('#ffa648'));
  g.add(line(arch(half - 0.155, high - 0.155, 0.72), front + 0.025, 0.021), lit('#ffb347'));
  g.add(line(arch(half - 0.2, high - 0.2, 0.8), front + 0.02, 0.0075, 8), lit('#58c9a4'));
  a.add(line(arch(half - 0.108, high - 0.108, 0.2), front + 0.03, 0.012, 8), CHROME);
  a.add(line(arch(half + 0.004, high + 0.004, 0.1), front, 0.017, 10), CHROME);
  const collar = (x: number, y: number, turn: number) =>
    a.put(
      tube(0.051, 0.051, 0.05, 20),
      CHROME,
      new THREE.Matrix4().makeRotationZ(turn).setPosition(x, y, front + 0.03),
    );
  for (const s of [-1, 1]) {
    for (const y of [0.22, 0.5, 0.78, 1.06]) collar(s * (half - 0.06), y, 0);
    for (const w of [0.55, 1.05]) {
      const r = half - 0.06;
      collar(s * Math.sin(w) * r, high - half + Math.cos(w) * r, -s * w + Math.PI / 2);
    }
  }
  const crown = [-0.2, -0.1, 0, 0.1, 0.2];
  for (const x of crown)
    a.put(
      box(0.03, 0.17 - Math.abs(x) * 0.35, 0.11),
      { colour: '#cdb68e', metal: 0.75, rough: 0.35, wood: -1 },
      new THREE.Matrix4()
        .makeRotationZ(-x * 1.9)
        .setPosition(x, high + 0.015 - x * x * 1.1, front - 0.02),
    );

  // The window: dark, lit from below, the records standing in a fan like the blades of an engine.
  const w = half - 0.215;
  a.add(
    slab(arch(w, high - 0.215, 0.86), 0.02, 0.002),
    { colour: '#1a0b06', metal: 0, rough: 0.5, glow: 0.25, wood: -1 },
    0,
    0,
    front - 0.005,
  );
  const top = high - 0.215 - w;
  for (let i = -5; i <= 5; i++) {
    const turn = i * 0.2;
    const m = new THREE.Matrix4()
      .makeRotationZ(-turn)
      .multiply(new THREE.Matrix4().makeTranslation(0, 0.18, 0))
      .setPosition(Math.sin(turn) * 0.185, top - 0.03 + Math.cos(turn) * 0.165, front + 0.045);
    a.put(box(0.009, 0.17, 0.05), LOOKS.lacquer, m);
    a.put(
      box(0.011, 0.055, 0.052),
      { colour: i === 1 ? '#efe6d2' : LABELS[(i + 5) % 5], metal: 0, rough: 0.5, glow: 0.35 },
      m,
    );
  }
  // The one that plays, standing on its edge, and the arm that reads it.
  const disc = inAt(k, at.clone().multiply(place(-0.02, 0.985, front + 0.05)));
  disc.add(tube(0.105, 0.105, 0.006, 48).rotateX(Math.PI / 2), LOOKS.lacquer);
  for (const r of [0.055, 0.07, 0.085, 0.1])
    disc.add(
      new THREE.TorusGeometry(r, 0.0016, 4, 48),
      { colour: '#3a2c22', metal: 0.6, rough: 0.2 },
      0,
      0,
      0.003,
    );
  disc.add(tube(0.038, 0.038, 0.008, 30).rotateX(Math.PI / 2), {
    colour: '#6e5a38',
    metal: 0,
    rough: 0.8,
    wood: -1,
  });
  disc.add(
    bend([V(0.19, 0.13, 0.02), V(0.15, 0.1, 0.03), V(0.075, 0.03, 0.02)], 0.006, 0.02, 8),
    CHROME,
  );
  disc.add(ball(0.018, 14), STUFF.brass, 0.19, 0.13, 0.015);
  g.add(box(w * 1.7, 0.012, 0.012), lit('#ff8a2a'), 0, 0.885, front + 0.03);
  // The titles, on two leaves of card; keys under them.
  for (const s of [-1, 1]) {
    a.put(
      box(0.235, 0.13, 0.008),
      { colour: '#7d6844', metal: 0, rough: 0.9, wood: -1 },
      new THREE.Matrix4().makeRotationX(-0.42).setPosition(s * 0.135, 0.765, front + 0.085),
    );
    for (let i = 0; i < 5; i++)
      a.put(
        box(0.19, 0.006, 0.004),
        { colour: i % 2 ? '#8a2412' : '#2a1a10', metal: 0, rough: 0.7 },
        new THREE.Matrix4()
          .makeRotationX(-0.42)
          .setPosition(s * 0.135, 0.72 + i * 0.0215, front + 0.113 - i * 0.0097),
      );
  }
  a.add(box(0.62, 0.05, 0.15), CHROME, 0, 0.665, front + 0.06);
  for (let i = 0; i < 12; i++)
    a.add(
      box(0.034, 0.02, 0.05),
      { colour: i % 6 === 4 ? '#c2341a' : '#8a7753', metal: 0, rough: 0.35, wood: -1 },
      -0.253 + i * 0.046,
      0.698,
      front + 0.095,
    );
  a.add(box(0.05, 0.075, 0.02), CHROME, half - 0.17, 0.57, front + 0.03);
  a.add(box(0.004, 0.035, 0.024), LOOKS.lacquer, half - 0.17, 0.575, front + 0.031);

  // The mouth it sings from: a ship's intake, blades round a cone, and the glow of the heart in it.
  const mouth = at.clone().multiply(place(0, 0.4, front));
  const m = inAt(k, mouth);
  g.add(tube(0.2, 0.2, 0.004, 40).rotateX(Math.PI / 2), lit('#c2400c'), 0, 0.4, front + 0.006);
  m.add(new THREE.TorusGeometry(0.215, 0.024, 12, 48), CHROME, 0, 0, 0.03);
  m.add(new THREE.TorusGeometry(0.255, 0.008, 8, 48), STUFF.brass, 0, 0, 0.02);
  for (let i = 0; i < 18; i++) {
    const t = (i / 18) * Math.PI * 2;
    m.put(
      box(0.03, 0.2, 0.004),
      { colour: '#7a5a3c', metal: 0.9, rough: 0.5 },
      new THREE.Matrix4()
        .makeRotationZ(t)
        .multiply(new THREE.Matrix4().makeRotationY(0.6).setPosition(0, 0.115, 0.022)),
    );
  }
  m.add(
    lathe(
      [
        [0, 0.09],
        [0.03, 0.07],
        [0.055, 0.02],
        [0.06, 0],
      ],
      24,
    ).rotateX(Math.PI / 2),
    CHROME,
    0,
    0,
    0.02,
  );
  // The dent where everybody kicks it, and its feet.
  for (const s of [-1, 1])
    for (const y of [0.27, 0.33, 0.39, 0.45, 0.51])
      a.add(box(0.1, 0.011, 0.02), CHROME, s * 0.335, y, front + 0.012);
  // The pipe that feeds it, out of its back and up into the hull.
  g.add(
    bend(
      [
        V(half - 0.12, high - 0.25, -deep + 0.02),
        V(half - 0.08, high + 0.12, -deep - 0.02),
        V(half + 0.05, high + 0.6, -deep + 0.0),
        V(half + 0.5, high + 1.35, -deep + 0.55),
        V(half + 1.15, high + 2.0, -deep + 1.1),
      ],
      0.028,
      0.06,
      14,
    ),
    lit('#ff5a14'),
  );
  a.add(tube(0.045, 0.05, 0.1, 18), CHROME, half - 0.1, high - 0.02, -deep);
  a.add(ball(0.02, 12), STUFF.brass, 0, high + 0.12, front - 0.02);
}
