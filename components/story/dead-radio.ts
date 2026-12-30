/**
 * Two radios (docs/specs/drive-story.md), each an old wooden set as big as a chest, facing +x.
 * The one of the hidden outpost stands on two crates, its aerial tied to a bent pole, and nothing on it
 * glows. The one from your own wreck lies in the sand, and its dial can light up.
 */

import * as THREE from 'three';
import { inAir } from '@/components/space/mars-air';
import { crate, HALF, sheetSkin, TownForge, V } from '@/components/space/town-kit';
import { MARS_LIGHT } from '@/lib/art/mars-light';

export const deadRadio = () => radioSet(true);

/** The dial's glass, over the dead one of the set. */
const DIAL = { at: [0.468, 0.74, -0.46], r: 0.28 } as const;
export function wreckRadio(): { group: THREE.Group; dial: THREE.Mesh } {
  const group = radioSet(false);
  const dial = new THREE.Mesh(
    new THREE.CircleGeometry(DIAL.r, 28).rotateY(HALF),
    new THREE.MeshBasicMaterial({ color: '#ffb04a', toneMapped: false }),
  );
  dial.name = 'dial';
  dial.position.set(...DIAL.at);
  dial.visible = false;
  group.add(dial);
  return { group, dial };
}

/** Its paints over the bare metal: polished wood, dull chrome, old ivory. */
const DYES = { wood: '#6b371d', chrome: '#c9b79c', ivory: '#d9c7a2' };

/** The cabinet: as wide, as high and as round at the shoulders as this (m). */
const CASE = { wide: 2, high: 1.2, round: 0.56, deep: 0.8 };
const FRONT = 0.44;
const SPEAKER = { y: 0.6, z: 0.46, r: 0.37 };

/** The cabinet's outline from the front, `by` smaller all round: flat below, round at both shoulders. */
function outline(by: number, corner = 7): [z: number, y: number][] {
  const [w, h, r] = [CASE.wide / 2 - by, CASE.high - by, CASE.round - by];
  const arc = (side: 1 | -1) =>
    Array.from({ length: corner }, (_, i): [number, number] => {
      const a = (i / (corner - 1)) * HALF;
      return [side * (w - r + r * Math.sin(a)), h - r + r * Math.cos(a)];
    });
  return [[w, by], ...arc(1).reverse(), ...arc(-1), [-w, by]];
}

/** One rod that pulls out of itself, thinner at every joint, with a ball at its tip. */
function aerial(f: TownForge, joints: [number, number, number][]) {
  joints.slice(1).forEach((to, i) => {
    f.dyed(DYES.chrome, () => f.bar(V(...joints[i]), V(...to), 0.03 - 0.008 * i, 'sand', 6));
    f.dyed(DYES.chrome, () =>
      f.add(new THREE.SphereGeometry(0.036 - 0.008 * i, 8, 6).translate(...to), 'sand'),
    );
  });
  f.dyed(DYES.chrome, () =>
    f.add(new THREE.SphereGeometry(0.045, 10, 8).translate(...joints[joints.length - 1]), 'sand'),
  );
}

/**
 * Asked 2026-12-30: "needs to look even more like an old radio with antennas … more old school vintage
 * vibes". So: a wooden cabinet with round shoulders, a cloth speaker behind bars, one round dial with a
 * needle, big knobs, ivory keys, a wire loop and two rods that pull out.
 */
function radioSet(standing: boolean): THREE.Group {
  const f = new TownForge(
    {
      sand: '#b9a88e',
      copper: '#a8683a',
      burnt: '#4a3024',
      iron: '#231914',
    },
    { neon: ['#ff8a3c', 1], window: ['#f08a34', 1], deep: ['#8a3a12', 1] },
  );
  if (standing) {
    crate(f, 0, -0.62, 1.15, 0.06);
    crate(f, 0.04, 0.66, 1.1, -0.1);
  }
  f.at(0, standing ? 1.16 : 0, 0, 0.05, () => {
    const shape = new THREE.Shape(outline(0).map(([z, y]) => new THREE.Vector2(z, y)));
    f.dyed(DYES.wood, () =>
      f.add(
        new THREE.ExtrudeGeometry(shape, {
          depth: CASE.deep,
          bevelSize: 0.03,
          bevelThickness: 0.03,
          bevelSegments: 2,
        })
          .rotateY(HALF)
          .translate(-0.4, 0.03, 0),
        'sand',
      ),
    );
    // Its feet, and the brass that runs round its front.
    f.box([0.9, 0.08, 2.08], [0, -0.03, 0], 'burnt');
    const rim = outline(0.07).map(([z, y]): [number, number, number] => [FRONT, y + 0.03, z]);
    f.pipe([...rim, rim[0]], 0.022, 'copper', 6);
    // The speaker: cloth, a ring, and bars like rays.
    const disc = (r: number, thick: number, at: [number, number, number], paint: 'iron' | 'sand') =>
      f.add(new THREE.CylinderGeometry(r, r, thick, 28).rotateZ(HALF).translate(...at), paint);
    const ring = (r: number, thick: number, at: [number, number, number]) =>
      f.add(new THREE.TorusGeometry(r, thick, 8, 32).rotateY(HALF).translate(...at), 'copper');
    const mouth: [number, number, number] = [FRONT, SPEAKER.y, SPEAKER.z];
    f.dyed('#8d7044', () => disc(SPEAKER.r, 0.03, mouth, 'sand'));
    ring(SPEAKER.r, 0.035, mouth);
    for (let i = -2; i <= 2; i++) {
      const z = i * 0.13;
      const h = Math.sqrt(SPEAKER.r ** 2 - z ** 2) * 2;
      f.dyed(DYES.wood, () =>
        f.box([0.05, h, 0.035], [FRONT + 0.03, SPEAKER.y - h / 2, SPEAKER.z + z], 'sand'),
      );
    }
    // The dial: yellowed paper behind a ring, strokes round its edge, and the needle.
    const [dy, dz] = [DIAL.at[1], DIAL.at[2]];
    f.dyed('#a8926a', () => disc(DIAL.r, 0.03, [FRONT, dy, dz], 'sand'));
    ring(DIAL.r + 0.02, 0.03, [FRONT + 0.01, dy, dz]);
    for (let i = 0; i < 11; i++) {
      const a = -1.9 + (i / 10) * 3.8;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const at = (r: number) => V(FRONT + 0.045, dy + c * r, dz + s * r);
      f.bar(at(DIAL.r * 0.68), at(DIAL.r * (i % 5 ? 0.84 : 0.92)), 0.011, 'iron', 4);
    }
    f.bar(V(FRONT + 0.04, dy, dz), V(FRONT + 0.04, dy + 0.2, dz + 0.1), 0.016, 'iron', 5);
    f.dyed(DYES.ivory, () => disc(0.035, 0.05, [FRONT + 0.03, dy, dz], 'sand'));
    // Two big knobs, and five keys between them.
    f.dyed(DYES.ivory, () => {
      for (const z of [-0.79, -0.13])
        f.add(
          new THREE.CylinderGeometry(0.085, 0.105, 0.14, 14)
            .rotateZ(-HALF)
            .translate(FRONT + 0.07, 0.25, z),
          'sand',
        );
      for (let i = 0; i < 5; i++)
        f.box([0.1, 0.09, 0.066], [FRONT + 0.03, 0.18, -0.62 + i * 0.08], 'sand');
    });
    // On top: the loop of wire, and the two rods. One of the wreck's is bent.
    for (const r of [0.36, 0.39, 0.42])
      f.add(
        new THREE.TorusGeometry(r, 0.012, 6, 30).rotateY(HALF).translate(-0.12, 1.66, 0.42),
        'copper',
      );
    f.dyed(DYES.wood, () => f.bar(V(-0.12, 1.2, 0.42), V(-0.12, 2.12, 0.42), 0.022, 'sand', 6));
    f.dyed(DYES.wood, () => f.bar(V(-0.12, 1.66, -0.02), V(-0.12, 1.66, 0.86), 0.018, 'sand', 6));
    f.box([0.2, 0.1, 0.34], [-0.12, 1.2, -0.3], 'iron');
    aerial(f, [
      [-0.12, 1.28, -0.38],
      [-0.2, 1.9, -0.66],
      [-0.27, 2.5, -0.92],
      [-0.33, 3.06, -1.16],
    ]);
    aerial(
      f,
      standing
        ? [
            [-0.12, 1.28, -0.22],
            [-0.16, 1.94, -0.06],
            [-0.2, 2.56, 0.08],
            [-0.23, 3.14, 0.22],
          ]
        : [
            [-0.12, 1.28, -0.22],
            [-0.16, 1.94, -0.06],
            [0.24, 2.2, 0.34],
            [0.56, 2.1, 0.7],
          ],
    );
    // What it once was wired to hangs out of its side.
    for (const [a, b, c] of [
      [0.5, 0.95, 1.4],
      [0.62, 0.3, 1.55],
      [0.7, 0.62, 1.3],
    ])
      f.pipe(
        [
          [-0.2, a, 0.98],
          [0.1, b, c - 0.1],
          [0.3, standing ? -1.05 : 0.05, c],
        ],
        0.024,
        'copper',
        5,
      );
    if (!standing) return;
    f.bar(V(-0.35, 0.9, -0.85), V(-0.8, 4.6, -1.15), 0.05, 'iron', 6);
    f.bar(V(-0.98, 4.1, -1.7), V(-0.62, 4.3, -0.55), 0.035, 'iron', 6);
    f.bar(V(-0.95, 3.6, -1.6), V(-0.6, 3.8, -0.6), 0.035, 'iron', 6);
    f.cable([-0.8, 4.5, -1.15], [-0.12, 2.1, 0.42], 0.3, 0.02);
  });
  const g = f.finish(V(...MARS_LIGHT), [], f.spills, sheetSkin('radio', '1.0, 0.42, 0.13'));
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.castShadow = o.receiveShadow = true;
    const m = o.material as THREE.Material;
    if (!m.userData.air) inAir(m, { key: 'radio' });
  });
  return g;
}
