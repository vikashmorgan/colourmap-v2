/**
 * The captain's fur (docs/specs/drive-pirates.md), cut again after "the jacket and movement as well. A
 * bit more relaxed": it hangs from his shoulders in one loose fall, open all the way, with a thick
 * collar that rolls down both fronts, sleeves that are too wide for him, and skirts that swing. The
 * hairs lie down in locks instead of standing up.
 *
 * On the Rebels' bones: the waist is at y 0, the shoulders at 0.49, facing +z.
 */

import * as THREE from 'three';
import { type Coat, furMaterial, furOn } from '@/components/dali/fur';
import type { HungLimb } from '@/components/mothership/lantern-suit';
import { crease, ease, mix, noise, sheet, sleeve, through } from '@/components/mothership/tailor';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const C = (c: string) => new THREE.Color(c);

/** Where the skirts begin to swing, and how low they hang (m from the waist). */
const PIVOT = 0.03;
const HEM = -0.66;

const fall = through([
  [0.1, 0.612],
  [0.2, 0.602],
  [0.292, 0.566],
  [0.334, 0.5],
  [0.338, 0.4],
  [0.326, 0.26],
  [0.322, 0.1],
  [0.33, -0.08],
  [0.356, -0.36],
  [0.39, HEM],
]);
/** How far down the fall a height is. */
const down = (y: number) => {
  let [lo, hi] = [0, 1];
  for (let i = 0; i < 16; i++) {
    const m = (lo + hi) / 2;
    if (fall(m).y > y) lo = m;
    else hi = m;
  }
  return lo;
};

/** On the coat's skin: `u` from one front edge round the back to the other, at a height. */
function on(u: number, y: number, off = 0) {
  const r = fall(down(y)).x;
  const low = ease(y, 0.3, -0.5);
  const open = mix(0.6, 0.62, ease(y, 0.35, 0.05)) + 0.14 * ease(y, -0.05, HEM);
  const a = mix(open, Math.PI * 2 - open, u);
  const [s, c] = [Math.sin(a), Math.cos(a)];
  const w =
    r +
    off +
    // Deep folds that start under the shoulder blades and open toward the hem.
    (0.008 + 0.034 * low) * Math.sin(a * 8 + 1.3 * noise(a * 1.3, y * 1.4)) * ease(y, 0.42, 0.1) +
    0.014 * crease(a * 1.4, y * 3.5, 4) * ease(y, 0.56, 0.45);
  return V(s * w, y + 0.02 * low * noise(a * 2.4, 7), c * w * mix(0.78, 0.9, low) - 0.012);
}

const [ROOT, MID, WARM, TIP] = ['#0d0908', '#30231c', '#5d3a22', '#7d5f45'].map(C);
/** Desert dust, and where it lies: none on his chest, all of it at the hem (m from the waist). */
const DUST = C('#80674e');
const DUSTY = { from: 0.05, to: -0.68 };
/**
 * Dark at the root, then brown, the ends only a little lighter; darker down his spine. Asked 2026-12-27
 * of the pale frosted tips it had: "less of those spikes of color above, and maybe just a bit of
 * dégradé so that it looks dustier on the bottom part". `up` is how high the piece hangs over the waist.
 */
function frost(pale: number, spine: boolean, up: number): Coat['tint'] {
  const c = C('#000');
  return (q, u, r) => {
    const patch =
      0.5 + 0.5 * Math.sin(q.x * 13 + Math.sin(q.y * 9) * 2) * Math.sin(q.y * 11 + q.z * 8);
    const dark = spine && q.z < 0 ? ease(Math.abs(q.x), 0.15, 0.03) : 0;
    return c
      .copy(ROOT)
      .lerp(MID.clone().lerp(WARM, 0.55 * patch), ease(u, 0.04, 0.5))
      .lerp(
        TIP,
        ease(u, 0.55, 0.98) *
          (0.35 + 0.3 * r) *
          (1 - 0.8 * dark) *
          mix(0.4 + 0.3 * patch, 0.8, pale),
      )
      .lerp(
        DUST,
        // Whole locks take the dust, from half way out, so it fades instead of making points.
        ease(q.y + up, DUSTY.from, DUSTY.to) ** 1.3 * ease(u, 0.12, 0.7) * (0.62 + 0.16 * patch),
      );
  };
}

export interface CaptainCoat {
  /** His left and his right skirt; they lean from the waist. */
  skirts: [THREE.Group, THREE.Group];
  /** Drawn from the first hair to the last, so fewer can be drawn. */
  hair: THREE.Mesh[];
}

export function captainFur(
  chest: THREE.Group,
  arms: [HungLimb, HungLimb],
  env: THREE.Texture | null,
  fine: boolean,
): CaptainCoat {
  const wool = furMaterial(env);
  const hide = new THREE.MeshStandardMaterial({
    color: fine ? '#1a1210' : '#3a2a20',
    roughness: 1,
    side: THREE.DoubleSide,
  });
  const hair: THREE.Mesh[] = [];
  const grow = (
    to: THREE.Object3D,
    skin: THREE.BufferGeometry,
    count: number,
    seed: number,
    long: Coat['long'],
    pale = 0,
    out = 0.35,
    up = 9,
  ) => {
    const under = new THREE.Mesh(skin, hide);
    under.name = 'hide';
    const m = new THREE.Mesh(
      furOn(
        skin,
        {
          count,
          long,
          tint: frost(pale, to === chest || to.parent === chest, up),
          // Locks: hairs near each other lean the same way.
          lay: (p, n) =>
            V(
              n.x * out + 0.5 * noise(p.x * 16, p.y * 9, p.z * 16),
              -1,
              n.z * out + 0.5 * noise(p.z * 16, p.y * 9 + 5, p.x * 16),
            ),
          wide: 0.0038,
          lift: 0.42,
          seed,
        },
        fine,
      ),
      wool,
    );
    m.name = 'fur';
    m.castShadow = true;
    hair.push(m);
    // The hide lies under the roots, so none come out on the inside.
    const [at, n] = [skin.attributes.position, skin.attributes.normal];
    for (let i = 0; i < at.count; i++)
      at.setXYZ(
        i,
        at.getX(i) - n.getX(i) * 0.012,
        at.getY(i) - n.getY(i) * 0.012,
        at.getZ(i) - n.getZ(i) * 0.012,
      );
    to.add(under, m);
  };
  const plain = { base: '#ffffff' };
  const [NU, NV] = fine ? [84, 30] : [44, 16];
  // The body of it, down to where it swings.
  grow(
    chest,
    sheet((u, v) => on(u, mix(0.604, PIVOT - 0.05, v)), [NU, NV], plain),
    11500,
    5,
    (_, r) => 0.075 * (0.6 + 0.7 * r),
    0,
    0.35,
    0,
  );
  const skirts = ([1, -1] as const).map((side) => {
    const hung = new THREE.Group();
    hung.position.y = PIVOT;
    chest.add(hung);
    const at = (u: number, v: number) => {
      const p = on(side > 0 ? u * 0.502 : 1 - u * 0.502, mix(PIVOT, HEM, v));
      return p.setY(p.y - PIVOT);
    };
    grow(
      hung,
      sheet(at, [NU >> 1, NV], plain),
      10500,
      11 + side,
      (p, r) => (0.08 + 0.04 * ease(p.y, -0.2, -0.65)) * (0.6 + 0.7 * r),
      0.15,
      0.35,
      PIVOT,
    );
    return hung;
  }) as [THREE.Group, THREE.Group];

  // The collar: thick behind his neck, over the shoulders, and down both fronts to the waist.
  const spine = new THREE.CatmullRomCurve3(
    [
      [0.222, 0.05, 0.235],
      [0.218, 0.2, 0.232],
      [0.224, 0.36, 0.212],
      [0.222, 0.5, 0.155],
      [0.205, 0.592, 0.05],
      [0.155, 0.642, -0.06],
      [0, 0.668, -0.135],
    ]
      .flatMap(([x, y, z]) => (x ? [V(x, y, z)] : [V(0, y, z)]))
      .concat(
        [
          [-0.155, 0.642, -0.06],
          [-0.205, 0.592, 0.05],
          [-0.222, 0.5, 0.155],
          [-0.224, 0.36, 0.212],
          [-0.218, 0.2, 0.232],
          [-0.222, 0.05, 0.235],
        ].map(([x, y, z]) => V(x, y, z)),
      ),
  );
  const roll = (u: number, v: number) => {
    const c = spine.getPoint(v);
    const t = spine.getTangent(v);
    const out = V(c.x, 0.12, c.z).normalize();
    out.addScaledVector(t, -out.dot(t)).normalize();
    const across = V(0, 0, 0).crossVectors(t, out);
    const mid = Math.sin(v * Math.PI);
    const r = mix(0.026, 0.068, mid ** 1.2) * (1 + 0.12 * noise(v * 14, 3));
    const a = u * Math.PI * 2;
    return c.addScaledVector(out, Math.cos(a) * r).addScaledVector(across, Math.sin(a) * r * 1.15);
  };
  grow(
    chest,
    sheet(roll, fine ? [18, 72] : [10, 36], plain, true),
    8200,
    3,
    (_, r) => 0.1 * (0.6 + 0.6 * r),
    0.5,
    0.75,
    0,
  );

  // Sleeves, wide at the wrist and pushed into folds.
  arms.forEach((arm, i) => {
    const long: Coat['long'] = (_, r) => 0.068 * (0.6 + 0.7 * r);
    const rolls = (a: number, y: number) =>
      0.014 * crease(Math.sin(a) * 1.2 + i * 5, y * 7, Math.cos(a) * 1.2);
    const cells: [number, number] = fine ? [30, 18] : [18, 10];
    grow(
      arm.group,
      sleeve(
        [
          [0.07, -0.365],
          [0.103, -0.34],
          [0.108, -0.24],
          [0.112, -0.1],
          [0.108, 0.0],
          [0.07, 0.06],
        ],
        cells,
        plain,
        rolls,
      ),
      3600,
      21 + i,
      long,
    );
    grow(
      arm.low,
      sleeve(
        [
          [0.072, -0.262],
          [0.112, -0.272],
          [0.124, -0.248],
          [0.121, -0.16],
          [0.11, -0.04],
          [0.09, 0.045],
        ],
        cells,
        plain,
        rolls,
      ),
      3600,
      31 + i,
      long,
      0.2,
    );
  });
  return { skirts, hair };
}
