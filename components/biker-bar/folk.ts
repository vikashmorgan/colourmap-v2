/** Who is in tonight (docs/specs/drive-biker-bar.md): the Dust Riders and a few who only drink here. */

import * as THREE from 'three';
import { type Pose, posed } from '@/components/jazz/folk';
import { Kit, place, skin, TAU, V } from '@/components/lake/kit';
import { type Biker, DUST_RIDERS_GANG } from '@/components/mothership/biker-cast';
import type { BikerWear } from '@/components/mothership/biker-jackets';
import { type RobotChoice, rebelRobot } from '@/components/mothership/rebel-robot';
import { type BikeView, PARKED } from '@/components/ride/bike-kit';
import { buildHoverBike } from '@/components/ride/hover-bike';
import type { Recipe } from '@/components/robots/head';
import { inFewPieces } from '@/components/space/lounge-robots';
import { later } from '@/components/space/slices';
import { BAR, LAMP, POKER, POOL, RIDER, SPOTS, STOOLS } from '@/lib/art/biker-bar';
import { card, cue } from './games';
import { chain, SEAT } from './room';

const paint = (plate: string, second: string, light = '#ff5a12') => ({
  plate,
  second,
  dark: '#2a1f19',
  trim: '#8a7f73',
  pad: '#2a1d16',
  light,
  painted: true,
});
/** One more of the gang, or somebody without its sign. */
const rider = (
  head: Omit<Recipe, 'neck' | 'tone'>,
  tone: ReturnType<typeof paint>,
  biker: BikerWear,
  rest: RobotChoice = {},
): RobotChoice => ({
  head: { ...head, tone, neck: 'bellows' },
  biker,
  cut: 'biker',
  cloth: 'leather',
  hands: 'two paints',
  discs: false,
  body: 'shield',
  ...rest,
});
const [LEAD, HOUND, BELL, BULL, HAMMER] = DUST_RIDERS_GANG as Biker[];
type P3 = [number, number, number];

interface Man {
  choice: RobotChoice;
  at: P3;
  yaw: number;
  pose: Pose;
  big?: number;
  /** Adds what he holds, in his own space. */
  holds?: (k: Kit) => void;
}

function men(): Man[] {
  const out: Man[] = [];
  // Behind the bar: big, quiet, and one arm that was somebody else's.
  out.push({
    choice: {
      head: {
        skull: 'anvil',
        face: 'slot',
        ears: 'drum',
        neck: 'bellows',
        tone: paint('#5b5a48', '#8a3a26', '#ffb040'),
      },
      biker: { kind: 'gilet' },
      body: 'pistons',
      cut: 'biker',
      cloth: 'jeans',
      hands: 'two paints',
      discs: false,
    },
    at: [0.35, 0, BAR.z - 0.85],
    yaw: 0.12,
    big: 1.16,
    pose: {
      seat: null,
      lean: 0.12,
      look: [0.05, -0.1, 0],
      hands: [
        [0.42, 0.98, 0.5],
        [-0.42, 0.98, 0.5],
      ],
      elbows: [
        [1, -0.3, -0.4],
        [-1, -0.3, -0.4],
      ],
    },
  });
  // Two backs at the bar.
  const sat = (i: number, choice: RobotChoice, twist: number, big = 1): Man => ({
    choice,
    at: [STOOLS[i], 0, BAR.z + 1.03],
    yaw: Math.PI,
    big,
    pose: {
      seat: SEAT,
      lean: 0.34,
      twist,
      look: [0.05, twist * 3, 0],
      hands: [
        [0.24, 1.14, 0.58],
        [-0.22, 1.16, 0.6],
      ],
      elbows: [
        [1, -0.4, -0.3],
        [-1, -0.4, -0.3],
      ],
      feet: [
        [0.15, 0.34, 0.36],
        [-0.16, 0.34, 0.36],
      ],
    },
  });
  out.push(
    sat(1, BELL.choice, 0.1),
    sat(
      4,
      rider({ skull: 'crate', face: 'lone', ears: 'cups' }, paint('#a5772c', '#43332b'), {
        kind: 'denim',
        sign: true,
      }),
      -0.12,
      1.05,
    ),
  );

  // The one asleep in the booth, his head on the table.
  const [bx, , bz] = SPOTS.booth;
  out.push({
    choice: HOUND.choice,
    at: [bx - 0.28, 0, bz - 0.83],
    yaw: 0,
    pose: {
      seat: 0.46,
      lean: 0.95,
      look: [0.45, 0.5, 0.35],
      hands: [
        [0.3, 0.83, 0.72],
        [-0.22, 0.83, 0.86],
      ],
      elbows: [
        [1, 0.1, 0.2],
        [-1, 0.1, 0.2],
      ],
    },
  });

  // Pool: one down over his cue, one waiting with chalk on his mind.
  const [qx, , qz, qt] = SPOTS.pool;
  const table = place(qx, 0, qz, qt);
  const at = (x: number, z: number): P3 => {
    const p = V(x, 0, z).applyMatrix4(table);
    return [p.x, 0, p.z];
  };
  out.push(
    {
      choice: BULL.choice,
      at: at(0.16, POOL.long + 0.62),
      yaw: Math.PI + qt,
      pose: {
        seat: null,
        lean: 0.98,
        look: [-0.42, 0, 0],
        hands: [
          [0.09, 0.93, 0.92],
          [-0.13, 0.99, 0.1],
        ],
        elbows: [
          [0.7, -0.5, 0.2],
          [-0.4, 1, -0.6],
        ],
        feet: [
          [0.24, 0.07, 0.2],
          [-0.2, 0.07, -0.38],
        ],
      },
      holds: (k) => cue(k, V(-0.2, 1.02, -0.22), V(0.1, 0.9, 1.16)),
    },
    {
      choice: HAMMER.choice,
      at: at(-POOL.half - 0.72, -0.55),
      yaw: Math.PI / 2 + qt - 0.25,
      pose: {
        seat: null,
        lean: -0.03,
        look: [0.12, -0.35, 0],
        hands: [
          [0.22, 1.18, 0.32],
          [-0.16, 1.02, 0.3],
        ],
        elbows: [
          [1, -0.7, -0.3],
          [-1, -0.7, -0.3],
        ],
      },
      holds: (k) => cue(k, V(0.02, 0.02, 0.42), V(0.12, 1.5, 0.32)),
    },
  );

  // Cards.
  const [px, , pz] = SPOTS.poker;
  const looks: RobotChoice[] = [
    LEAD.choice,
    rider(
      { skull: 'bell', face: 'glass', ears: 'dome' },
      paint('#2f5a63', '#c4ae86'),
      { kind: 'denim', rolled: true },
      { body: 'grille' },
    ),
    // The alien of the gang, two gold rings in each ear (asked 2026-12-30: "Maybe one of them in the
    // bikers as well").
    { alien: 'goblin', biker: { kind: 'cutoff', sign: true }, cut: 'biker', cloth: 'leather' },
    rider({ skull: 'crate', face: 'straight', ears: 'shell' }, paint('#6b6a45', '#94663f'), {
      kind: 'studded',
      sign: true,
    }),
  ];
  looks.forEach((choice, i) => {
    const t = i * (TAU / 4) + 0.5;
    out.push({
      choice,
      at: [px + Math.sin(t) * POKER.seat, 0, pz + Math.cos(t) * POKER.seat],
      yaw: t + Math.PI,
      pose: {
        seat: 0.45,
        lean: [0.24, 0.08, 0.3, 0.16][i],
        twist: [0.05, -0.1, 0, 0.1][i],
        look: [0.12, [0.5, -0.45, 0.1, -0.5][i], 0],
        hands: [
          [0.09, 1.02, 0.44],
          [-0.2, i % 2 ? 0.86 : 1.0, i % 2 ? 0.55 : 0.42],
        ],
        elbows: [
          [1, -0.6, 0],
          [-1, -0.6, 0],
        ],
        feet: [
          [0.2, 0.07, 0.28],
          [-0.2, 0.07, 0.3],
        ],
      },
      holds: (k) => {
        for (let c = -2; c <= 2; c++) {
          const m = new THREE.Matrix4()
            .makeRotationFromEuler(new THREE.Euler(-Math.PI / 2 + 0.35, 0, -c * 0.2, 'XZY'))
            .setPosition(0.06 + c * 0.026, 1.11 - Math.abs(c) * 0.006, 0.5 + c * 0.0025);
          card(k, m, false, true);
        }
      },
    });
  });
  return out;
}

/** Who is there when the machine can carry fewer: the barman, the sleeper, one over his cue, two at cards. */
const FEWER = [0, 3, 4, 6, 8];
/** Those who act in the story instead (components/story/rebels/): Bell, Hound, Bulldog, Hammer and the
 * leader. */
export const ACTS = [1, 3, 4, 5, 6];

export interface BarFolk {
  group: THREE.Group;
  /** Whoever stands in the camera's way can be left out for a moment. */
  seats: THREE.Object3D[];
  /** `t` in seconds, `beat` of the record. */
  update(t: number, beat?: number): void;
}

/** Everybody, and the bikes; `lamp` is where the one over the pool table hangs. Built in pieces when
 * asked inside `Slices`. */
export function barFolk(
  env: THREE.Texture | null,
  lamp: THREE.Group,
  {
    fine = true,
    few = false,
    without = [],
  }: { fine?: boolean; few?: boolean; without?: number[] } = {},
): BarFolk {
  const group = new THREE.Group();
  const seats: THREE.Object3D[] = [];
  const heads: { head: THREE.Object3D; at: THREE.Euler; nr: number; still: boolean }[] = [];
  const stuff = skin(env, fine);
  const shade = (o: THREE.Object3D) =>
    o.traverse((m) => {
      if (m instanceof THREE.Mesh && !(m.material as THREE.Material).transparent)
        m.castShadow = m.receiveShadow = true;
    });
  men().forEach((g, nr) => {
    if ((few && !FEWER.includes(nr)) || without.includes(nr)) return;
    later(() => {
      const body = rebelRobot('plain', env, g.choice, fine);
      const seat = new THREE.Group();
      seat.add(body.root);
      posed(body, g.pose);
      inFewPieces(seat, [body.head]);
      if (g.holds) {
        const k = new Kit(fine);
        g.holds(k);
        seat.add(new THREE.Mesh(k.done(), stuff));
      }
      shade(seat);
      seat.position.set(...g.at);
      seat.rotation.y = g.yaw;
      seat.scale.setScalar(g.big ?? 1);
      group.add(seat);
      seats.push(seat);
      heads.push({ head: body.head, at: body.head.rotation.clone(), nr, still: nr === 3 });
    });
  });

  // Bikes are made for riders 1.2 times as big (bike-kit.ts).
  const bikes: { v: BikeView; pose: Partial<typeof PARKED> }[] = [];
  const bike = (
    id: Biker['bike'],
    at: P3,
    yaw: number,
    pose: Partial<typeof PARKED> = {},
    on: THREE.Object3D = group,
  ) => {
    const v = buildHoverBike(env, fine, id);
    v.group.scale.setScalar(1 / 1.2);
    v.group.position.set(...at);
    v.group.rotation.y = yaw;
    shade(v.group);
    on.add(v.group);
    bikes.push({ v, pose });
    return v;
  };
  later(() => bike('bagger', [-8.2, 0.22, 7.4], 1.1));
  if (!few) {
    later(() => bike('bobber', [-8.6, 0.22, 5.6], 1.25));
    later(() => bike('nomad', [-9.0, 0.22, 3.9], 1.4));
    later(() => {
      const guest = bike('vintage', [RIDER.x, 0.3, RIDER.z], 1.75, {
        burn: 0.7,
        lean: 0.1,
        steer: 0.4,
        look: 0.3,
        roll: 0.06,
      });
      const look = rider(
        { skull: 'block', face: 'glass', ears: 'speaker' },
        paint('#75443a', '#c8b894', '#ffb040'),
        { kind: 'road', sign: true, rolled: true },
      );
      guest.seat(rebelRobot('plain', env, look, fine));
      seats.push(guest.group);
    });
  }
  // The founder's own, over the pool table: what still glows under it is the lamp.
  later(() => {
    const turn = 1.32;
    bike('chopper', [0, 0, 0], turn, { burn: 0.25 }, lamp);
    const k = new Kit(fine);
    const up = V(0, 1, 0);
    for (const [x, y, z] of [
      [0.1, 0.62, 0.95],
      [-0.1, 0.62, 0.95],
      [0.1, 0.55, -0.62],
      [-0.1, 0.55, -0.62],
    ])
      chain(
        k,
        V(x, y, z).applyAxisAngle(up, turn),
        V(x * 7, 4.74 - LAMP.y - Math.abs(x) * 1.5, z * 1.25).applyAxisAngle(up, turn),
      );
    lamp.add(new THREE.Mesh(k.done(), stuff));
    // The lamp hangs under it, so its own shadow never falls anywhere you see.
    lamp.traverse((o) => {
      o.castShadow = false;
    });
  });
  return {
    group,
    seats,
    update(t, beat = 0.9) {
      for (const { head, at, nr, still } of heads) {
        const s = t + nr * 2.7;
        if (still) head.rotation.x = at.x + 0.02 * Math.sin(t * 1.1);
        else
          head.rotation.set(
            at.x + 0.035 * Math.sin((t * Math.PI) / beat + nr * 0.3),
            at.y + 0.1 * Math.sin(s * 0.21),
            at.z + 0.03 * Math.sin(s * 0.5),
          );
      }
      for (const { v, pose } of bikes) v.update({ ...PARKED, ...pose, t });
      lamp.rotation.y = 0.025 * Math.sin(t * 0.4);
    },
  };
}
