/**
 * The radio of the hidden outpost (docs/specs/drive-story.md): a ship's set as big as a chest on two
 * crates, its lid off, its aerial tied to a bent pole. Nothing on it glows. It faces +x.
 */

import * as THREE from 'three';
import { inAir } from '@/components/space/mars-air';
import { crate, HALF, sheetSkin, TownForge, V } from '@/components/space/town-kit';
import { MARS_LIGHT } from '@/lib/art/mars-light';

export function deadRadio(): THREE.Group {
  const f = new TownForge(
    { sand: '#b9a88e', copper: '#7d4527', burnt: '#4a3024', iron: '#231914' },
    { neon: ['#ff8a3c', 1], window: ['#f08a34', 1], deep: ['#8a3a12', 1] },
  );
  crate(f, 0, -0.62, 1.15, 0.06);
  crate(f, 0.04, 0.66, 1.1, -0.1);
  f.at(0, 1.16, 0, 0.05, () => {
    f.dyed('#b09a78', () => f.box([0.95, 1.05, 2.1], [0, 0, 0], 'sand', { plate: 1.2 }));
    f.box([0.06, 0.86, 1.9], [0.48, 0.1, 0], 'iron');
    // The speaker's slats, the dead glass, three knobs and a crank.
    for (let i = 0; i < 6; i++) f.box([0.05, 0.05, 0.74], [0.53, 0.2 + i * 0.12, 0.5], 'copper');
    f.dyed('#2b211b', () => f.box([0.05, 0.26, 0.86], [0.53, 0.62, -0.42], 'burnt'));
    for (const [i, z] of [-0.74, -0.42, -0.1].entries())
      f.at(0.52, 0.34, z, 0, () =>
        f.add(
          new THREE.CylinderGeometry(0.1, 0.12, 0.12 + 0.02 * i, 14).rotateZ(HALF),
          i === 1 ? 'copper' : 'burnt',
        ),
      );
    // Its lid leans on it, and its insides hang out on the floor.
    f.at(-0.1, 1.05, -0.2, 0.5, () =>
      f.dyed('#8a6a48', () => f.box([0.9, 0.07, 1.2], [0, 0, 0], 'sand')),
    );
    for (const [a, b, c] of [
      [0.5, 0.95, 1.4],
      [0.62, 0.3, 1.55],
      [0.7, 0.62, 1.3],
    ])
      f.pipe(
        [
          [0.3, a, 1],
          [0.55, b, c - 0.1],
          [0.75, -1.05, c],
        ],
        0.028,
        'copper',
        5,
      );
    f.bar(V(-0.35, 0.9, -0.85), V(-0.8, 4.6, -1.15), 0.05, 'iron', 6);
    f.bar(V(-0.98, 4.1, -1.7), V(-0.62, 4.3, -0.55), 0.035, 'iron', 6);
    f.bar(V(-0.95, 3.6, -1.6), V(-0.6, 3.8, -0.6), 0.035, 'iron', 6);
    f.cable([-0.8, 4.5, -1.15], [0.1, 1.05, 0.7], 0.5, 0.02);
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
