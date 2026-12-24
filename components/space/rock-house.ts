/**
 * The rock house (docs/specs/drive-space.md, "Round 24"): a crag south of the works with rooms cut
 * into it, in the copper domes' own metal. Asked 2026-12-24: "improve … where there's a mixture of
 * rocks … and buildings"; "develop that now with those kinds of architectures and textures".
 * Built standing on y = 0 with its front toward +x; the city turns it to look south.
 */

import * as THREE from 'three';
import { MARS_OUTCROP } from '@/lib/art/mars-city';
import { MARS_LIGHT } from '@/lib/art/mars-light';
import { cliffSlab, type Slab } from './cliff';
import { copperSkin, Forge, halos, rockSkin, type Shade } from './copper';
import {
  antennaMast,
  bandDome,
  cup,
  eyeDome,
  porthole,
  portholeDome,
  rockPod,
  whips,
} from './flat-domes';
import { AIR, inAir } from './mars-air';
import { splitDome } from './outposts';

const TAU = Math.PI * 2;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const HALF = Math.PI / 2;
const tilt = (a: number) => new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), a);

/** The great round window: a deep copper throat let into the face, barred, warm inside. */
function greatWindow(f: Forge, r: number) {
  f.at(0, 0, 0, tilt(-HALF), () => {
    f.turned(
      [
        [r * 1.22, -r * 1.3],
        [r * 1.3, r * 0.1],
        [r * 1.3, r * 0.1],
        [r * 1.12, r * 0.26],
        [r * 1.12, r * 0.26],
        [r * 1.02, r * 0.04],
      ],
      [0, 0, 0],
      'copper',
      { seg: 44, plate: r * 0.24 },
    );
    f.hoop(r * 1.21, r * 0.05, r * 0.2, 'sand', 0, TAU, 48);
    f.hoop(r * 1.05, r * 0.02, r * 0.14, 'neon', 0, TAU, 48);
    f.round(12, () => f.box([r * 0.12, r * 0.24, r * 0.14], [r * 1.31, -r * 0.1, 0], 'burnt'));
  });
  porthole(f, r, true);
  f.lamp(r * 1.1, 0, 0, r * 4.2, 2.4, r * 2.4);
}

export function rockHouse(): THREE.Group {
  const c = MARS_OUTCROP;
  const f = new Forge();
  const face = c.hz - 14;
  f.at(face - 2, 112, 8, 0, () => greatWindow(f, 27));
  // Rooms: round pods half sunk in the rock, in loose rows that keep off the great window.
  for (const [y, z, w] of [
    [54, -78, 48],
    [52, 66, 40],
    [92, 78, 44],
    [138, 66, 34],
    [138, -58, 46],
    [98, -84, 30],
  ])
    f.at(face - 4, y, z, 0, () => rockPod(f, w, 15));
  // The way in: a split dome out of the foot, glass toward the desert.
  f.at(face + 18, 0, -10, 0, () => splitDome(f, 40));
  f.at(face + 34, 0, 78, 0, () => portholeDome(f, 22, 12));
  f.at(face + 30, 0, -92, 0, () => bandDome(f, 18));
  // On top: the eye dome looking out over the race ground, masts and cups round it.
  const top = c.h * 0.93 - 3;
  f.at(6, top, 0, 0, () => eyeDome(f, c.dome));
  f.at(-30, top - 2, 78, 0.6, () => antennaMast(f, 62, 13));
  f.at(20, top - 4, -78, 0, () => {
    bandDome(f, 19);
    f.at(-26, 0, 8, 0, () => whips(f, 34));
  });
  f.at(34, top - 2, 66, tilt(-0.5), () => cup(f, 11));
  f.cable([-30, top + 50, 78], [20, top + 12, -78], 12, 0.5);
  // The pulse: from the ore at one end, round the face and up into the dome.
  for (const [y, k] of [
    [30, 0],
    [36, 1],
  ])
    f.conduit(
      [
        [20 + k * 8, -4, c.hx + 26 + k * 7],
        [40, y * 0.6, c.hx + 12],
        [face + 2, y, c.hx - 26],
        [face + 8, y, 40],
        [face + 7, y + 6, -34],
        [face + 6, y + 34, -40 - k * 7],
        [face - 2, 130, -28 - k * 7],
        [face - 24, top + 4, -26 - k * 7],
        [40, top + 7, -20 - k * 7],
      ],
      1.9,
      { every: 22 },
    );
  // It is turned to face south (-z), so the sun is turned the other way.
  const turn = Math.PI / 2;
  const sun = V(...MARS_LIGHT).applyAxisAngle(V(0, 1, 0), -turn);
  const shades: Shade[] = [
    [6, top + 8, 0, c.dome * 0.8],
    [face + 18, 14, -10, 34],
  ];
  const group = new THREE.Group();
  const works = f.finish(sun, shades, f.spills, copperSkin());
  works.traverse((o) => {
    if (o instanceof THREE.Mesh) inAir(o.material as THREE.Material, { key: 'house' });
  });
  group.add(works);
  const rock = inAir(rockSkin(0x8f5636), { key: 'cliff' });
  rock.flatShading = true;
  const body: Slab = {
    x0: -c.hz,
    x1: c.hz,
    z0: -c.hx,
    z1: c.hx,
    high: c.h,
    seed: 517,
    round: 58,
    flare: 16,
    back: 14,
    ore: 'z1',
  };
  const m = new THREE.Mesh(cliffSlab(body, sun, shades, f.spills, 26), rock);
  m.userData.outcrop = true;
  group.add(m, halos(f.spills, AIR.uAirT));
  group.rotation.y = turn;
  group.position.set(c.x, 0, c.z);
  group.userData.rockHouse = true;
  return group;
}
