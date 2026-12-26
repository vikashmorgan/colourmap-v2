/**
 * The head of the Nomad's lance (docs/specs/drive-mothership.md, "The Rebels"), asked 2026-12-26:
 * "just like 2 bars, one shorter than the other, you know, like some kind of a 2-bar fork that can
 * kind of like electrify the people. But it's like warm orange electricity."
 *
 * Two bare steel bars on a bronze yoke, wound with copper at the foot. A spark climbs between them
 * and leaps off the short one; `strike` throws it at someone and lets it crawl over them.
 */

import * as THREE from 'three';
import { glowSprite } from '@/components/drive/vehicles';
import { BRONZE, type Mats, STEEL } from '@/components/mothership/cowboy';
import { cord, Piece, type Point, put } from '@/components/mothership/tailor';
import { jagged } from '@/components/space/feel';
import type { Vec3 } from '@/lib/art/space';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** How far the bars stand from the middle, and how high they reach. */
const APART = 0.062;
export const BARS = { long: 0.56, short: 0.36, foot: 0.09 } as const;
/** The electricity: its hot thread, and the warm orange round it. */
const HOT = new THREE.Color('#ffd08a');
const WARM = new THREE.Color('#ff6410');
/** New shapes a second: fewer looks slow, more is only noise. */
const FLICKER = 16;
/** Segments drawn at once, at most. */
const MOST = 150;
/** Each segment is four ribbons (two crossed, wide and thin) of two strips, six corners each. */
const CORNERS = 24;

/** Crackling lines, drawn as crossed ribbons that fade to nothing at their edges. */
class Arcs {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private at = new Float32Array(MOST * CORNERS * 3);
  private count = 0;
  private readonly corner = new THREE.Vector3();

  constructor() {
    const colour = new Float32Array(MOST * CORNERS * 4);
    const index: number[] = [];
    for (let i = 0; i < MOST * 4; i++) {
      const tint = i % 2 ? HOT : WARM;
      const c = i * 6;
      // Only the middle of a ribbon is lit. Painted over what is behind it, not added to it: against
      // a bright sky, light that is added turns yellow and then white, and his is orange.
      for (let n = 0; n < 6; n++) {
        tint.toArray(colour, (c + n) * 4);
        colour[(c + n) * 4 + 3] = n % 3 === 1 ? (i % 2 ? 1 : 0.6) : 0;
      }
      for (const k of [0, 1])
        index.push(c + k, c + k + 1, c + k + 3, c + k + 1, c + k + 4, c + k + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.at, 3));
    g.setAttribute('color', new THREE.BufferAttribute(colour, 4));
    g.setIndex(index);
    this.mesh = new THREE.Mesh(
      g,
      new THREE.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
        fog: false,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.userData.arcs = true;
  }

  clear() {
    this.count = 0;
  }

  /** Adds a line given as pairs of points; `wide` is how far its glow reaches. */
  add(pairs: number[], wide: number) {
    const [a, b, way, one, two] = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)];
    for (let i = 0; i + 5 < pairs.length && this.count < MOST; i += 6, this.count++) {
      a.fromArray(pairs, i);
      b.fromArray(pairs, i + 3);
      way.subVectors(b, a).normalize();
      one.set(way.z, 0, -way.x);
      if (one.lengthSq() < 0.01) one.set(1, 0, 0);
      one.normalize();
      two.crossVectors(way, one);
      let k = this.count * CORNERS * 3;
      for (const side of [one, two])
        for (const w of [wide, wide * 0.24])
          for (const end of [a, b])
            for (const s of [-w, 0, w]) {
              this.corner.copy(end).addScaledVector(side, s).toArray(this.at, k);
              k += 3;
            }
    }
  }

  done() {
    this.mesh.geometry.setDrawRange(0, this.count * 48);
    this.mesh.geometry.attributes.position.needsUpdate = true;
  }
}

/** The same numbers for the same moment, so a still picture can be taken twice. */
function dice(seed: number) {
  let s = (seed * 7919 + 17) % 2147483647;
  return () => {
    s = (s * 48271) % 2147483647;
    return s / 2147483647;
  };
}

export interface ShockFork {
  group: THREE.Group;
  /** Call every frame. `strike` is where the shock lands, in the fork's own space, or null. */
  update(t: number, strike: THREE.Vector3 | null): void;
}

/** The fork, standing up from its own origin. */
export function shockFork(mats: Mats): ShockFork {
  const group = new THREE.Group();
  group.userData.fork = true;
  const turned = (line: Point[]) =>
    new THREE.LatheGeometry(
      line.map(([r, y]) => new THREE.Vector2(r, y)),
      14,
    );
  const yoke = new Piece();
  yoke.add(
    'metal',
    cord(
      [
        V(-APART, BARS.foot, 0),
        V(-APART, 0.055, 0),
        V(-APART * 0.7, 0.022, 0),
        V(0, 0.008, 0),
        V(APART * 0.7, 0.022, 0),
        V(APART, 0.055, 0),
        V(APART, BARS.foot, 0),
      ],
      0.0145,
      false,
      10,
      4,
    ),
    BRONZE,
  );
  yoke.into(group, mats, 'yoke');
  (
    [
      ['long', -APART],
      ['short', APART],
    ] as const
  ).forEach(([name, x]) => {
    const p = new Piece();
    p.add(
      'metal',
      put(
        turned([
          [0.0135, BARS.foot - 0.01],
          [0.0135, BARS[name] - 0.05],
          [0.012, BARS[name] - 0.02],
          [0.007, BARS[name] - 0.004],
          [0.0005, BARS[name]],
        ]),
        [x, 0, 0],
      ),
      STEEL,
    );
    // Copper wound round the foot.
    const coil: Point[] = [];
    for (let i = 0; i <= 14; i++)
      coil.push([i % 2 ? 0.0235 : 0.0165, BARS.foot - 0.012 + i * 0.0062]);
    p.add('metal', put(turned(coil), [x, 0, 0]), '#b5622e');
    p.into(group, mats, `bar ${name}`);
  });

  const arcs = new Arcs();
  const spark = glowSprite('#ff7a1c', 0.6, 0.6);
  spark.position.y = BARS.short;
  spark.userData.spark = true;
  const burn = glowSprite('#ff7a1c', 1.1, 0.6);
  burn.visible = false;
  burn.userData.burn = true;
  group.add(arcs.mesh, spark, burn);

  const tips: [Vec3, Vec3] = [
    [-APART, BARS.long, 0],
    [APART, BARS.short, 0],
  ];
  return {
    group,
    update(t, strike) {
      const r = dice(Math.floor(t * FLICKER) + 1);
      const k = 0.8 + 0.2 * Math.sin(t * 31) * Math.sin(t * 17);
      arcs.clear();
      // One spark climbs the gap, over and over; one stands on the short bar's tip.
      const climb = BARS.foot + 0.08 + ((t * 0.8) % 1) * (BARS.short - BARS.foot - 0.1);
      arcs.add(jagged([-APART, climb + 0.02, 0], [APART, climb, 0], 6, 0.035, r), 0.02);
      arcs.add(jagged(tips[1], [-APART, BARS.long - 0.04 - r() * 0.1, 0], 8, 0.05, r), 0.024);
      if (r() > 0.45) {
        const off: Vec3 = [
          -APART + (r() - 0.5) * 0.14,
          BARS.long + 0.05 + r() * 0.05,
          (r() - 0.5) * 0.14,
        ];
        arcs.add(jagged(tips[0], off, 4, 0.03, r), 0.014);
      }
      if (strike) {
        const far = strike.length();
        const land = (): Vec3 => [
          strike.x + (r() - 0.5) * 0.4,
          strike.y + (r() - 0.5) * 0.4,
          strike.z + (r() - 0.5) * 0.4,
        ];
        for (const from of [tips[0], tips[0], tips[1]])
          arcs.add(jagged(from, land(), 12, 0.05 + far * 0.07, r), 0.042);
        // Thin branches that find nobody.
        for (let i = 0; i < 4; i++) {
          const q = 0.25 + r() * 0.5;
          const from: Vec3 = [strike.x * q, BARS.short + (strike.y - BARS.short) * q, strike.z * q];
          const [x, y, z] = [r() - 0.5, r() - 0.3, r() - 0.5];
          const to: Vec3 = [from[0] + x * 0.9, from[1] + y * 0.5, from[2] + z * 0.9];
          arcs.add(jagged(from, to, 5, 0.1, r), 0.014);
        }
        // It crawls over whoever it hit.
        const on = (a: number, b: number): Vec3 => [
          strike.x + Math.cos(a) * Math.cos(b) * 0.42,
          strike.y + Math.sin(b) * 0.42,
          strike.z + Math.sin(a) * Math.cos(b) * 0.42,
        ];
        for (let i = 0; i < 7; i++) {
          const [a, b] = [r() * Math.PI * 2, (r() - 0.5) * 2.6];
          arcs.add(jagged(on(a, b), on(a + 0.9, b + (r() - 0.5) * 1.6), 6, 0.1, r), 0.02);
        }
        burn.position.copy(strike);
        burn.scale.setScalar(1.3 * k);
      }
      burn.visible = strike !== null;
      arcs.done();
      const size = (strike ? 0.95 : 0.6) * k;
      spark.scale.set(size, size, 1);
    },
  };
}
