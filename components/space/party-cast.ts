/**
 * The robots who come to the end of a race (docs/specs/drive-race-finale.md), under the names
 * lib/art/race-finale-cast.ts calls them by. After a change here or to their looks run
 * `bun scripts/bake-party.ts`.
 */

import * as THREE from 'three';
import { TONES } from '@/components/blade/scale-skin';
import { ARMY_CAST } from '@/components/canyon/army';
import { DUST_RIDERS_GANG } from '@/components/mothership/biker-cast';
import { COMRADES } from '@/components/mothership/comrades';
import type { Dressed } from '@/components/mothership/cowboy';
import { type RobotChoice, rebelRobot } from '@/components/mothership/rebel-robot';
import { racerBody } from '@/components/riders/cast';
import { velvet } from '@/components/riders/velvet';
import { FOLK } from '@/components/town/folk';
import { CREWS, comersFor, GIVER } from '@/lib/art/race-finale-cast';
import { TRACKS } from '@/lib/art/race-track';
import { jointed } from './party-joints';
import type { Detail } from './party-shape';

type Build = () => Dressed;

const robot =
  (choice: RobotChoice, size = 1): Build =>
  () => {
    const d = rebelRobot('plain', null, choice, true);
    d.close?.();
    d.root.scale.multiplyScalar(size);
    return d;
  };
const dust = (i: number) => robot(DUST_RIDERS_GANG[i].choice, DUST_RIDERS_GANG[i].size);
const folk = (name: string) => {
  const found = FOLK.find((f) => f.name === name);
  if (!found) throw new Error(`Nobody in the town is called ${name}`);
  return robot(found.choice);
};
/** Gloves off the brim: he holds a cup, not a salute. */
const soldier = (name: keyof typeof ARMY_CAST) => robot({ ...ARMY_CAST[name], flat: false });

const smooth = THREE.MathUtils.smoothstep;
/** A lizard's scales are painted as it is drawn (scale-skin.ts): here the same bands on its points. */
function scaled(d: Dressed): Dressed {
  const { back, dark, belly, bands } = TONES.racer;
  const [b, k, l] = [back, dark, belly].map((c) => new THREE.Color(c));
  // A little shine, so that it is not taken for cloth.
  const skin = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.4 });
  d.root.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || !o.material.userData?.living) return;
    const { position, aSkin } = o.geometry.attributes as Record<
      string,
      THREE.BufferAttribute | undefined
    > & { position: THREE.BufferAttribute };
    const paint = new Float32Array(position.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < position.count; i++) {
      const along = 18 * (position.getY(i) - position.getZ(i));
      const band = smooth(0.5 + 0.5 * Math.sin(along), 0.32, 0.72);
      c.copy(b).lerp(k, Math.max(band * bands, (aSkin?.getY(i) ?? 0) * 0.35));
      c.lerp(l, smooth(aSkin?.getX(i) ?? 0, 0.2, 0.9)).toArray(paint, i * 3);
    }
    o.geometry = o.geometry.clone().setAttribute('color', new THREE.BufferAttribute(paint, 3));
    o.material = skin;
  });
  return d;
}

export const PARTY_CAST: Record<string, Build> = {
  ...Object.fromEntries(CREWS.folk.map((n) => [n, folk(n)])),
  officer: soldier('officer'),
  professor: robot(COMRADES.professor),
  first: soldier('first'),
  marshal: soldier('marshal'),
  second: soldier('second'),
  third: soldier('third'),
  [GIVER]: soldier('general'),
  ...Object.fromEntries([0, 3, 4, 5].map((i) => [`dust ${i}`, dust(i)])),
  // The main racers, whom you meet in the canyon.
  comrade: () => racerBody('comrade', null),
  hask: () => racerBody('hask', null),
  hound: () => racerBody('hound', null),
  nine: () => {
    const d = jointed(racerBody('nine', null));
    d.root.traverse((o) => {
      // Mostly trousers: how much each part shines is told inside its paint, which stays behind here.
      if (o instanceof THREE.SkinnedMesh) o.material.metalness = 0.1;
    });
    return d;
  },
  fathom: () => racerBody('fathom', null),
  velvet: () => jointed(velvet(null, false, true)),
  // Whom you can also be.
  skink: () => scaled(racerBody('skink', null)),
  buzzard: () => racerBody('buzzard', null),
  ram: () => racerBody('ram', null),
  // The drivers of the Mars Rally, whom nobody has seen out of their cars.
  rust: dust(2),
  ox: robot(COMRADES.operator),
  needle: robot(COMRADES.chemist),
};

/** Fur and a gown in full folds have so many corners that these two are cut in wider cells. */
export const PARTY_CELLS: Partial<Record<string, number>> = { hask: 1.55, velvet: 1.18 };

const RACERS = [...Object.values(TRACKS).flatMap((t) => t.rivals), 'skink', 'buzzard', 'ram'];
/** Everybody's files: from near only whom the camera comes close to. */
export const PARTY_FILES: { name: string; detail: Detail }[] = (() => {
  const { near, far } = comersFor(RACERS, '');
  // Close by too, when you race as one of the Russians and they take you in their arms.
  return [
    ...[...near, ...CREWS.comrades].map((name) => ({ name, detail: 'near' as const })),
    ...[...near, ...far].map((name) => ({ name, detail: 'far' as const })),
  ];
})();
