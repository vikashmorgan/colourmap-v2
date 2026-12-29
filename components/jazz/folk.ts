/**
 * Who sits in the bars (docs/specs/drive-jazz-bars.md): robots of the builder on chairs, stools and
 * benches, and at the counter. Places are in metres in the room; a robot is 1.8 m tall.
 */

import * as THREE from 'three';
import type { P3 } from '@/components/dali/solids';
import { Kit, place, skin } from '@/components/lake/kit';
import type { Dressed } from '@/components/mothership/cowboy';
import { ARM, HIP_JOINT, LEG, reach, SOLE } from '@/components/mothership/lantern-suit';
import { type RobotChoice, rebelRobot } from '@/components/mothership/rebel-robot';
import { bodyOf } from '@/components/robot-builder/body';
import { inFewPieces } from '@/components/space/lounge-robots';
import { later } from '@/components/space/slices';
import { DEFAULT_BUILD, type RobotBuild } from '@/lib/art/robot-build';
import { tumbler } from './furniture';

const v = (p: P3) => new THREE.Vector3(...p);

export interface Pose {
  /** How high the seat is, or null when he stands. */
  seat: number | null;
  /** How far he leans forward (minus: back), and turns at the waist. */
  lean?: number;
  twist?: number;
  /** Where his head goes: nod, turn, tilt. */
  look?: P3;
  /** Hands from the middle of his seat, on the floor's level: left, right (he looks along +z). */
  hands?: [P3, P3];
  elbows?: [P3, P3];
  feet?: [P3, P3];
}

export interface Guest {
  build: Partial<RobotBuild>;
  /** Dressed by hand instead: army cloth, for one. */
  choice?: RobotChoice;
  /** What he wears over it, hung on his own bones. */
  wear?: (b: Dressed) => void;
  /** Glasses he holds, in his own space. */
  glass?: P3[];
  at: P3;
  yaw: number;
  pose: Pose;
  big?: number;
}

export function posed(
  b: Dressed,
  { seat, lean = 0, twist = 0, look = [0, 0, 0], hands, elbows, feet }: Pose,
) {
  const long = b.long ?? LEG;
  if (seat === null) b.hips.position.y = SOLE + (long[0] + long[1]) * 0.995 - HIP_JOINT[1];
  else b.hips.position.set(0, seat + 0.13, -0.04);
  b.hips.rotation.set(0, 0, 0);
  b.chest.rotation.set(lean, twist, 0);
  b.head.rotation.set(look[0] - lean * 0.6, look[1] - twist * 0.5, look[2]);
  b.root.updateMatrixWorld(true);
  const f: [P3, P3] =
    feet ??
    (seat === null
      ? [
          [0.14, SOLE, 0.05],
          [-0.15, SOLE, -0.03],
        ]
      : [
          [0.17, SOLE + 0.0, 0.4],
          [-0.19, SOLE + 0.0, 0.3],
        ]);
  b.legs.forEach((leg, i) => {
    const s = i ? -1 : 1;
    reach(
      leg,
      long,
      v(f[i]).sub(b.hips.position),
      new THREE.Vector3(s * 0.25, 0.35, 1),
      new THREE.Vector3(0, 0.2, 1),
    );
    // Soles flat on what he stands on.
    leg.low.updateWorldMatrix(true, false);
    const turn = leg.low
      .getWorldQuaternion(new THREE.Quaternion())
      .invert()
      .multiply(b.root.getWorldQuaternion(new THREE.Quaternion()));
    leg.tip.quaternion
      .copy(turn)
      .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), s * 0.22));
  });
  if (hands)
    b.arms.forEach((arm, i) => {
      const to = b.chest.worldToLocal(b.root.localToWorld(v(hands[i])));
      reach(
        arm,
        ARM,
        to,
        v(elbows?.[i] ?? [i ? -0.7 : 0.7, -0.6, -0.5]),
        new THREE.Vector3(0, 0.4, 1),
      );
    });
  else
    b.arms.forEach((arm, i) => {
      arm.group.rotation.set(0.04, 0, (i ? -1 : 1) * 0.1);
      arm.low.rotation.set(-0.3, 0, 0);
    });
  b.sway(0, 0);
}

export class Company {
  readonly group = new THREE.Group();
  readonly seats: THREE.Object3D[] = [];
  private heads: { head: THREE.Object3D; at: THREE.Euler; nr: number }[] = [];

  constructor(guests: readonly Guest[], env: THREE.Texture | null, fine = true) {
    guests.forEach((g, nr) =>
      later(() => {
        const body = g.choice
          ? rebelRobot('plain', env, g.choice, fine)
          : bodyOf(
              {
                ...DEFAULT_BUILD,
                cut: 'straight',
                pads: 'none',
                build: 'slim',
                ...g.build,
              } as RobotBuild,
              env,
              fine,
            );
        g.wear?.(body);
        const seat = new THREE.Group();
        seat.add(body.root);
        posed(body, g.pose);
        inFewPieces(seat, [body.head]);
        if (g.glass) {
          const k = new Kit(fine);
          for (const p of g.glass) tumbler(k, place(...p, 0, 1.25), 0, 0, 0);
          seat.add(new THREE.Mesh(k.done(), skin(env, fine)));
        }
        seat.traverse((o) => {
          if (o instanceof THREE.Mesh) o.castShadow = o.receiveShadow = true;
        });
        seat.position.set(...g.at);
        seat.rotation.y = g.yaw;
        seat.scale.setScalar(g.big ?? 1);
        this.group.add(seat);
        this.seats.push(seat);
        this.heads.push({ head: body.head, at: body.head.rotation.clone(), nr });
      }),
    );
  }

  /** They listen: heads go with the beat (s), now and then one looks round. */
  update(t: number, beat = 1) {
    for (const { head, at, nr } of this.heads) {
      const s = t + nr * 2.7;
      head.rotation.set(
        at.x + 0.035 * Math.sin((t * Math.PI) / beat + nr * 0.3),
        at.y + 0.16 * Math.sin(s * 0.21) * Math.sin(s * 0.083 + 1),
        at.z + 0.03 * Math.sin(s * 0.5),
      );
    }
  }
}

/** The people of the bars, by the look of them. */
export const CAST = {
  ochre: {},
  redCoat: {
    head: 'crate',
    eyes: 'lines',
    ears: 'cushion',
    chest: 'crate',
    coat: 'pilot',
    dye: 'burgundy',
    arms: 'pistons',
    second: '#b9aa88',
  },
  petrol: {
    head: 'bell',
    eyes: 'glass',
    ears: 'cups',
    chest: 'bands',
    arms: 'bands',
    main: '#2f5a63',
    second: '#cfc4ac',
    cloth: 'dark',
  },
  cream: {
    head: 'hammer',
    ears: 'shell',
    chest: 'drum',
    main: '#cfc4ac',
    second: '#5e332a',
    cloth: 'striped',
  },
  red: {
    head: 'anvil',
    ears: 'speaker',
    chest: 'motor',
    main: '#8a3a26',
    second: '#2b2522',
    cloth: 'dark',
    build: 'classic',
  },
  soot: {
    head: 'mask',
    eyes: 'neonBar',
    ears: 'pebble',
    chest: 'tortoise',
    main: '#2b2522',
    second: '#8a3a26',
    cloth: 'dark',
    light: 'red',
  },
  lady: {
    head: 'bell',
    eyes: 'neonPair',
    ears: 'pebble',
    size: 'short',
    chest: 'pebble',
    main: '#5e332a',
    second: '#cfc4ac',
    trim: 'brass',
    cloth: 'leader',
    light: 'gold',
  },
  biker: {
    head: 'crate',
    eyes: 'straight',
    ears: 'pebble',
    coat: 'biker-road',
    cloth: 'leather',
    cut: 'straight',
    main: '#6b6a45',
    second: '#33291c',
  },
  hat: {
    head: 'block',
    eyes: 'lone',
    ears: 'cushion',
    bubble: 'drover',
    coat: 'pilot',
    dye: 'brown',
    main: '#a98a62',
    second: '#5e332a',
  },
  green: {
    head: 'hound',
    eyes: 'glass',
    ears: 'turbine',
    chest: 'coin',
    main: '#5d7a68',
    second: '#c79a2e',
    cloth: 'sand',
  },
  sky: {
    head: 'boiler',
    eyes: 'lozenge',
    ears: 'dome',
    chest: 'twin',
    main: '#7f9fa6',
    second: '#5e332a',
    cloth: 'dark',
  },
  bulb: {
    head: 'bulb',
    chest: 'lit',
    main: '#c79a2e',
    second: '#4a3a2c',
    cloth: 'dark',
    light: 'gold',
  },
  chrome: {
    head: 'bell',
    eyes: 'glass',
    ears: 'dome',
    chest: 'pebble',
    finish: 'chrome',
    trim: 'steel',
    light: 'gold',
    main: '#b9b5ae',
    second: '#2b2522',
    cloth: 'dark',
  },
  dome: {
    head: 'block',
    top: 'brain',
    eyes: 'neon',
    ears: 'cups',
    chest: 'keel',
    main: '#cfc4ac',
    second: '#b5541f',
    cloth: 'dark',
  },
} satisfies Record<string, Partial<RobotBuild>>;
