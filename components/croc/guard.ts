/**
 * Jack's two men on the roof (docs/specs/drive-jack-yoga.md): crocodiles in blue flowered bath robes
 * and dark glasses. One keeps his hands folded, one drinks the golden juice from the bottle.
 * In a man's size, feet on y 0, facing +z.
 */

import * as THREE from 'three';
import { body, carve, egg, rod, type Solid, skinOf, smooth } from '@/components/dali/solids';
import { PI, Smith, V } from '@/components/tower/smith';
import { hide, jackHead, leaves } from './head';
import { BACK, facing, foot, GREEN, hand, PALE, p3, round, within } from './paws';
import { JACK } from './skin';

export const GUARD_SIZE = 2.3;
const TRUNK = body([
  [egg([0, 1.02, 0.05], [0.34, 0.34, 0.33]), 0],
  [egg([0, 1.3, 0], [0.33, 0.2, 0.22]), 0.12],
  [rod([-0.24, 1.38, -0.01], [0.24, 1.38, -0.01], 0.13), 0.08],
]);
const HEAD = V(0, 1.56, 0.06);
const open = (y: number) => 0.01 + 0.5 * Math.max(0, y - 1.08);

const ROBE: Solid = (x, y, z) => {
  const about = Math.atan2(x, z);
  const low = smooth(0.95, 0.3, y);
  const skirt =
    rod([0, 0.9, 0.01], [0, 0.3, 0], 0.31, 0.35)(x, y, z) +
    low * (0.012 * Math.sin(about * 8) + 0.008 * Math.sin(about * 13 + 2));
  const all = body([
    [TRUNK, 0],
    [() => skirt, 0.1],
  ])(x, y, z);
  return Math.max(
    carve(all - 0.018, -Math.max(Math.abs(x) - open(y), 1.08 - y, -z), 0.012),
    0.33 - y,
  );
};

/** An arm in its wide sleeve, from shoulder to hand. */
function sleeved(
  m: Smith,
  h: number,
  line: { at: THREE.Vector3; elbow: THREE.Vector3; wrist: THREE.Vector3 },
  thumb: 1 | -1,
  palm: THREE.Vector3,
) {
  const { at, elbow, wrist } = line;
  const way = wrist.clone().sub(elbow).normalize();
  const cut = elbow.clone().lerp(wrist, 0.72);
  const f = body([
    [rod(p3(at), p3(elbow), 0.13, 0.115), 0],
    [rod(p3(elbow), p3(wrist), 0.112, 0.128), 0.05],
  ]);
  const sleeve: Solid = (x, y, z) =>
    Math.max(
      f(x, y, z) + 0.006 * Math.sin((x * 1.3 + y + z) * 32),
      (x - cut.x) * way.x + (y - cut.y) * way.y + (z - cut.z) * way.z,
    );
  m.add(skinOf(sleeve, ...round([at, elbow, wrist], 0.18), h * 1.2), JACK.robe);
  hide(
    m,
    rod(p3(elbow), p3(wrist), 0.075, 0.056),
    ...round([elbow, wrist], 0.1),
    h * 1.1,
    () => GREEN,
    () => 0.2,
  );
  within(m, facing(wrist.clone().addScaledVector(way, 0.04), palm, way), () =>
    hand(m, thumb, 'hold', h),
  );
}

/** A square bottle of golden juice with a green stopper, standing on y 0. */
export function bottle(m: Smith) {
  m.add(new THREE.CylinderGeometry(0.052, 0.055, 0.17, 20).translate(0, 0.09, 0), JACK.juice);
  m.turned(
    [
      [0.055, 0.17],
      [0.05, 0.2],
      [0.024, 0.235],
      [0.02, 0.29],
      [0.026, 0.292],
      [0.026, 0.305],
      [0, 0.306],
    ],
    JACK.juice,
    18,
  );
  m.bar(V(0, 0.3, 0), V(0, 0.34, 0), 0.019, 0.022, { colour: '#4f7a35', paint: JACK.wool.paint });
  m.turned(
    [
      [0.057, 0.055],
      [0.058, 0.057],
      [0.058, 0.133],
      [0.057, 0.135],
    ],
    { colour: '#d8c79c', paint: JACK.wool.paint },
    20,
  );
}

const LEFT = { at: V(0.32, 1.36, 0), elbow: V(0.44, 1.08, 0.08), wrist: V(0.14, 1.0, 0.41) };
const RIGHT = { at: V(-0.32, 1.36, 0), elbow: V(-0.45, 1.08, 0.08), wrist: V(-0.2, 1.05, 0.43) };

export class Guard {
  readonly group = new THREE.Group();
  readonly head = new THREE.Group();
  private arm = new THREE.Group();

  /** `skin` is Jack's own; `drinks`: he has a bottle in his right hand. */
  constructor(
    skin: THREE.Material,
    fine: boolean,
    private drinks: boolean,
  ) {
    const h = fine ? 0.017 : 0.03;
    const piece = (on: THREE.Group, at: THREE.Vector3, build: (m: Smith) => void) => {
      const m = new Smith(fine ? 0.7 : 0.45);
      build(m);
      const mesh = new THREE.Mesh(m.finish().translate(-at.x, -at.y, -at.z), skin);
      mesh.castShadow = mesh.receiveShadow = true;
      on.add(mesh);
    };
    piece(this.group, V(), (m) => {
      m.add(skinOf(ROBE, [-0.5, 0.3, -0.45], [0.5, 1.6, 0.5], h * 1.2), JACK.robe);
      hide(
        m,
        (x, y, z) => Math.max(TRUNK(x, y, z) + 0.004, 1.02 - y),
        [-0.4, 1.0, -0.3],
        [0.4, 1.6, 0.4],
        h * 1.2,
        () => GREEN.clone().lerp(PALE, 0.7),
        () => 0.45,
      );
      // The collar's edge, the belt and its two ends.
      const navy = { colour: '#22304a', paint: JACK.wool.paint };
      m.both((s) => {
        const edge = [1.06, 1.16, 1.26, 1.36, 1.45, 1.5].map((y) =>
          leaves(ROBE, V(s * (open(y) + 0.03), y, 0), V(0, 0, 1), 0.7).add(V(0, 0, 0.004)),
        );
        m.tube(edge, 0.017, navy, { sides: 7 });
      });
      const belt = Array.from({ length: 28 }, (_, i) => {
        const a = (i / 28) * PI * 2;
        return leaves(ROBE, V(0, 0.9, 0), V(Math.sin(a), 0, Math.cos(a)), 0.7);
      });
      for (const y of [-0.016, 0.016])
        m.tube(
          belt.map((p) => p.clone().add(V(0, y, 0))),
          0.02,
          navy,
          { seg: 60, sides: 7, closed: true },
        );
      const knot = leaves(ROBE, V(0.05, 0.9, 0), V(0, 0, 1), 0.7);
      m.ball(0.036, navy, knot);
      for (const [x, y] of [
        [0.05, -0.3],
        [-0.03, -0.24],
      ])
        m.tube(
          [knot, knot.clone().add(V(x, y / 2, 0.03)), knot.clone().add(V(x, y, 0.01))],
          0.014,
          navy,
        );
      m.both((s) => {
        hide(
          m,
          rod([s * 0.15, 0.45, 0], [s * 0.16, 0.12, 0], 0.085, 0.07),
          [-0.3, 0, -0.12],
          [0.3, 0.56, 0.12],
          h * 1.3,
          () => GREEN.clone().lerp(BACK, 0.3),
          () => 0.3,
        );
        within(m, facing(V(s * 0.16, 0.1, 0), V(s * 0.3, 0, 1), V(0, 1, 0)), () =>
          foot(m, s, h * 1.2),
        );
      });
      sleeved(m, h, LEFT, -1, V(-0.2, -0.3, -1));
    });
    piece(this.arm, RIGHT.at, (m) => {
      sleeved(m, h, RIGHT, 1, V(0.9, 0, 0.3));
      if (drinks) m.at(V(-0.08, 0.93, 0.56), [0.1, 0, 0], () => bottle(m));
    });
    this.arm.position.copy(RIGHT.at);
    piece(this.head, V(), (m) => jackHead(m, fine ? 0.014 : 0.026));
    this.head.position.copy(HEAD);
    this.head.scale.setScalar(0.86);
    this.group.add(this.arm, this.head);
    this.group.scale.setScalar(GUARD_SIZE);
  }

  /** `look`: how far round from ahead what he watches is (radians). */
  update(t: number, look = 0) {
    const s = t + (this.drinks ? 2.7 : 0);
    // Now and then one takes a sip, and the other shakes his head.
    const now = smooth(0, 1.1, s % 9) * smooth(4.2, 3, s % 9);
    this.group.rotation.z = 0.012 * Math.sin(s * 0.8);
    this.group.scale.y = GUARD_SIZE * (1 + 0.004 * Math.sin(s * 1.6));
    this.head.rotation.set(
      0.06 + 0.02 * Math.sin(s * 1.6) - (this.drinks ? 0.36 * now : 0),
      look + 0.08 * Math.sin(s * 0.5) + (this.drinks ? 0 : 0.16 * now * Math.sin(s * 6)),
      0,
      'YXZ',
    );
    this.arm.rotation.x = this.drinks ? -0.62 * now : 0.02 * Math.sin(s * 1.6);
  }
}
