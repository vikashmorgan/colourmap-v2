/**
 * What the fortune teller wears, sits on and lives under (docs/specs/drive-towns.md, "The fortune
 * teller"): one cloth with a pattern for each thing, all drawn by the graphics chip from where on the
 * cloth a point is, so nothing has a seam and the stitches stay sharp close by.
 */

import * as THREE from 'three';
import { NOISE } from '@/components/space/hull-skin';
import { inTent } from './light';

export const CLOTH = {
  plain: 0,
  shawl: 1,
  table: 2,
  blouse: 3,
  skirt: 4,
  scarf: 5,
  tent: 6,
} as const;
export type Cloth = keyof typeof CLOTH;

/** Wine, ochre, old cream, umber, and one cool colour: indigo gone dusty. */
export const DYE = {
  wine: '#4d2829',
  dark: '#2a1614',
  ochre: '#b08a4c',
  cream: '#cbb088',
  umber: '#4a2d1c',
  indigo: '#3a4356',
  madder: '#6b3d2e',
} as const;

const glsl = (hex: string) => {
  const c = new THREE.Color(hex);
  return `vec3(${[c.r, c.g, c.b].map((v) => v.toFixed(4)).join(', ')})`;
};

/** Marks a shape as this cloth. `at` says where on the cloth each corner lies (m). */
export function asCloth(
  g: THREE.BufferGeometry,
  kind: Cloth,
  colour: string,
  at?: (p: THREE.Vector3, i: number) => readonly [number, number],
): THREE.BufferGeometry {
  const pos = g.attributes.position;
  const c = new THREE.Color(colour);
  const [col, on, p] = [[] as number[], [] as number[], new THREE.Vector3()];
  const uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    const [u, v] = at ? at(p, i) : uv ? [uv.getX(i), uv.getY(i)] : [p.x, p.y];
    on.push(u, v, CLOTH[kind]);
    col.push(c.r, c.g, c.b);
  }
  for (const k of Object.keys(g.attributes))
    if (!['position', 'normal'].includes(k)) g.deleteAttribute(k);
  if (!g.attributes.normal) g.computeVertexNormals();
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aOn', new THREE.Float32BufferAttribute(on, 3));
  return g;
}

/** The one material of all of it. `neck`: where the shawl hangs from, in its own space. */
export function clothes(neck: THREE.Vector3): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    side: THREE.DoubleSide,
  });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute vec3 aOn; varying vec3 vOn; varying vec3 vOwn;',
      )
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOn = aOn; vOwn = position;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vOn; varying vec3 vOwn; ${NOISE}`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\nnormal = bumped(normal, -vViewPosition, clothHigh);',
      );
  };
  mat.customProgramCacheKey = () => 'teller-cloth';
  return inTent(mat, {
    key: 'cloth',
    soft: 0.25,
    through: 0.3,
    pars: `
      float clothHigh = 0.0;
      const float TURN = 6.28319;
      // How much of a shape with its edge at d = 0 covers this point.
      float ink(float d, float px){ return 1.0 - smoothstep(-px, px, d); }
      float petals(vec2 p, float n, float r, float deep){ return length(p) - r * (1.0 - deep + deep * cos(atan(p.y, p.x) * n)); }
      // A rose as country embroidery has it: leaves, eight petals, an eye. q is in metres.
      vec3 rose(vec3 c, vec2 q, float r, vec3 petal, vec3 eye, float px){
        vec2 a = abs(q);
        float leaf = length(vec2(a.x - r * 1.22, q.y * 2.3)) - r * 0.42;
        c = mix(c, ${glsl('#55613a')}, 0.9 * ink(leaf, px));
        c = mix(c, petal * 0.62, ink(petals(q, 8.0, r, 0.14), px));
        c = mix(c, petal, ink(petals(q, 8.0, r * 0.86, 0.17), px));
        c = mix(c, eye, ink(petals(q, 5.0, r * 0.42, 0.2), px));
        return mix(c, ${glsl(DYE.dark)}, ink(length(q) - r * 0.13, px));
      }
      float star(vec2 q, float r){ return petals(q, 8.0, r, 0.42); }`,
    colour: `
    {
      int kind = int(vOn.z + 0.5); vec3 c = diffuseColor.rgb; vec2 q = vOn.xy;
      vec2 fw = fwidth(q); float px = max(max(fw.x, fw.y), 0.0004);
      float wide = cFbm(vOwn * 3.1 + vOn.z * 7.0); float fine = cFbm(vOwn * 41.0);
      vec3 ochre = ${glsl(DYE.ochre)}; vec3 cream = ${glsl(DYE.cream)}; vec3 dark = ${glsl(DYE.dark)};
      if (kind == 1) {
        // The shawl hangs from her neck, so its flowers go round it in rings.
        vec3 d = vOwn - vec3(${neck.x.toFixed(3)}, ${neck.y.toFixed(3)}, ${neck.z.toFixed(3)});
        float far = length(d); float a = atan(d.x, d.z);
        float w = 0.082; float row = floor(far / w); float n = max(floor(TURN * (row + 0.5) * w / 0.088), 5.0);
        float k = a / TURN * n + 0.5 * mod(row, 2.0);
        vec2 at = vec2((fract(k) - 0.5) * TURN * far / n, (fract(far / w) - 0.5) * w);
        px = max(fwidth(far), 0.0004);
        float odd = mod(floor(k) + row, 3.0);
        c = rose(c, at, 0.026, odd < 0.5 ? ${glsl(DYE.madder)} * 1.5 : odd < 1.5 ? ochre : cream, odd < 0.5 ? ochre : ${glsl(DYE.wine)}, px);
        // A vine between the rings.
        float vine = abs((fract(far / w + 0.5) - 0.5) * w + 0.006 * sin(a * n * 1.0)) - 0.0016;
        c = mix(c, ochre * 0.75, 0.8 * ink(vine, px));
      } else if (kind == 2) {
        // The tablecloth: q.x round it, q.y from its middle over the edge and down.
        float r = q.y;
        px = max(fwidth(r), 0.0005);
        for (int i = 0; i < 4; i++) {
          float at = i == 0 ? 0.195 : i == 1 ? 0.385 : i == 2 ? 0.80 : 0.965;
          c = mix(c, ochre, ink(abs(r - at) - 0.0035, px));
          c = mix(c, ochre * 0.8, ink(abs(r - at - 0.012) - 0.0012, px));
        }
        // Suns on the top, moons and suns by turns along the hem.
        float n = r < 0.42 ? 12.0 : 14.0; float mid = r < 0.42 ? 0.29 : 0.885; float size = r < 0.42 ? 0.034 : 0.046;
        float k = q.x * n; vec2 at = vec2((fract(k) - 0.5) * TURN / n * min(r, 0.46), r - mid);
        if (mod(floor(k), 2.0) < 0.5) {
          c = mix(c, ochre, ink(star(at, size), px));
          c = mix(c, ${glsl(DYE.wine)}, ink(length(at) - size * 0.34, px));
        } else {
          float moon = max(length(at) - size * 0.72, size * 0.62 - length(at - vec2(size * 0.34, 0.0)));
          c = mix(c, cream, ink(moon, px));
        }
        c = mix(c, cream, ink(length(vec2((fract(q.x * n * 4.0) - 0.5) * TURN / n / 4.0 * min(r, 0.46), r - (r < 0.42 ? 0.236 : 0.825))) - 0.0035, px));
      } else if (kind == 3) {
        // The blouse: crinkled cotton, with red stitches by its edge (q.y is how far the edge is).
        c *= 0.86 + 0.2 * sin(q.x * 260.0 + 5.0 * wide) * 0.4 + 0.14 * wide;
        float edge = q.y;
        float zig = abs(edge - 0.016 - 0.006 * abs(fract(q.x * 60.0) * 2.0 - 1.0)) - 0.0014;
        c = mix(c, ${glsl(DYE.madder)}, 0.95 * ink(zig, px));
        c = mix(c, ${glsl(DYE.madder)}, 0.95 * ink(abs(edge - 0.030) - 0.0014, px));
        clothHigh = 0.0012 * sin(q.x * 260.0 + 5.0 * wide);
      } else if (kind == 4) {
        // The skirt: tiers, each with a band at its hem.
        float t = fract(q.y * 3.0);
        c = mix(c, floor(q.y * 3.0) == 1.0 ? ${glsl(DYE.madder)} : c, 0.75);
        c = mix(c, ochre, ink(abs(t - 0.88) - 0.014, 0.01));
        c = mix(c, cream, ink(length(vec2(fract(q.x * 60.0) - 0.5, (t - 0.77) * 6.0)) - 0.22, 0.08));
      } else if (kind == 5) {
        // The scarf: small flowers, and a border on its rolled edge (q.y is how far the edge is).
        float a = q.x; float w = 0.030; float row = floor(q.y / w);
        vec2 at = vec2((fract(a * 9.0 + 0.5 * mod(row, 2.0)) - 0.5) * 0.045, (fract(q.y / w) - 0.5) * w);
        px = max(fwidth(q.y), 0.0004);
        if (q.y > 0.024) {
          c = mix(c, mod(row, 2.0) < 0.5 ? ochre : cream, ink(petals(at, 5.0, 0.0074, 0.24), px));
          c = mix(c, dark, ink(length(at) - 0.0022, px));
        }
        c = mix(c, ochre, ink(abs(q.y - 0.020) - 0.0018, px));
      } else if (kind == 6) {
        // The tent: old sailcloth in gores, with a band of lozenges under the eaves (q.x in gores).
        float g = fract(q.x); float seam = min(g, 1.0 - g);
        c *= 0.70 + 0.55 * wide; c *= 1.0 - 0.45 * smoothstep(0.035, 0.0, seam);
        float v = q.y; px = max(fwidth(v), 0.001);
        c = mix(c, ochre * 0.8, ink(abs(abs(v - 0.42) - 0.42) - 0.030, px));
        float loz = abs(fract(q.x * 4.0) - 0.5) * 0.62 + abs(v - 0.42) - 0.24;
        c = mix(c, ochre * 0.8, ink(abs(loz) - 0.030, px)); c = mix(c, cream * 0.85, ink(loz + 0.14, px));
        // Sand crept up its foot, smoke went up to its top.
        c = mix(c, vec3(0.34, 0.16, 0.085), 0.55 * smoothstep(1.5, 0.0, vOwn.y + 1.2 * (wide - 0.5)));
        c *= 1.0 - 0.45 * smoothstep(5.6, 7.6, vOwn.y);
      }
      // Woven, a little uneven, thinner where it is worn.
      float near = 1.0 - smoothstep(0.0003, 0.0011, length(fwidth(vOwn)));
      c *= 0.80 + 0.30 * wide + 0.16 * (fine - 0.5);
      c *= 1.0 - 0.20 * near * (0.5 + 0.5 * sin(dot(vOwn, vec3(1900.0, 700.0, 1500.0)))) ;
      clothHigh += 0.0006 * fine * near;
      diffuseColor.rgb = c;
    }`,
  });
}
