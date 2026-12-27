/**
 * Two lizard men (docs/specs/drive-blade.md, "The lizard men"): the robot lizard's own head and worn
 * copper on a body that stands on two legs and fights with a blade. Asked 2026-12-26: "the cowboy and
 * prowl would be used for some enemies, humanoid enemies, like … lizard man or something. Because it's
 * a bit funny." The drifter wears a hat and walks like a cowboy; the sneak is thin, crested, and prowls.
 */

import * as THREE from 'three';
import { ARM, LEG, WAIST } from '@/components/mothership/lantern-suit';
import { DARK, forge, horn, lathe, moved, type Piece, RIM, TAU } from '@/components/ride/forge';
import { buildHead } from '@/components/ride/lizard-head';
import { lizardSkin, warmLight } from '@/components/ride/skin';
import { COPPER } from '@/components/space/copper';

export type LizardKind = 'drifter' | 'sneak';

/** Pale worn copper, never black (asked 2026-12-25, of the lizard). */
const CLAW = '#e6c79c';
const FLAT: [number, number, number] = [Math.PI / 2, 0, 0];
const SNOUT = 0.225;

/** The colours of the lapping plates, and how thick each is. */
const LOOK: Record<LizardKind, { tones: string[]; k: number; broad: number }> = {
  drifter: { tones: [COPPER.copper, COPPER.sand, COPPER.copper, COPPER.burnt], k: 1, broad: 0.245 },
  sneak: { tones: [COPPER.burnt, COPPER.copper, COPPER.burnt, COPPER.iron], k: 0.84, broad: 0.2 },
};

export function lizardMats(env: THREE.Texture | null) {
  const metal = (color: string, metalness: number, roughness: number) =>
    new THREE.MeshStandardMaterial({ color, metalness, roughness, envMap: env });
  return {
    /** Every plate of the body: only for pieces made by `forge`. */
    suit: lizardSkin(env),
    plate: metal(COPPER.copper, 0.85, 0.36),
    dark: metal(COPPER.burnt, 0.6, 0.5),
    glass: metal(DARK, 0.3, 0.2),
    glow: new THREE.MeshBasicMaterial({
      color: new THREE.Color('#ff9c34').multiplyScalar(1.5),
      toneMapped: false,
    }),
  };
}
type Mats = ReturnType<typeof lizardMats>;

const mesh = (pieces: Piece[], mat: THREE.Material, seed = 0) => {
  const m = new THREE.Mesh(forge(pieces, seed), mat);
  m.castShadow = true;
  return m;
};
/** A shell round y from `y0` up to `y1`, flared at its foot so it laps over the one below. */
const shell = (
  y0: number,
  y1: number,
  r0: number,
  r1: number,
  colour: string,
  wide = 1,
): Piece => ({
  geo: moved(
    lathe(
      [
        [r0 * 0.9, y0 - 0.004],
        [r0 * 1.06, y0],
        [r0 * 1.07, y0 + 0.012],
        [(r0 + r1) / 2 + 0.006, (y0 + y1) / 2],
        [r1, y1],
        [r1 * 0.8, y1 + 0.012],
      ],
      30,
    ),
    [0, 0, 0],
    [0, 0, 0],
    [wide, 1, 0.84],
  ),
  colour,
});
const band = (y: number, r: number, tube: number, wide = 1, colour: string = RIM): Piece => ({
  geo: moved(new THREE.TorusGeometry(r, tube, 8, 32), [0, y, 0], FLAT, [wide, 0.84, 1]),
  colour,
});
/** A crest plate leaning back, its foot at y 0. */
const fin = (at: [number, number, number], high: number, lean: number, colour: string): Piece => ({
  geo: moved(
    horn(
      [
        [0, -0.03, 0.03],
        [0, high * 0.5, -0.01],
        [0, high, -high * 0.75],
      ],
      0.05,
      0.004,
      0.3,
    ),
    at,
    [lean, 0, 0],
  ),
  colour,
});

/** The chest in four lapping shells over a dark core, and the hips under it. */
function dressTrunk(m: Mats, kind: LizardKind, chest: THREE.Group, hips: THREE.Group) {
  const { tones, broad } = LOOK[kind];
  const b = broad;
  chest.add(
    mesh(
      [
        shell(WAIST - 0.05, 0.27, b * 0.62, b * 0.8, tones[1], 1.12),
        shell(0.22, 0.38, b * 0.82, b * 0.98, tones[0], 1.12),
        shell(0.34, 0.5, b * 0.98, b * 0.9, tones[2], 1.12),
        shell(0.46, 0.6, b * 0.82, b * 0.34, tones[3], 1.12),
        band(0.345, b * 1.02, 0.009, 1.12),
        // The neck, reaching forward.
        {
          geo: horn(
            [
              [0, 0.5, -0.02],
              [0, 0.64, -0.03],
              [0, 0.78, 0.02],
            ],
            0.1,
            0.085,
          ),
          colour: COPPER.iron,
        },
        ...[0.6, 0.655, 0.71].map((y, i) => band(y, 0.108 - i * 0.004, 0.016, 1, tones[i % 2])),
        ...[0.24, 0.36, 0.48, 0.58].map((y, i) =>
          fin([0, y, -b * 0.8 + i * 0.018], kind === 'sneak' ? 0.16 : 0.09, -0.7, COPPER.sand),
        ),
      ],
      m.suit,
      kind === 'sneak' ? 4 : 1,
    ),
  );
  hips.add(
    mesh(
      [
        {
          geo: moved(
            new THREE.SphereGeometry(b * 0.62, 26, 18),
            [0, 0.0, 0],
            [0, 0, 0],
            [1.2, 0.9, 0.95],
          ),
          colour: tones[3],
        },
        shell(-0.02, 0.1, b * 0.72, b * 0.6, tones[0], 1.15),
        band(0.0, b * 0.75, 0.014, 1.15),
      ],
      m.suit,
      2,
    ),
  );
}

/** What the drifter wears: a hat with a dented crown and turned-up sides, and a neckerchief. */
function hat(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'hat';
  const felt = new THREE.MeshStandardMaterial({
    color: 0x5a3420,
    roughness: 0.88,
    side: THREE.DoubleSide,
  });
  const brim = new THREE.RingGeometry(0.1, 0.27, 48, 8).rotateX(-Math.PI / 2);
  const p = brim.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, z] = [p.getX(i), p.getZ(i)];
    const out = Math.max(0, Math.hypot(x, z) - 0.12) / 0.15;
    const side = Math.abs(x) / Math.hypot(x, z);
    p.setXYZ(i, x * (1 - 0.12 * out * side), out ** 1.6 * (0.13 * side ** 2 - 0.03), z * 1.12);
  }
  brim.computeVertexNormals();
  const crown = lathe(
    [
      [0.128, 0],
      [0.122, 0.06],
      [0.112, 0.13],
      [0.085, 0.165],
      [0.001, 0.16],
    ],
    36,
  );
  const c = crown.attributes.position;
  for (let i = 0; i < c.count; i++) {
    const [x, y] = [c.getX(i), c.getY(i)];
    // Pressed in along the top.
    if (y > 0.1) c.setY(i, y - 0.05 * Math.exp(-((x / 0.035) ** 2)));
  }
  crown.scale(1, 1, 1.18);
  crown.computeVertexNormals();
  const ribbon = new THREE.Mesh(
    new THREE.TorusGeometry(0.128, 0.011, 8, 40),
    new THREE.MeshStandardMaterial({ color: RIM, metalness: 0.8, roughness: 0.35 }),
  );
  ribbon.rotation.x = Math.PI / 2;
  ribbon.scale.y = 1.18;
  ribbon.position.y = 0.014;
  g.add(new THREE.Mesh(brim, felt), new THREE.Mesh(crown, felt), ribbon);
  for (const o of g.children) o.castShadow = true;
  return g;
}

function neckerchief(): THREE.Group {
  const g = new THREE.Group();
  const cloth = new THREE.MeshStandardMaterial({
    color: 0x7d2e18,
    roughness: 0.92,
    side: THREE.DoubleSide,
  });
  const roll = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.032, 10, 32), cloth);
  roll.rotation.x = Math.PI / 2 + 0.22;
  roll.position.set(0, 0.6, 0);
  const flap = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.2, 4, 1, true), cloth);
  flap.scale.z = 0.25;
  flap.rotation.set(Math.PI - 0.22, 0, 0);
  flap.position.set(0, 0.5, 0.185);
  g.add(roll, flap);
  return g;
}

/** One arm or leg: the same bones as everybody's, in lapping plates. A foot has three toes and a heel. */
export function lizardLimb(m: Mats, kind: LizardKind, leg: boolean) {
  const { tones, k } = LOOK[kind];
  const [l0, l1] = leg ? LEG : ARM;
  const r = (leg ? 0.1 : 0.066) * k;
  const upper = new THREE.Group();
  // Built from the shoulder (or the hip) up to the joint.
  const h = l0 / 2;
  upper.add(
    mesh(
      [
        shell(-h, -h * 0.1, r * 1.22, r * 1.12, tones[0]),
        shell(-h * 0.25, h * 0.45, r * 1.16, r * 0.9, tones[1]),
        shell(h * 0.3, h, r * 0.94, r * 0.68, tones[0]),
      ],
      m.suit,
      leg ? 1 : 3,
    ),
  );
  const joint = new THREE.Group();
  joint.add(
    mesh(
      [
        { geo: new THREE.SphereGeometry(r * 0.92, 20, 14), colour: COPPER.burnt },
        // A thorn on the elbow, a guard on the knee.
        {
          geo: horn(
            leg
              ? [
                  [0, -0.02, r * 0.5],
                  [0, 0.05, r * 1.1],
                  [0, 0.13, r * 1.2],
                ]
              : [
                  [0, 0, -r * 0.4],
                  [0, 0.04, -r * 1.3],
                  [0, 0.1, -r * 2.1],
                ],
            r * 0.55,
            0.004,
          ),
          colour: COPPER.sand,
        },
      ],
      m.suit,
      6,
    ),
  );
  const lower = new THREE.Group();
  const s = l1 / 2;
  // Built from the wrist (or the ankle) up to the joint: thin below, full above.
  lower.add(
    mesh(
      [
        shell(-s, -s * 0.2, r * 0.72, r * 0.8, tones[3]),
        shell(-s * 0.35, s * 0.85, r * 0.92, r * 0.86, tones[2]),
        band(-s * 0.9, r * 0.8, 0.009),
        {
          geo: horn(
            [
              [0, -s * 0.8, -r * 0.8],
              [0, 0, -r * 1.25],
              [0, s * 0.7, -r * 0.8],
            ],
            0.013,
            0.013,
          ),
          colour: COPPER.iron,
        },
      ],
      m.suit,
      5,
    ),
  );
  const end = new THREE.Group();
  if (!leg) {
    end.add(
      mesh(
        [
          band(0, r * 0.72, 0.012),
          { geo: new THREE.SphereGeometry(r * 0.66, 14, 10), colour: COPPER.burnt },
        ],
        m.suit,
        7,
      ),
    );
    return { parts: [upper, joint, lower, end] as const };
  }
  const toe = (yaw: number, long: number): Piece[] => {
    const at = (z: number, y: number): [number, number, number] => [
      Math.sin(yaw) * z * long,
      y,
      Math.cos(yaw) * z * long,
    ];
    return [
      {
        geo: horn([at(0.05, -0.01), at(0.6, -0.018), at(1, -0.04)], 0.042, 0.027),
        colour: tones[1],
      },
      {
        geo: horn([at(0.92, -0.036), at(1.18, -0.025), at(1.42, -0.064)], 0.024, 0.003),
        colour: CLAW,
      },
    ];
  };
  end.add(
    mesh(
      [
        { geo: new THREE.SphereGeometry(r * 0.72, 18, 12), colour: COPPER.burnt },
        ...toe(0, 0.2),
        ...toe(0.55, 0.18),
        ...toe(-0.55, 0.18),
        ...toe(Math.PI, 0.085),
      ],
      m.suit,
      8,
    ),
  );
  return { parts: [upper, joint, lower, end] as const };
}

/** A shell over the shoulder, two plates deep. */
export function lizardPad(m: Mats, kind: LizardKind): THREE.Object3D {
  const { tones, k } = LOOK[kind];
  const dome = (r: number, y: number, colour: string): Piece => ({
    geo: moved(new THREE.SphereGeometry(r, 26, 12, 0, TAU, 0, Math.PI * 0.52), [0, y, 0]),
    colour,
  });
  return mesh(
    [
      dome(0.118 * k, -0.02, tones[3]),
      dome(0.1 * k, 0.025, tones[1]),
      band(-0.022, 0.116 * k, 0.01, 1 / 0.84),
    ],
    m.suit,
    9,
  );
}

export const LINKS = 11;
/** How long each link of a tail is (m). */
export const linkLong = (i: number) => 0.135 - i * 0.004;
/** How a tail goes: it hangs back from the hips, trails behind each turn, and curls up at its end. */
export class Tail {
  readonly links: THREE.Object3D[] = [];
  private late: number[] = Array(LINKS).fill(0);
  private t = 0;

  /** Hangs one more link from the last, or the first from the hips. */
  protected hang(g: THREE.Object3D, hips: THREE.Object3D) {
    const i = this.links.length;
    g.position.set(0, i === 0 ? -0.02 : 0, i === 0 ? -0.08 : -linkLong(i - 1));
    (this.links[i - 1] ?? hips).add(g);
    this.links.push(g);
  }

  /** `turn`: how fast the body turns (rad/s); `stir`: 0 standing to 1 walking; `beat`: its step. */
  step(dt: number, turn: number, stir: number, beat: number, aloft: number) {
    this.t += dt;
    let ahead = THREE.MathUtils.clamp(-turn * 0.05, -0.3, 0.3);
    this.links.forEach((g, i) => {
      // Each link answers the one before it, a little later.
      this.late[i] += (ahead - this.late[i]) * (1 - Math.exp(-(16 - i) * dt));
      ahead = this.late[i];
      const u = i / LINKS;
      const sway =
        Math.cos(beat - i * 0.5) * (0.06 + 0.09 * u) * stir +
        Math.sin(this.t * 1.7 - i * 0.55) * (0.03 + 0.07 * u) * (1 - stir * 0.6);
      g.rotation.y = this.late[i] + sway;
      // Down from the hips, level over the floor, and up at the end; straight out behind in the air.
      const hang = i === 0 ? -0.72 : i < 4 ? 0.05 : 0.2;
      g.rotation.x = hang * (1 - aloft * 0.75);
    });
  }
}

/** The robot's, in lapping rings. */
export class LizardTail extends Tail {
  constructor(m: Mats, kind: LizardKind, hips: THREE.Group) {
    super();
    const { tones, k } = LOOK[kind];
    for (let i = 0; i < LINKS; i++) {
      const g = new THREE.Group();
      const r = (0.105 * (1 - i / LINKS) ** 0.85 + 0.012) * k;
      const next = (0.105 * (1 - (i + 1) / LINKS) ** 0.85 + 0.008) * k;
      const l = linkLong(i);
      const link: Piece[] = [
        {
          geo: moved(
            lathe(
              [
                [r * 0.75, -0.018],
                [r, 0],
                [(r + next) / 2 + 0.004, l * 0.6],
                [next * 1.12, l],
                [next * 0.9, l + 0.004],
              ],
              22,
            ),
            [0, 0, 0],
            [-Math.PI / 2, 0, 0],
          ),
          colour: tones[i % tones.length],
        },
      ];
      if (i > 0 && i < LINKS - 1 && (kind === 'sneak' || i % 2))
        link.push(
          fin(
            [0, r * 0.85, -l * 0.4],
            (kind === 'sneak' ? 1.1 : 0.7) * r + 0.02,
            -0.5,
            COPPER.sand,
          ),
        );
      g.add(mesh(link, m.suit, i * 1.3));
      this.hang(g, hips);
    }
  }
}

/** The whole of it, for `DuelBody` to move. */
export function dressLizard(
  m: Mats,
  kind: LizardKind,
  chest: THREE.Group,
  hips: THREE.Group,
  env: THREE.Texture | null,
  /** The drifter's hat and neckerchief. */
  hatted = true,
) {
  dressTrunk(m, kind, chest, hips);
  const head = new THREE.Group();
  const skull = buildHead(m.suit, warmLight('#ff9c34', 1.1), env);
  skull.group.scale.setScalar(SNOUT);
  skull.group.position.set(0, 0.2, 0.02);
  head.add(skull.group);
  if (kind === 'drifter' && hatted) {
    const h = hat();
    h.position.set(0, 0.305, 0.035);
    h.rotation.x = -0.14;
    head.add(h);
    chest.add(neckerchief());
  } else if (kind === 'sneak') {
    head.add(
      mesh(
        [0.13, 0.06, -0.01, -0.07].map((z, i) =>
          fin(
            [0, 0.29 - i * 0.012, z],
            0.12 + i * 0.03,
            -0.35,
            i % 2 ? COPPER.copper : COPPER.sand,
          ),
        ),
        m.suit,
        11,
      ),
    );
  }
  return { head, skull, tail: new LizardTail(m, kind, hips) };
}
