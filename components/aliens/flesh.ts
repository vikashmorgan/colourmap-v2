/**
 * What the blue aliens are made of (docs/specs/drive-blue-aliens.md): skin with pores and scales, wide
 * open eyes, thin fins the light comes through, lamps and gold rings. Everything on one of them is put
 * together in one shape with one skin, so an alien costs one drawing more than what they wear.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { type P3, type Solid, skinOf, V } from '@/components/dali/solids';
import { NOISE } from '@/components/space/hull-skin';

/** What the skin draws at a point: the first number of its `aLook`. They follow on the Mafia's own
 * (components/mafia/skin.ts), so that an alien in their clothes is still one drawing. */
export const F = {
  /** Living skin; then how much it is spotted, and how much it is scaled. */
  skin: 20,
  /** An eye; then how far from the middle of the iris, 1 at its edge. */
  eye: 21,
  /** A lamp. */
  lamp: 22,
  /** A fin or a leaf: thin, and lit from behind. */
  thin: 23,
  /** Teeth and tongue. */
  wet: 24,
  gold: 25,
} as const;

/** Sets the colour, `mRough`, `mMetal`, `mHigh` (m) and `mLit` for a point of an alien. */
export const FLESH_GLSL = `
  vec3 fCell(vec3 x){ vec3 n = floor(x); vec3 f = x - n; float a = 9.0; float b = 9.0; float id = 0.0;
    for (int k = -1; k <= 1; k++) for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec3 g = vec3(float(i), float(j), float(k)); vec3 h = vec3(cHash(n + g), cHash(n + g + 17.3), cHash(n + g + 41.7));
      float d = length(g + 0.5 + (h - 0.5) * 0.72 - f); if (d < a) { b = a; a = d; id = h.x; } else b = min(b, d); }
    return vec3(b - a, id, a); }
  vec3 fleshAt(vec3 look, vec3 p, vec3 own, out float rough, out float metal, out float high, out float lit){
    float k = floor(look.x + 0.5); float px = 1.0 - smoothstep(0.0012, 0.005, length(fwidth(p)));
    rough = 0.5; metal = 0.0; high = 0.0; lit = 0.05; vec3 c = own;
    if (k < 20.5) {
      float a = cFbm(p * 17.0 + 3.0); float b = cFbm(p * 55.0 + a * 2.0);
      c *= 0.62 + 0.62 * a; c = mix(c, c * vec3(0.72, 0.8, 0.95), smoothstep(0.45, 0.7, b));
      if (look.y > 0.02) { vec3 q = fCell((p + vec3(a, b, a - b) * 0.012) * 34.0); float r = 0.1 + 0.26 * q.y;
        c = mix(c, own * vec3(0.3, 0.34, 0.5), (1.0 - smoothstep(r, r + 0.12, q.z)) * look.y); }
      if (look.z > 0.02 && px > 0.0) { vec3 q = fCell(p * 78.0 + a * 0.8); float plate = smoothstep(0.0, 0.2, q.x);
        c *= mix(1.0, (0.58 + 0.5 * plate) * (0.82 + 0.4 * q.y), look.z * px); high += look.z * px * smoothstep(0.0, 0.4, q.x) * 0.0011; }
      high += (cFbm(p * 120.0) - 0.5) * 0.0009 * px; rough = mix(0.56, 0.42, look.z); lit = 0.08;
    } else if (k < 21.5) {
      // Iris: light at the bottom, darker at the edge, and a wide round pupil.
      float t = look.y; float pupil = smoothstep(look.z, look.z + 0.07, t); float in1 = 1.0 - smoothstep(0.95, 1.04, t);
      vec3 ray = own * (0.72 + 0.4 * cNoise(p * 420.0)) * (1.12 - 0.45 * smoothstep(0.7, 1.0, t));
      c = mix(own * 0.16, mix(vec3(0.006), ray, pupil), in1); rough = 0.07; lit = 0.3 * in1 * pupil;
    } else if (k < 22.5) { rough = 0.4; lit = 1.5;
    } else if (k < 23.5) {
      float a = cFbm(p * 40.0); c *= 0.72 + 0.6 * a; high = a * 0.0012 * px; lit = 0.16;
    } else if (k < 24.5) { rough = 0.28; lit = 0.06;
    } else { rough = 0.2; metal = 1.0; lit = 0.05; }
    return c; }`;

/** The skin of an alien by itself, for those who wear another tailor's clothes. */
export function alienSkin(env: THREE.Texture | null): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    metalness: 1,
    roughness: 1,
    envMap: env,
    side: THREE.DoubleSide,
  });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute vec3 aLook; varying vec3 vFlesh; varying vec3 vRest;',
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvFlesh = aLook; vRest = position;',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vFlesh; varying vec3 vRest; float fRough; float fMetal; float fHigh; float fLit; ${NOISE} ${FLESH_GLSL}`,
      )
      .replace(
        '#include <color_fragment>',
        '#include <color_fragment>\ndiffuseColor.rgb = fleshAt(vFlesh, vRest, diffuseColor.rgb, fRough, fMetal, fHigh, fLit);',
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = fRough;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = fMetal;')
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\nif (fHigh != 0.0) normal = bumped(normal, -vViewPosition, fHigh);',
      )
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * fLit;',
      );
  };
  mat.customProgramCacheKey = () => 'alien-flesh';
  return mat;
}

export const ink = (c: string) => new THREE.Color(c);
type Tint = THREE.Color | ((i: number) => THREE.Color);
/** A soft line through points. */
export const curve = (p: THREE.Vector3[]) => new THREE.CatmullRomCurve3(p, false, 'centripetal');
/** A bent spine of a fin: its root, what pulls it, its tip. */
export type Ray = [P3, P3, P3];
export const mirrored = (l: Ray[]): Ray[] =>
  l.map((r) => r.map(([x, y, z]): P3 => [-x, y, z]) as Ray);

/** Puts an alien together, piece by piece. */
export class Clay {
  private lots: THREE.BufferGeometry[] = [];
  /** `fine`: 1 for a portrait, less for the game. */
  constructor(readonly fine = 1) {}

  n(most: number, least: number) {
    return Math.max(least, Math.round(most * Math.min(1, this.fine)));
  }

  add(geo: THREE.BufferGeometry, paint: number, tint: Tint, spots = 0, scales = 0) {
    const n = geo.attributes.position.count;
    const [col, look] = [new Float32Array(n * 3), new Float32Array(n * 3)];
    for (let i = 0; i < n; i++) {
      const c = typeof tint === 'function' ? tint(i) : tint;
      col.set([c.r, c.g, c.b], i * 3);
      look.set([paint, spots, scales], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aLook', new THREE.BufferAttribute(look, 3));
    geo.deleteAttribute('uv');
    this.lots.push(geo);
    return geo;
  }

  /** The skin of a solid, darker in its folds; `look` is how spotted and how scaled it is at a point. */
  hide(
    f: Solid,
    lo: P3,
    hi: P3,
    h: number,
    tint: (x: number, y: number, z: number) => THREE.Color,
    look: (x: number, y: number, z: number) => [number, number],
    folds = 0.55,
  ) {
    const g = skinOf(f, lo, hi, h);
    const { position: p, normal: n } = g.attributes;
    this.add(g, F.skin, (i) => {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      let shut = 0;
      for (const d of [0.006, 0.018])
        shut += Math.max(0, d - f(x + n.getX(i) * d, y + n.getY(i) * d, z + n.getZ(i) * d)) / d / 2;
      return tint(x, y, z).multiplyScalar(1 - folds * Math.min(1, shut * 1.3));
    });
    const l = g.attributes.aLook;
    for (let i = 0; i < p.count; i++) {
      const [spots, scales] = look(p.getX(i), p.getY(i), p.getZ(i));
      l.setY(i, spots);
      l.setZ(i, scales);
    }
  }

  /** A round limb along a line, thinner toward its end, from one colour to another. */
  limb(
    c: THREE.Curve<THREE.Vector3>,
    [r0, r1]: [number, number],
    [from, to]: [string, string],
    { long = 24, round = 9, ring = 0, paint = F.skin as number } = {},
  ) {
    const [N, M] = [this.n(long, 6), this.n(round, 5)];
    const t = new THREE.TubeGeometry(c, N, 1, M);
    const p = t.attributes.position;
    const k = V(0, 0, 0);
    const [a, b] = [ink(from), ink(to)];
    const tints = Array.from({ length: N + 1 }, (_, i) => a.clone().lerp(b, i / N));
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const mid = c.getPointAt(u);
      const r = (r1 + (r0 - r1) * (1 - u) ** 0.85) * (1 + ring * (i % 2 ? 1 : -1));
      for (let j = 0; j <= M; j++) {
        const id = i * (M + 1) + j;
        k.fromBufferAttribute(p, id).sub(mid).multiplyScalar(r).add(mid);
        p.setXYZ(id, k.x, k.y, k.z);
      }
    }
    t.computeVertexNormals();
    this.add(t, paint, (i) => tints[Math.floor(i / (M + 1))]);
  }

  ball(at: THREE.Vector3, r: number, colour: string, paint: number = F.skin, s = V(1, 1, 1)) {
    const g = new THREE.SphereGeometry(r, this.n(20, 8), this.n(14, 6));
    this.add(g.scale(s.x, s.y, s.z).translate(at.x, at.y, at.z), paint, ink(colour));
  }

  /** A big gold ring hanging at a place, turned about the upright. */
  ring(at: THREE.Vector3, r: number, turn: number, thick = 0.0028) {
    const g = new THREE.TorusGeometry(r, thick, this.n(10, 5), this.n(40, 16));
    g.rotateY(turn).translate(at.x, at.y - r * 0.78, at.z);
    this.add(g, F.gold, ink('#e0a83c'));
  }

  /** A net of points `u` across and `v` along, coloured by how far along it they are. */
  private net(
    [U, W]: [number, number],
    at: (u: number, v: number) => THREE.Vector3,
    colour: (u: number, v: number) => THREE.Color,
  ) {
    const pos: number[] = [];
    const ix: number[] = [];
    const tints: THREE.Color[] = [];
    for (let i = 0; i <= U; i++)
      for (let j = 0; j <= W; j++) {
        const p = at(i / U, j / W);
        pos.push(p.x, p.y, p.z);
        tints.push(colour(i / U, j / W));
        if (i === U || j === W) continue;
        const d = i * (W + 1) + j;
        ix.push(d, d + 1, d + W + 1, d + 1, d + W + 2, d + W + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    this.add(g, F.thin, (i) => tints[i]);
  }

  /** A leaf along a line, `out` the way its upper side looks: dark at its edge, a pale vein in it. */
  leaf(
    c: THREE.Curve<THREE.Vector3>,
    wide: number,
    out: THREE.Vector3,
    [from, to, vein]: [string, string, string],
    stalk = 0.06,
  ) {
    const [a, b, v0] = [ink(from), ink(to), ink(vein)];
    this.net(
      [6, this.n(18, 7)],
      (x, u) => {
        const s = x * 2 - 1;
        const t = c.getTangentAt(u);
        const side = V(0, 0, 0).crossVectors(t, out).normalize();
        const up = V(0, 0, 0).crossVectors(side, t).normalize();
        const k = Math.max(0, (u - stalk) / (1 - stalk));
        const w = wide * Math.sin(Math.PI * k ** 0.72) ** 0.85 + 0.0016 * (1 - u);
        return c
          .getPointAt(u)
          .addScaledVector(side, s * w)
          .addScaledVector(up, Math.abs(s) * w * 0.34);
      },
      (x, u) => {
        const s = Math.abs(x * 2 - 1);
        const q = a.clone().lerp(b, 0.35 * s * s + 0.6 * u);
        return s < 0.1 ? q.lerp(v0, 0.6) : q;
      },
    );
  }

  /** A fin: spines, and thin skin hanging between them. */
  sail(rays: Ray[], cols: [string, string, string], r = 0.006, hang = 0.2) {
    const cs = rays.map(([a, b, c]) => new THREE.QuadraticBezierCurve3(V(...a), V(...b), V(...c)));
    const [c0, c1, c2] = cols.map(ink);
    const at = (u: number) =>
      u < 0.5 ? c0.clone().lerp(c1, u * 2) : c1.clone().lerp(c2, Math.min(1, u * 2 - 1));
    cs.forEach((c, i) => {
      this.limb(c, [r * (i ? 1 : 1.3), r * 0.12], [cols[0], cols[2]], { long: 14, round: 7 });
    });
    for (let i = 0; i < cs.length - 1; i++)
      this.net(
        [this.n(8, 4), this.n(12, 5)],
        (x, v) => {
          const y = v * (1 - hang * Math.sin(Math.PI * x) ** 0.7) * 0.985;
          const p = cs[i].getPoint(y).lerp(cs[i + 1].getPoint(y), x);
          const n = V(0, 0, 0)
            .crossVectors(cs[i].getTangent(0.5), cs[i + 1].getPoint(0.6).sub(cs[i].getPoint(0.6)))
            .normalize();
          return p.addScaledVector(n, 0.008 * Math.sin(Math.PI * x) * y);
        },
        (x, v) => at(v).multiplyScalar(0.8 + 0.35 * Math.abs(x * 2 - 1)),
      );
  }

  /** All of it in one shape. */
  done(): THREE.BufferGeometry {
    const all = this.lots.map((g) => {
      if (g.index) return g;
      const n = g.attributes.position.count;
      return g.setIndex(Array.from({ length: n }, (_, i) => i));
    });
    const whole = mergeGeometries(all) as THREE.BufferGeometry;
    for (const g of all) g.dispose();
    return whole;
  }
}
