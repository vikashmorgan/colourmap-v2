/**
 * What grows and lies in the deep dive's shaft (deep-dive.ts): ferns, broad leaves, grass, rocks,
 * crystals, glowing caps, hanging roots and the trunks across. Each is one small shape, its foot at 0
 * and its head up +y (toward you, as you fall), with its own colours and glow baked in.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2;

/** The same numbers on every device. */
export function dice(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

/** Bakes a shape's colour, how much of it is its own light, how it sways, and its leaf cut. */
function bake(
  g: THREE.BufferGeometry,
  paint: (p: THREE.Vector3, i: number) => { c: THREE.Color; glow?: number; sway?: number },
  cut = 0,
): THREE.BufferGeometry {
  const flat = g.index ? g.toNonIndexed() : g;
  const pos = flat.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const life = new Float32Array(pos.count * 3);
  const p = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const { c, glow = 0, sway = 0 } = paint(p.fromBufferAttribute(pos, i), i);
    col.set([c.r, c.g, c.b], i * 3);
    life.set([glow, sway, cut], i * 3);
  }
  flat.setAttribute('aTint', new THREE.BufferAttribute(col, 3));
  flat.setAttribute('aLife', new THREE.BufferAttribute(life, 3));
  return flat;
}

/** Colours as they are written on screen: the shaft's shaders work in screen colours. */
export const ink = (hex: string) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace);

const join = (parts: THREE.BufferGeometry[]) => {
  const g = mergeGeometries(parts);
  if (!g) throw new Error('deep dive: shapes with different attributes');
  return g;
};

interface Blade {
  long: number;
  wide: number;
  /** How steeply it starts (0 flat, 1 straight up) and how far it falls over. */
  rise: number;
  droop: number;
  steps: number;
  fold: number;
}

/** A leaf: a folded strip that rises from the foot and arches over. uv.x across, uv.y along. */
function blade(b: Blade, turn: number): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const at = (k: number, side: number) => {
    const up = b.long * (b.rise * k - b.droop * k * k);
    const out = b.long * k * Math.sqrt(Math.max(0.1, 1 - (b.rise - b.droop * k) ** 2 * 0.6));
    const w = b.wide * Math.sin(Math.PI * Math.min(1, 0.12 + 0.88 * k)) ** 0.7;
    return [out, up + Math.abs(side) * w * b.fold, side * w];
  };
  for (let i = 0; i < b.steps; i++) {
    const [k0, k1] = [i / b.steps, (i + 1) / b.steps];
    for (const s of [-1, 1]) {
      const quad: [number, number][] = [
        [k0, 0],
        [k0, s],
        [k1, s],
        [k0, 0],
        [k1, s],
        [k1, 0],
      ];
      for (const [k, side] of quad) {
        pos.push(...at(k, side));
        uv.push(side, k);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.rotateY(turn);
  g.computeVertexNormals();
  return g;
}

/** A round thing without the parts of its shape we do not use, so all shapes can be joined. */
function plain(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const flat = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(flat.attributes))
    if (!['position', 'normal', 'uv'].includes(k)) flat.deleteAttribute(k);
  return flat;
}

export function fern(): THREE.BufferGeometry {
  const r = dice(11);
  const [dark, light] = [ink('#2f4a1c'), ink('#9aa04c')];
  return join(
    Array.from({ length: 9 }, (_, i) => {
      const long = 5 + r() * 2.6;
      const shape = { long, wide: 1.05, rise: 0.8 + r() * 0.3, droop: 0.75, steps: 6, fold: 0.25 };
      return bake(
        blade(shape, (i / 9) * TAU + r() * 0.4),
        (p) => {
          const k = Math.min(1, Math.hypot(p.x, p.z) / long);
          return { c: dark.clone().lerp(light, k), sway: k };
        },
        1,
      );
    }),
  );
}

export function broadLeaf(): THREE.BufferGeometry {
  const r = dice(23);
  const [dark, light] = [ink('#23401f'), ink('#7c8c42')];
  return join(
    Array.from({ length: 7 }, (_, i) => {
      const long = 6 + r() * 4;
      const shape = { long, wide: 1.7, rise: 1.05, droop: 0.95 + r() * 0.3, steps: 6, fold: 0.3 };
      return bake(
        blade(shape, (i / 7) * TAU + r() * 0.5),
        (p) => {
          const k = Math.min(1, Math.hypot(p.x, p.z) / long);
          return { c: dark.clone().lerp(light, k * 0.8 + r() * 0.05), sway: k * 0.7 };
        },
        2,
      );
    }),
  );
}

export function grass(): THREE.BufferGeometry {
  const r = dice(37);
  const [dark, light] = [ink('#3b4a1a'), ink('#c6bd5c')];
  return join(
    Array.from({ length: 14 }, (_, i) => {
      const long = 2 + r() * 2.4;
      const shape = { long, wide: 0.13, rise: 1.25, droop: 0.5 + r() * 0.3, steps: 3, fold: 0 };
      const g = blade(shape, (i / 14) * TAU + r());
      g.translate((r() - 0.5) * 1.6, 0, (r() - 0.5) * 1.6);
      return bake(g, (p) => {
        const k = Math.min(1, Math.max(0, p.y) / 2.4);
        return { c: dark.clone().lerp(light, k), sway: k };
      });
    }),
  );
}

export function rock(): THREE.BufferGeometry {
  const g = plain(new THREE.IcosahedronGeometry(1, 1));
  const p = new THREE.Vector3();
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    const k = 1 + 0.22 * Math.sin(p.x * 5 + 1) * Math.sin(p.y * 4 + 2) + 0.16 * Math.sin(p.z * 7);
    pos.setXYZ(i, p.x * k * 1.2, p.y * k * 0.75, p.z * k);
  }
  g.computeVertexNormals();
  const [low, top] = [ink('#4a2c1c'), ink('#a8744a')];
  return bake(g, (q) => ({ c: low.clone().lerp(top, Math.max(0, Math.min(1, q.y * 0.6 + 0.5))) }));
}

/** A cluster of six-sided crystals, lit from inside. */
export function crystal(): THREE.BufferGeometry {
  const r = dice(53);
  const [foot, tip] = [ink('#7a2410'), ink('#ff9a3c')];
  return join(
    Array.from({ length: 6 }, (_, i) => {
      const high = i === 0 ? 7 : 2.4 + r() * 3.2;
      const wide = i === 0 ? 0.95 : 0.4 + r() * 0.4;
      const body = new THREE.CylinderGeometry(wide * 0.8, wide, high * 0.78, 6, 1, true);
      body.translate(0, high * 0.39, 0);
      const point = new THREE.ConeGeometry(wide * 0.8, high * 0.22, 6, 1, true);
      point.translate(0, high * 0.89, 0);
      const g = join([plain(body), plain(point)]);
      g.computeVertexNormals();
      if (i > 0) g.rotateZ(0.35 + r() * 0.5).rotateY((i / 5) * TAU + r());
      return bake(g, (p) => {
        const k = Math.min(1, Math.max(0, p.y / 7));
        return { c: foot.clone().lerp(tip, k), glow: 0.25 + 0.55 * k };
      });
    }),
  );
}

/** Three caps on bent stems, gold light under them. */
export function cap(): THREE.BufferGeometry {
  const r = dice(71);
  const [stem, rim, crown] = [ink('#6d6a3c'), ink('#ffd98a'), ink('#d98a3c')];
  return join(
    Array.from({ length: 3 }, (_, i) => {
      const high = 2 + r() * 2.6;
      const wide = 0.9 + r() * 0.7;
      const [x, z] = [Math.cos(i * 2.1) * 1.1, Math.sin(i * 2.1) * 1.1];
      const s = plain(new THREE.CylinderGeometry(0.12, 0.2, high, 6, 1, true));
      s.translate(x, high / 2, z);
      const c = plain(new THREE.SphereGeometry(wide, 14, 5, 0, TAU, 0, Math.PI * 0.5));
      c.scale(1, 0.55, 1);
      c.translate(x, high, z);
      return join([
        bake(s, () => ({ c: stem, glow: 0.1, sway: 0.1 })),
        bake(c, (p) => {
          const k = Math.min(1, Math.hypot(p.x - x, p.z - z) / wide);
          return { c: crown.clone().lerp(rim, k * k), glow: 0.25 + 0.55 * k * k, sway: 0.1 };
        }),
      ]);
    }),
  );
}

/** A tube along a line of points, thick at its start and thin at its end, both ends closed to a point. */
function limb(points: THREE.Vector3[], r0: number, r1: number, steps: number, sides: number) {
  const curve = new THREE.CatmullRomCurve3(points);
  const g = new THREE.TubeGeometry(curve, steps, 1, sides);
  const pos = g.attributes.position;
  const mid = new THREE.Vector3();
  const p = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const k = Math.floor(i / (sides + 1)) / steps;
    curve.getPointAt(Math.min(1, k), mid);
    p.fromBufferAttribute(pos, i)
      .sub(mid)
      .multiplyScalar((r0 + (r1 - r0) * k) * Math.min(1, 0.04 + 12 * k, 0.04 + 12 * (1 - k)))
      .add(mid);
    pos.setXYZ(i, p.x, p.y, p.z);
  }
  return plain(g);
}

const BARK = [ink('#3a2415'), ink('#9a6a3c')];
const bark = (seed: number) => {
  const r = dice(seed);
  return () => ({ c: BARK[0].clone().lerp(BARK[1], r() * 0.55 + 0.1) });
};

/** Roots hanging down the wall: from the ledge's lip (0) to 34 m under it, small leaves along them. */
export function hanging(): THREE.BufferGeometry {
  const r = dice(97);
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 4; i++) {
    const long = 15 + r() * 19;
    const x = (i - 1.5) * 1.5;
    const line = Array.from(
      { length: 6 },
      (_, k) =>
        new THREE.Vector3(x + (r() - 0.5) * 1.6, 0.6 - (long * k) / 5, (k === 0 ? 2 : 0) + r()),
    );
    parts.push(bake(limb(line, 0.34, 0.05, 12, 5), bark(i + 5)));
    for (let k = 0; k < 7; k++) {
      const g = blade(
        { long: 1.5, wide: 0.42, rise: 0.2, droop: 0.7, steps: 2, fold: 0.2 },
        r() * TAU,
      );
      const at = line[1 + (k % 5)];
      g.translate(at.x, at.y + r() * 2, at.z);
      parts.push(bake(g, () => ({ c: ink('#6f7c3c'), sway: 0.2 })));
    }
  }
  return join(parts);
}

/** A great root across the shaft, 116 m, so its ends are always inside the walls, along x, smaller ones wound round it. */
export function across(): THREE.BufferGeometry {
  const r = dice(131);
  const parts: THREE.BufferGeometry[] = [];
  const spine = Array.from(
    { length: 8 },
    (_, k) => new THREE.Vector3(-58 + (116 * k) / 7, (r() - 0.5) * 7, (r() - 0.5) * 4),
  );
  parts.push(bake(limb(spine, 2.1, 1.1, 30, 9), bark(3)));
  const main = new THREE.CatmullRomCurve3(spine);
  for (let i = 0; i < 2; i++) {
    const wound = Array.from({ length: 16 }, (_, k) => {
      const at = main.getPointAt(k / 15);
      const w = k * 1.1 + i * Math.PI;
      return at.add(new THREE.Vector3(0, Math.cos(w) * 1.9, Math.sin(w) * 1.9));
    });
    parts.push(bake(limb(wound, 0.5, 0.3, 40, 5), bark(7 + i)));
  }
  for (let i = 0; i < 16; i++) {
    const at = main.getPointAt(0.05 + 0.9 * r());
    const g = blade(
      { long: 3 + r() * 2, wide: 0.6, rise: 0.9, droop: 0.9, steps: 3, fold: 0.2 },
      r() * TAU,
    );
    g.translate(at.x, at.y + 1.4, at.z);
    parts.push(bake(g, () => ({ c: ink('#7c8844'), sway: 0.25 })));
  }
  return join(parts);
}
