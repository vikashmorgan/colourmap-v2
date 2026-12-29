/**
 * Everybody who walks, waits and watches along the Canyon Race (docs/specs/drive-canyon-race.md, "Its
 * people"), made from the same robot pack as the rest of the game. Asked 2026-12-28, of the simple
 * figures that stood there: "The robots you made are actually really cool, but can you make those heads
 * with the robot pack we've already designed? … And you add just their clothes and the new heads you
 * made and so on, and the helmets, etc."
 *
 * What they had stays: long open coats in old browns, black faces with one bar of light, hoods, wide
 * hats, helmets, packs, staffs and rifles. How they hold themselves is `MOODS`.
 */

import * as THREE from 'three';
import { ARM, reach } from '@/components/mothership/lantern-suit';
import type { Fitted, RobotChoice } from '@/components/mothership/rebel-robot';
import { buildRebel, type RebelView, type RobotKind } from '@/components/mothership/rebels';
import type { Wear } from '@/components/mothership/tailor';
import { rayRifle } from '@/components/pirates/rifle';
import { bead, hang, pipe, ring, type Site, type Tone, turned } from '@/components/robots/kit';
import type { Mood } from '@/lib/art/space-canyon-land';
import { MINE, type MineHead, mineHead } from './mine-heads';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const LIGHT = '#ff8a2a';
const paint = (plate: string, second: string, stripe?: string): Tone => ({
  plate,
  second,
  dark: '#1d1714',
  trim: '#a9743f',
  pad: '#4a3020',
  light: LIGHT,
  painted: true,
  stripe,
});
const dyed = (
  base: string,
  worn: string,
  deep: string,
): Wear & Record<'worn' | 'deep', string> => ({ base, worn, deep });
const CLOTH = {
  umber: dyed('#4a3021', '#8d6545', '#1c110a'),
  sand: dyed('#9a7a53', '#d0ab7c', '#46331f'),
  bone: dyed('#a89572', '#dccba6', '#4f432f'),
  rust: dyed('#6e3322', '#b46c49', '#29110b'),
  olive: dyed('#4d4932', '#8c8460', '#1e1c12'),
  soot: dyed('#2b2420', '#6b594b', '#0f0c0a'),
  ochre: dyed('#8d6231', '#cd9f63', '#3a240f'),
};
type Cloth = keyof typeof CLOTH;

const IRON = paint('#57504a', '#26201d');
const BRONZE = paint('#7a5638', '#33251c');

const coat = (
  leather: Cloth,
  lining: Cloth,
  long = 0.84,
  kind: 'captain' | 'officer' = 'captain',
): RobotChoice => ({ coat: { kind, leather: CLOTH[leather], lining: CLOTH[lining] }, long });

interface Someone {
  kind: RobotKind;
  choice: RobotChoice;
}
const someone = (choice: RobotChoice): Someone => ({ kind: 'robot-tall', choice });

/** Sooty, bare armed, under one of the old mine's own heads, lamp and all. */
const hauler = (head: MineHead, metal: string, second: string, more: RobotChoice): Someone => ({
  kind: 'robot-plain',
  choice: {
    own: {
      tone: { ...MINE, plate: metal, second },
      head: (env, fine) => mineHead(head, env, fine),
    },
    hands: 'two paints',
    bare: true,
    look: { metal, second },
    ...more,
  },
});

export const CANYON_FOLK = {
  /** On foot, hooded, with everything they own on their back. */
  pilgrim: someone({
    ...coat('sand', 'umber'),
    head: { skull: 'helm', face: 'neonBar', neck: 'bellows', tone: BRONZE },
    hood: CLOTH.sand,
    pack: 'bundle',
    torso: 'wedge',
    cut: 'boots',
    cloth: 'dark',
    seed: 1.3,
  }),
  /** On foot, under a hat as wide as his shoulders. */
  drover: someone({
    ...coat('umber', 'ochre', 0.74),
    head: {
      skull: 'block',
      face: 'neonBar',
      ears: 'pebble',
      neck: 'bellows',
      hat: 'drover',
      tone: IRON,
    },
    pack: 'bundle',
    torso: 'drum',
    cut: 'boots',
    cloth: 'striped',
    seed: 2.1,
  }),
  /** On foot in a poncho, with a beam across the helmet. */
  porter: someone({
    head: { skull: 'beamed', face: 'neonBar', neck: 'bellows', tone: paint('#a88d66', '#4a3428') },
    cloak: {
      ...CLOTH.bone,
      whole: true,
      holes: [
        [0.42, 0.84, 0.03],
        [0.9, 0.78, 0.024],
      ],
    },
    pack: 'bundle',
    hands: 'paint',
    cut: 'boots',
    cloth: 'sand',
    seed: 3.4,
  }),
  /** Rode here before you: a striped helmet, a racer's jacket. */
  ace: {
    kind: 'robot-plain',
    choice: {
      lamp: { helmet: 'racer', neck: 'bellows', tone: paint('#a8552e', '#33251c', '#d8c59c') },
      biker: { kind: 'racer', sign: false },
      body: 'pistons',
      hands: 'two paints',
      cut: 'biker',
      cloth: 'leather',
      discs: false,
    },
  },
  /** The same, in ochre, sleeves rolled up. */
  veteran: {
    kind: 'robot-plain',
    choice: {
      lamp: { helmet: 'racer', neck: 'bellows', tone: paint('#b58431', '#3c3029', '#5b2f22') },
      biker: { kind: 'road', sign: false, rolled: true },
      body: 'shield',
      hands: 'two paints',
      cut: 'biker',
      cloth: 'jeans',
      discs: false,
    },
  },
  /** An old racer with goggles on the hat. */
  marshal: {
    kind: 'robot-plain',
    choice: {
      ...coat('olive', 'sand', 0.7),
      head: {
        skull: 'crate',
        face: 'neonBar',
        ears: 'cushion',
        neck: 'bellows',
        hat: 'goggles',
        tone: paint('#c4b698', '#4e2620'),
      },
      torso: 'coin',
      cut: 'boots',
      cloth: 'ochre',
    },
  },
  /** Keeps a tea shack. */
  keeper: {
    kind: 'robot-plain',
    choice: {
      head: {
        skull: 'rails',
        face: 'neonBar',
        ears: 'dome',
        neck: 'bellows',
        tone: paint('#5d7a68', '#8a5a34'),
      },
      cloak: {
        ...CLOTH.rust,
        whole: true,
        holes: [
          [0.1, 0.86, 0.026],
          [0.6, 0.9, 0.03],
        ],
      },
      hands: 'paint',
      cut: 'straight',
      cloth: 'sand',
      seed: 5.2,
    },
  },
  /** On the bridges, hooded, with a rifle. */
  watch: someone({
    ...coat('soot', 'rust', 0.84),
    head: { skull: 'helm', face: 'neonBar', neck: 'bellows', tone: IRON },
    hood: CLOTH.soot,
    torso: 'wedge',
    cut: 'boots',
    cloth: 'dark',
    seed: 4.4,
  }),
  /** On the bridges, bareheaded, in an officer's coat. */
  sentry: someone({
    ...coat('rust', 'soot', 0.84, 'officer'),
    head: {
      skull: 'rails',
      face: 'neonBar',
      neck: 'bellows',
      tops: ['antennas'],
      tone: BRONZE,
    },
    torso: 'coin',
    cut: 'boots',
    cloth: 'dark',
    seed: 6.1,
  }),
  /** Pushes carts of ore, under a miner's steel hat. */
  hauler: hauler('hardhat', '#8a6430', '#3f342c', { torso: 'motor', cut: 'boots', cloth: 'dark' }),
  /** The same, a miner's lamp for a head. */
  carter: hauler('lamp', '#6e5a48', '#7a4326', { torso: 'drum', cut: 'boots', cloth: 'sand' }),
} satisfies Record<string, Someone>;
export type FolkName = keyof typeof CANYON_FOLK;
export const FOLK_NAMES = Object.keys(CANYON_FOLK) as FolkName[];

/** How high their hips are over the sand, so a staff finds it. */
const HIPS = 0.93;
/** How long a staff is (m). */
export const STAFF = 1.96;

/** A traveller's staff along +z from its foot: old wood, a cloth round the grip, a small lamp on top. */
function staff({ p, t }: Pick<Site, 'p' | 't'>): THREE.Group {
  const g = new THREE.Group();
  const s = { p, t, g };
  const wood = p.pad('#5f4128');
  turned(
    s,
    g,
    [
      [0, 0],
      [0.012, 0.002],
      [0.0165, 0.05],
      [0.0145, 0.6],
      [0.0175, 1.2],
      [0.016, STAFF - 0.1],
      [0, STAFF - 0.098],
    ],
    wood,
    16,
  );
  for (let i = 0; i < 8; i++) ring(s, g, 0.0185, 0.0055, 1.1 + i * 0.0108, p.pad('#8a6d48'));
  const top = hang(g, V(0, 0, STAFF - 0.11));
  turned(
    s,
    top,
    [
      [0, 0],
      [0.026, 0.002],
      [0.028, 0.016],
      [0.02, 0.018],
    ],
    p.worn(t.trim),
    20,
  );
  turned(
    s,
    top,
    [
      [0.018, 0.018],
      [0.021, 0.05],
      [0.018, 0.084],
      [0, 0.09],
    ],
    p.glow(LIGHT, 2.2),
    16,
  );
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const [x, y] = [Math.cos(a) * 0.026, Math.sin(a) * 0.026];
    pipe(
      s,
      top,
      [V(x, y, 0.012), V(x * 1.12, y * 1.12, 0.05), V(x * 0.5, y * 0.5, 0.106)],
      0.003,
      p.worn(t.trim),
    );
  }
  return g;
}

/** Where the hands are, from the waist: [left, right], and which way each elbow goes. */
interface Hold {
  hands: [THREE.Vector3, THREE.Vector3];
  elbows: [THREE.Vector3, THREE.Vector3];
  /** The rifle: the way its barrel points from the right hand. */
  rifle?: THREE.Vector3;
}
const OUT = (s: number, down = -1, back = -0.3) => V(s * 0.9, down, back);

/** How each mood holds itself at second `t` (s), for somebody whose own beat is `late`. */
export const MOODS: Record<Mood, (t: number, armed: boolean) => Hold> = {
  guard: () => ({
    hands: [V(0.17, 0.33, 0.33), V(-0.13, 0.14, 0.3)],
    elbows: [OUT(1), OUT(-1)],
    rifle: V(0.72, 0.62, 0.1),
  }),
  // At ease: hands by their sides, or the rifle over a shoulder.
  lean: (_t, armed) => ({
    hands: [V(0.36, -0.1, 0.1), armed ? V(-0.22, 0.34, 0.29) : V(-0.36, -0.08, 0.13)],
    elbows: [OUT(1, -0.2, -0.6), armed ? OUT(-1) : OUT(-1, -0.2, -0.6)],
    rifle: V(-0.06, 0.6, -0.72),
  }),
  cheer: (t) => {
    const up = 0.05 * Math.sin(t * 5);
    return {
      hands: [V(0.34, 0.42, 0.27), V(-0.36, 0.93 + up, 0.12)],
      elbows: [OUT(1), OUT(-1, -0.2, 0.1)],
      rifle: V(0.75, 0.62, 0.1),
    };
  },
  wave: (t) => {
    const s = 0.08 * Math.sin(t * 5);
    return {
      hands: [V(0.44 + s, 0.93, 0.08), V(-0.44 + s, 0.95, 0.08)],
      elbows: [OUT(1, -0.2, 0.1), OUT(-1, -0.2, 0.1)],
    };
  },
  // Both hands low on a cart's grips.
  push: () => ({
    hands: [V(0.3, 0.1, 0.44), V(-0.3, 0.1, 0.44)],
    elbows: [OUT(1, -0.6, -0.8), OUT(-1, -0.6, -0.8)],
  }),
  walk: (t) => ({
    hands: [V(0.36, -0.08, 0.08 - 0.12 * Math.sin(t * 5)), V(-0.43, 0.06, 0.4)],
    elbows: [OUT(1, -0.2, -0.6), OUT(-1, -0.4)],
  }),
};

export interface FolkBody {
  view: RebelView;
  /** What turns, what reaches, and what is held, for whoever draws them apart (folk-bake.ts). */
  parts: {
    head: THREE.Object3D;
    arms: THREE.Object3D[];
    gun: THREE.Object3D;
    staff: THREE.Object3D;
  };
  /** From the next update on they hold themselves like this. */
  mood(mood: Mood, armed: boolean): void;
}

/** One of them, whole. `fine` off on a phone, and wherever there are many. */
export function buildFolk(name: FolkName, env: THREE.Texture | null, fine = true): FolkBody {
  const { kind, choice } = CANYON_FOLK[name] as Someone;
  let now: { mood: Mood; armed: boolean } = { mood: 'lean', armed: false };
  let parts: FolkBody['parts'] | null = null;
  const extra = (b: Fitted) => {
    const gun = rayRifle(b.site.p);
    const stick = staff(b.site);
    gun.userData.part = 'rifle';
    stick.userData.part = 'staff';
    b.chest.add(gun, stick);
    // The lamp on a miner's hat, or in his lamp of a head, big enough to see from far.
    const lamps: Partial<Record<FolkName, [number, THREE.Vector3]>> = {
      hauler: [0.036, V(0, 0.115, 0.155)],
      carter: [0.05, V(0, 0.01, 0.07)],
    };
    const lamp = lamps[name];
    if (lamp) bead(b.site, b.head, ...lamp, b.site.p.glow(LIGHT, 2.4));
    parts = { head: b.head, arms: b.arms.map((a) => a.group), gun, staff: stick };
    return (t: number) => {
      const hold = MOODS[now.mood](t, now.armed);
      gun.visible = now.armed && !!hold.rifle;
      stick.visible = now.mood === 'walk';
      b.arms.forEach((arm, i) => {
        reach(arm, ARM, hold.hands[i], hold.elbows[i], V(i ? 0.4 : -0.4, 0, 1));
        arm.tip.rotation.set(0, 0, 0);
      });
      const right = hold.hands[1];
      if (hold.rifle) {
        gun.position.copy(right);
        gun.quaternion.setFromUnitVectors(V(0, 1, 0), hold.rifle.clone().normalize());
      }
      const foot = V(right.x - 0.03, -HIPS, right.z + 0.07);
      stick.position.copy(foot);
      stick.quaternion.setFromUnitVectors(V(0, 0, 1), right.clone().sub(foot).normalize());
    };
  };
  const view = buildRebel(kind, env, { ...choice, extra }, fine);
  if (!parts) throw new Error(`${name} has no body`);
  return {
    view,
    parts,
    mood(mood, armed) {
      now = { mood, armed };
    },
  };
}
