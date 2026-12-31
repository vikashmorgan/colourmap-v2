/** The people of the three rooms: who they are, how they stand, what they hold. */

import * as THREE from 'three';
import { MINERS } from '@/components/canyon/miners';
import { type Pose, posed } from '@/components/jazz/folk';
import { box } from '@/components/jazz/furniture';
import { Kit, place, skin, tube, V } from '@/components/lake/kit';
import type { ArmyKind } from '@/components/mothership/army-coats';
import { COMRADES } from '@/components/mothership/comrades';
import type { Dressed } from '@/components/mothership/cowboy';
import { type RobotChoice, rebelRobot } from '@/components/mothership/rebel-robot';
import { inFewPieces } from '@/components/space/lounge-robots';
import { later } from '@/components/space/slices';
import { type Many, type P3, PAINT, RANK } from './room';

export interface Man {
  choice: RobotChoice;
  at: P3;
  yaw: number;
  pose: Pose;
  /** What he holds, in his own space: feet at 0, he looks along +z, his right hand is at x under 0. */
  held?: (k: Kit) => void;
  big?: number;
  /** Only his clothes, hung up. */
  empty?: boolean;
  /** When he is there: always, to walk among on a computer (when nothing is said), or only for a picture. */
  who?: Many;
  /** Far from every picture: built with less. */
  far?: boolean;
}

export const paint = (plate: string, second: string, light = '#ff5a12') => ({
  plate,
  second,
  dark: '#2a1f19',
  trim: '#8a7f73',
  pad: '#2a1d16',
  light,
  painted: true,
});
/** Asked 2026-12-30: "all the Russian guys should have a big red star on the back of their jackets, or their
 * lab coats, or their army jackets". So nobody here carries anything over his. */
const man = (
  kind: ArmyKind,
  [skull, face, ears]: [string, string, string],
  tone: ReturnType<typeof paint>,
  hat: string | null,
  cloth: string,
  more: object = {},
) =>
  ({
    head: { skull, face, ears, tone, neck: 'bellows', ...(hat && { hat }) },
    army: { kind, light: true },
    cut: 'army',
    hands: 'two paints',
    discs: false,
    cloth,
    star: 'back',
    ...more,
  }) as unknown as RobotChoice;

const T = {
  ochre: paint('#a5772c', '#4a3a2c'),
  brown: paint('#8a5a3c', '#43332b'),
  cream: paint('#c8b894', '#7d523c'),
  jade: paint('#5d7a68', '#94663f'),
  red: paint('#8a3a26', '#4a3a2c', '#ff1c0a'),
  white: paint('#cfc4ac', '#8a3a26'),
  olive: paint('#6b6a45', '#33291c'),
  sky: paint('#7f9fa6', '#5e332a'),
};

/** Soldiers: field shirts and side caps, the pointed cap now and then. */
export const SOLDIERS: RobotChoice[] = [
  man('field', ['hound', 'straight', 'pebble'], T.brown, 'budenovka', 'khaki'),
  man('field', ['block', 'lone', 'cushion'], T.white, 'side', 'khaki'),
  man('field', ['bell', 'glass', 'dome'], T.ochre, 'budenovka', 'khaki'),
  man('field', ['boiler', 'lozenge', 'dome'], T.sky, 'side', 'khaki'),
  man('field', ['crate', 'straight', 'cups'], T.olive, 'budenovka', 'khaki'),
];
/** Guards: long coats, fur hats. */
export const GUARDS: RobotChoice[] = [
  man('icebear' as ArmyKind, ['anvil', 'neonBar', 'speaker'], T.red, 'budenovka', 'fieldgrey', {}),
  man('icebear' as ArmyKind, ['bell', 'glass', 'pebble'], T.cream, 'budenovka', 'fieldgrey', {}),
];
export const OFFICERS: RobotChoice[] = [
  man('parade', ['crate', 'lone', 'dome'], T.jade, 'peaked', 'officer'),
  man('greatcoat', ['bell', 'glass', 'dome'], T.cream, 'peaked', 'officer', { body: 'shield' }),
  man(
    'redline',
    ['crate', 'neon', 'cups'],
    paint('#5a5148', '#2b2522', '#ff1c0a'),
    'peaked',
    'leather',
  ),
  man('parade', ['hound', 'straight', 'pebble'], T.sky, 'peaked', 'officer'),
];
export const GENERAL = man(
  'bear' as ArmyKind,
  ['block', 'lone', 'dome'],
  T.red,
  'peaked',
  'officer',
);
export const WORKERS: RobotChoice[] = [
  { ...MINERS.hardhat, star: 'back' } as RobotChoice,
  man('field', ['bell', 'glass', 'pebble'], T.cream, 'side', 'khaki', {
    army: { kind: 'field', rolled: true, light: true },
  }),
  { ...MINERS.lamp, star: 'back' } as RobotChoice,
  man('padded', ['crate', 'straight', 'cups'], T.olive, null, 'khaki', { body: 'grille' }),
  man('field', ['boiler', 'lozenge', 'dome'], T.sky, 'ushanka', 'canvas', {
    army: { kind: 'field', rolled: true, light: true },
  }),
  { ...MINERS.canary, star: 'back' } as RobotChoice,
  man('padded', ['block', 'lone', 'cushion'], T.white, 'side', 'canvas', { body: 'grille' }),
];
export const COLONELS: RobotChoice[] = [
  COMRADES.colonelGreen,
  COMRADES.colonelGrey,
  COMRADES.colonelBlue,
];
export const SCIENTISTS: RobotChoice[] = [COMRADES.professor, COMRADES.chemist];
/** The two at the endless game. */
export const PLAYERS: RobotChoice[] = [COMRADES.chessWhite, COMRADES.chessBlack];
/** At the radars: one look, four faces. */
export const OPERATORS: RobotChoice[] = ['white', 'jade', 'ochre', 'red'].map((c) => ({
  ...COMRADES.operator,
  head: { ...(COMRADES.operator.head as object), tone: T[c as keyof typeof T] },
})) as RobotChoice[];

const { plank, cream, iron, black, brass, red } = PAINT;

/** A stick from a to b. */
export function stick(k: Kit, a: P3, b: P3, r: number, s: (typeof PAINT)[keyof typeof PAINT]) {
  const [p, q] = [V(...a), V(...b)];
  k.add(
    tube(r, r, p.distanceTo(q), 12),
    s,
    new THREE.Matrix4().compose(
      p.clone().add(q).multiplyScalar(0.5),
      new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), q.clone().sub(p).normalize()),
      V(1, 1, 1),
    ),
  );
}

/** Asked 2026-12-29: "the scientist needs to have like a document where he's like noting things and pointing
 * things with his finger". The first writes on a board, the second holds his papers and points. */
export const noting = (): Pick<Man, 'pose' | 'held'> => ({
  pose: {
    seat: null,
    lean: 0.06,
    hands: [
      [0.17, 1.14, 0.34],
      [-0.09, 1.27, 0.42],
    ],
    look: [0.16, 0, 0],
  },
  held: (k) => {
    const board = new THREE.Matrix4().makeRotationX(-0.75).setPosition(0.06, 1.2, 0.44);
    k.add(box(0.3, 0.42, 0.014), plank, board);
    k.add(box(0.26, 0.36, 0.02), cream, board);
    k.add(box(0.12, 0.03, 0.034), brass, board.clone().multiply(place(0, 0.19, 0.004)));
    for (let i = 0; i < 9; i++)
      k.add(
        box(0.1 + 0.1 * Math.abs(Math.sin(i * 2.3)), 0.006, 0.022),
        black,
        board.clone().multiply(place(-0.02, 0.13 - i * 0.026, 0)),
      );
    stick(k, [-0.11, 1.38, 0.38], [-0.03, 1.23, 0.45], 0.008, red);
  },
});
export const pointing = (up = 1.78): Pick<Man, 'pose' | 'held'> => ({
  pose: {
    seat: null,
    lean: 0.04,
    hands: [
      [0.2, 1.12, 0.3],
      [-0.2, up, 0.56],
    ],
    look: [-0.32, 0.04, 0],
  },
  held: (k) => {
    for (let i = 0; i < 4; i++)
      k.add(
        box(0.22, 0.31, 0.003),
        cream,
        new THREE.Matrix4()
          .makeRotationX(-0.7)
          .setPosition(0.13 + i * 0.012, 1.18 + i * 0.004, 0.4 - i * 0.006),
      );
    // The finger, straight on from his arm.
    const way = V(-0.2, up, 0.56)
      .sub(V(-0.26, 1.5, 0.05))
      .normalize();
    const from = V(-0.2, up, 0.56).addScaledVector(way, 0.05);
    const to = from.clone().addScaledVector(way, 0.13);
    stick(k, from.toArray() as P3, to.toArray() as P3, 0.0115, iron);
  },
});

/** Those who are there: everybody for a picture, fewer where you walk, fewest on a phone. */
export const crowd = (men: Man[], many: Many) =>
  men.filter((m) => RANK[m.who ?? 'most'] <= RANK[many]);

/** His right hand to the edge of his cap. */
export const SALUTE: Pose = {
  seat: null,
  hands: [
    [0.27, 0.86, 0.04],
    [-0.29, 1.775, 0.12],
  ],
  elbows: [
    [0.6, -0.3, -0.6],
    [-1, -0.3, 0.12],
  ],
  feet: [
    [0.09, 0, 0],
    [-0.09, 0, 0],
  ],
};
export const ATTENTION: Pose = {
  ...SALUTE,
  hands: [
    [0.27, 0.86, 0.04],
    [-0.27, 0.86, 0.04],
  ],
  elbows: undefined,
};

/**
 * Turns the right hand of a salute: in one line with the forearm, the palm down, the
 * thumb at the back. Its fingers must be flat (`flat` of his choice).
 */
export function palmDown(body: Pick<Dressed, 'root' | 'arms'>) {
  const { low, tip } = body.arms[1];
  body.root.updateMatrixWorld(true);
  const turn = body.root.getWorldQuaternion(new THREE.Quaternion()).invert();
  turn.multiply(low.getWorldQuaternion(new THREE.Quaternion()));
  // The hand hangs down its own y, its palm looks along its x.
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(turn);
  const palm = new THREE.Vector3(0, -1, 0.12);
  palm.addScaledVector(up, -palm.dot(up)).normalize();
  const thumb = new THREE.Vector3().crossVectors(palm, up);
  const hand = new THREE.Matrix4().makeBasis(palm, up, thumb);
  tip.quaternion.copy(turn.invert()).multiply(new THREE.Quaternion().setFromRotationMatrix(hand));
}

export class Crew {
  readonly group = new THREE.Group();
  /** Each of them, to hide who stands in the way of the camera. */
  readonly each: THREE.Group[] = [];
  private heads: { head: THREE.Object3D; at: THREE.Euler; nr: number }[] = [];

  constructor(men: readonly Man[], env: THREE.Texture | null, fine = true) {
    const things = skin(env, fine);
    const one = (m: Man, nr: number) => {
      const salutes = m.pose.elbows === SALUTE.elbows;
      const choice = salutes ? { ...m.choice, flat: true } : m.choice;
      const body = rebelRobot('plain', env, choice, fine && !m.far);
      const own = new THREE.Group();
      if (m.empty) body.head.visible = false;
      own.add(body.root);
      posed(body, m.pose);
      if (salutes) palmDown(body);
      if (m.held) {
        const k = new Kit(fine);
        m.held(k);
        own.add(new THREE.Mesh(k.done(), things));
      }
      inFewPieces(own, [body.head]);
      own.traverse((o) => {
        if (o instanceof THREE.Mesh) o.castShadow = o.receiveShadow = true;
      });
      own.position.set(...m.at);
      own.rotation.y = m.yaw;
      own.scale.setScalar(m.big ?? 1);
      this.group.add(own);
      this.each.push(own);
      this.heads.push({ head: body.head, at: body.head.rotation.clone(), nr });
    };
    men.forEach((m, nr) => {
      later(() => one(m, nr));
    });
  }

  /** Nobody is a statue: heads move a little. */
  update(t: number) {
    for (const { head, at, nr } of this.heads) {
      const s = t + nr * 2.7;
      head.rotation.set(at.x + 0.015 * Math.sin(s * 0.7), at.y + 0.05 * Math.sin(s * 0.21), at.z);
    }
  }
}
