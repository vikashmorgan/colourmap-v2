/**
 * A Roman crest for a robot's head (docs/specs/drive-mothership.md, "The bare robots"). Asked
 * 2026-12-26: "should be much more like a Roman helmet with the red brosse on top", then "has to be
 * higher on the front part", then "a bit more forehead … the top part stays up as it is" and "brown
 * crests that fit with the fur jacket". Stiff bristles, set close in a bronze holder along the crown.
 */

import * as THREE from 'three';
import { furMaterial } from '@/components/dali/fur';
import { BRONZE, DARK, type Mats } from '@/components/mothership/metals';
import { clamp, cord, ease, mix, Piece, sheet } from '@/components/mothership/tailor';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** The brush runs from over the forehead to the nape, this tall over the top of the helmet (m). */
const BRUSH = { from: 0.27, to: 1.04, foot: 0.028, high: 0.15, wide: 0.021 };
export type BrushDye = 'sand' | 'brown' | 'fur' | 'red';
const dye = (roots: string, tips: string[]) => ({
  roots: new THREE.Color(roots),
  tips: tips.map((c) => new THREE.Color(c)),
});
/**
 * Sand is what most wear; red is for a leader ("we don't need as many ones with the red one"). The brown is the leather of the pilot's jacket; the fur is Captain Hask's darker, greyer coat.
 */
const DYES: Record<BrushDye, ReturnType<typeof dye>> = {
  sand: dye('#3a2614', ['#a88254', '#b8935f', '#9a7347', '#c4a26e', '#8c683f']),
  red: dye('#330a08', ['#6d1512', '#7d1c16', '#8f2a1e']),
  brown: dye('#24130a', ['#492915', '#59341b', '#653f20', '#52301a', '#75502f']),
  fur: dye('#0d0907', ['#3a281d', '#45311f', '#4d3a2b', '#33231a', '#6f5a47']),
};

/**
 * `crown` is the helmet's own line over the middle: 0 at the brow, 0.5 on top, 1 at the nape. So it
 * sits on any head; it has the head's own space and size.
 */
export function romanBrush(
  mats: Mats,
  crown: (t: number) => THREE.Vector3,
  fine = true,
  colour: BrushDye = 'sand',
) {
  const { roots, tips } = DYES[colour];
  const g = new THREE.Group();
  const p = new Piece();
  const { from, to, foot, high, wide } = BRUSH;
  /** How far the helmet there leans from straight up: under 0 at the brow, over 0 behind. */
  const slope = (t: number) => {
    const d = crown(t + 0.01).sub(crown(t - 0.01));
    return Math.atan2(-d.y, -d.z);
  };
  const over = (t: number, off: number) => {
    const a = slope(t);
    return crown(t).add(V(0, Math.cos(a) * off, -Math.sin(a) * off));
  };
  // The holder, on short posts over the helmet, open at the top.
  p.add(
    'metal',
    sheet(
      (u, v) => {
        const a = u * Math.PI * 2;
        const end = Math.sin(clamp(Math.min(v, 1 - v) * 22) * Math.PI * 0.5);
        const k = 1 / (Math.abs(Math.sin(a)) ** 4 + Math.abs(Math.cos(a)) ** 4) ** 0.25;
        const c = over(mix(from, to, v), foot - 0.004 + 0.013 * Math.cos(a) * k * end);
        c.x = (wide + 0.003) * Math.sin(a) * k * mix(0.6, 1, end);
        return c;
      },
      [24, 60],
      { base: BRONZE, worn: '#d09a62', deep: '#3a2415', edges: [0, 0.02, 0.02] },
      true,
    ),
  );
  for (const t of [0.34, 0.58, 0.84]) {
    const [a, b] = [over(t, -0.002), over(t, foot)];
    p.add('metal', cord([a, a.clone().lerp(b, 0.5), b], 0.009, false, 10, 1), DARK);
  }

  let s = 77;
  const some = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  const top = over(0.5, foot).y;
  /** In front the bristles reach forward over the bare forehead; behind, they fan out. */
  const stand = (t: number) => {
    const a = slope(t);
    return a < 0 ? a * 0.72 : a * 0.94;
  };
  const length = (t: number, v: number) => {
    const a = stand(t);
    if (slope(t) > 0) return high * (1 - 0.3 * ease(v, 0.45, 1));
    // As high over the brow as on top, and a touch more.
    const tip = top + high * (1 + 0.04 * ease(v, 0.35, 0.1) - 0.12 * ease(v, 0.12, 0) ** 1.6);
    return (tip - over(t, foot).y) / Math.cos(a);
  };
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  const index: number[] = [];
  const [long, across, bends] = fine ? [150, 13, 3] : [75, 7, 1];
  const half = fine ? 0.0017 : 0.0036;
  for (let i = 0; i < long; i++)
    for (let j = 0; j < across; j++) {
      const v = (i + 0.2 + 0.6 * some()) / long;
      const w = ((j + 0.2 + 0.6 * some()) / across) * 2 - 1;
      const t = mix(from + 0.008, to - 0.008, v);
      const lean = (some() - 0.5) * 0.05;
      const l = length(t, v) * (0.95 + 0.07 * some()) * (1 - 0.07 * w * w);
      // It opens a little toward the tips.
      const at = (q: number) => {
        const c = over(t, foot);
        const a = stand(t) + lean * q;
        c.y += Math.cos(a) * l * q;
        c.z -= Math.sin(a) * l * q;
        c.x = w * wide * (0.82 + 0.42 * q) + (some() - 0.5) * 0.0025 * q;
        return c;
      };
      const tip = tips[Math.floor(some() * tips.length)];
      const dim = 0.78 + 0.3 * some();
      // Two blades crossed, so each has a width from every side.
      const mid = Array.from({ length: bends + 1 }, (_, q) => at(q / bends));
      const up = mid[bends].clone().sub(mid[0]).normalize();
      const turn = some() * Math.PI;
      const wayA = V(Math.cos(turn), 0, Math.sin(turn)).cross(up).normalize();
      for (const way of fine ? [wayA] : [V(0, 0, 1).cross(up).normalize(), V(0, -up.z, up.y)]) {
        const first = pos.length / 3;
        mid.forEach((c, q) => {
          const f = q / bends;
          const tone = roots
            .clone()
            .lerp(tip, ease(f, 0, 0.75))
            .multiplyScalar(dim);
          for (const e of [-1, 1]) {
            pos.push(c.x + way.x * half * e, c.y + way.y * half * e, c.z + way.z * half * e);
            // Lit as one thick brush: its sides face out, its top faces up.
            const n = V(w * 1.1 + way.x * e * 0.35, 0, way.z * e * 0.35)
              .addScaledVector(up, 0.15 + 0.85 * ease(f, 0.75, 1))
              .normalize();
            nor.push(n.x, n.y, n.z);
            col.push(tone.r, tone.g, tone.b);
          }
        });
        for (let q = 0; q < bends; q++) {
          const z = first + q * 2;
          index.push(z, z + 1, z + 2, z + 1, z + 3, z + 2);
        }
      }
    }
  const hair = new THREE.BufferGeometry();
  hair.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  hair.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  hair.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  hair.setIndex(index);
  const mesh = new THREE.Mesh(hair, furMaterial((mats.metal as THREE.MeshStandardMaterial).envMap));
  mesh.userData.part = 'bristles';
  mesh.castShadow = true;
  g.add(mesh);
  p.into(g, mats, 'brush');
  return g;
}
