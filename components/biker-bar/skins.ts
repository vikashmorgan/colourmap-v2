/** What the Dust Riders' bar is made of beyond the shared skins (docs/specs/drive-biker-bar.md): the
 * hull seen from inside, its deck with the sand blown in, and the evening outside the hole. */

import * as THREE from 'three';
import { worked } from '@/components/jazz/skins';
import { NOISE } from '@/components/space/hull-skin';

/** Old ship's plates from inside: smoked brown, what is left of cream paint and one red band.
 * `p.x` runs round the hull, `p.y` along it (m). */
export const plates = () =>
  worked(
    'wreck-plates',
    `vec2 b = p / vec2(1.25, 1.1); vec2 id = floor(b); vec2 f = fract(b); vec2 q = min(f, 1.0 - f) * vec2(1.25, 1.1); float edge = min(q.x, q.y);
     float broad = cFbm(w * 0.7 + 2.0); float worn = cFbm(w * 2.6); float fine = cFbm(w * 15.0); float tone = cHash(vec3(id, 5.0));
     vec2 rv = vec2(q.x < q.y ? p.y : p.x, edge); float riv = smoothstep(0.013, 0.007, length(vec2(fract(rv.x / 0.11) * 0.11 - 0.055, rv.y - 0.04)));
     float seam = smoothstep(0.007, 0.0, edge);
     vec3 iron = mix(vec3(0.12, 0.07, 0.048), vec3(0.28, 0.15, 0.09), worn) * (0.7 + 0.6 * tone);
     vec3 paint = mix(vec3(0.4, 0.3, 0.2), vec3(0.27, 0.19, 0.125), broad);
     float band = step(abs(p.x - 4.55), 0.42); paint = mix(paint, vec3(0.27, 0.035, 0.022), band);
     float chip = smoothstep(0.55, 0.66, worn * 0.45 + fine * 0.35 + smoothstep(0.1, 0.0, edge) * 0.13 + tone * 0.1); float on = (1.0 - chip) * mix(0.55, 0.95, smoothstep(0.25, 0.6, broad));
     c = mix(iron, paint, on); float run = smoothstep(0.55, 0.75, cFbm(vec3(w.x * 3.0, w.y * 0.4, w.z * 3.0))); c = mix(c, vec3(0.19, 0.07, 0.03), run * 0.55);
     c *= mix(0.65, 1.1, smoothstep(0.2, 0.7, broad)); c *= 1.0 - 0.75 * seam; c = mix(c, iron * 1.8, riv * 0.6);
     m = mix(0.75, 0.1, on); r = mix(0.42, 0.6, on) + 0.25 * (fine - 0.4) + 0.12 * run; h = on * 0.002 + riv * 0.007 - seam * 0.008 + worn * 0.008;`,
  );

/** The deck: tread plate gone smooth where they walk, oil, and red sand blown in through the hole. */
export const deck = () =>
  worked(
    'wreck-deck',
    `float broad = cFbm(vec3(w.xz * 0.5, 1.0)); float mid = cFbm(vec3(w.xz * 2.4, 4.0)); float fine = cFbm(vec3(w.xz * 22.0, 2.0));
     vec2 b = w.xz / vec2(1.8, 1.4); vec2 id = floor(b); vec2 f = fract(b); vec2 q = min(f, 1.0 - f) * vec2(1.8, 1.4); float seam = smoothstep(0.009, 0.0, min(q.x, q.y)); float tone = cHash(vec3(id, 8.0));
     // Raised bars, crosswise in turn.
     vec2 g = w.xz / 0.055; vec2 gi = floor(g); vec2 gf = fract(g) - 0.5; float turn = mod(gi.x + gi.y, 2.0) * 2.0 - 1.0; vec2 k = vec2(gf.x + gf.y * turn, gf.y - gf.x * turn) * 0.7071;
     float bar = smoothstep(1.0, 0.75, length(k / vec2(0.46, 0.15))); float near = smoothstep(9.0, 3.0, length(vViewPosition)); float smooth1 = smoothstep(0.42, 0.62, broad); bar *= mix(1.0, 0.3, smooth1);
     vec3 iron = mix(vec3(0.1, 0.062, 0.044), vec3(0.23, 0.14, 0.09), mid) * (0.7 + 0.6 * tone); c = iron * (1.0 + bar * 0.55); c *= 1.0 - 0.8 * seam;
     float oil = smoothstep(0.57, 0.63, cFbm(vec3(w.xz * 0.85 + 11.0, 7.0))); c = mix(c, vec3(0.018, 0.012, 0.01), oil * 0.85);
     m = mix(0.75, 0.2, oil); r = mix(mix(0.62, 0.34, smooth1) + 0.18 * (fine - 0.4), 0.09, oil); h = bar * 0.0022 * near * (1.0 - oil) - seam * 0.006;
     float d = length((w.xz - vec2(-5.2, 3.5)) * vec2(0.8, 1.0)); float sand = smoothstep(0.1, 0.42, (3.3 - d) * 0.32 + (mid - 0.5) * 1.1 + (fine - 0.5) * 0.25);
     sand = max(sand, smoothstep(4.75, 5.1, abs(w.x) + (mid - 0.5) * 0.6)); sand = max(sand, step(5.0, abs(w.x)));
     float rip = sin(w.x * 9.0 + w.z * 3.0 + mid * 7.0) * 0.5 + 0.5; vec3 dune = mix(vec3(0.42, 0.19, 0.085), vec3(0.6, 0.31, 0.15), mid) * (0.85 + 0.25 * fine);
     c = mix(c, dune, sand); m *= 1.0 - sand; r = mix(r, 0.95, sand); h = mix(h, rip * 0.008 + fine * 0.004 + 0.01, sand);`,
  );

/** Deep red leather, buttoned long ago and cracked since. */
export const leather = () =>
  worked(
    'cracked-leather',
    `float worn = cFbm(w * 3.1); float fine = cFbm(w * 40.0); float a = abs(cFbm(w * 11.0) - 0.48); float b = abs(cFbm(w * 19.0 + 5.0) - 0.48);
     float crack = smoothstep(0.012, 0.0, min(a, b)) * smoothstep(0.42, 0.62, worn);
     c = mix(vec3(0.2, 0.014, 0.012), vec3(0.34, 0.035, 0.022), worn) * (0.8 + 0.4 * fine); c = mix(c, vec3(0.42, 0.24, 0.13), crack * 0.75);
     r = 0.3 + 0.28 * worn + crack * 0.4; h = -crack * 0.003 + fine * 0.0008;`,
  );

/** The end of a Mars day: the low sun, the haze, and two table mountains far off. */
export function evening(): THREE.Mesh {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader:
      'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vP; ${NOISE}
      void main(){ vec3 d = normalize(vP); float e = d.y; float a = atan(d.z, d.x);
        vec3 c = mix(vec3(1.5, 0.56, 0.16), vec3(0.5, 0.13, 0.05), smoothstep(0.0, 0.22, e)); c = mix(c, vec3(0.12, 0.035, 0.03), smoothstep(0.18, 0.7, e));
        float cl = cFbm(vec3(d.x * 3.0, e * 22.0, d.z * 3.0)); c *= 0.8 + 0.5 * smoothstep(0.4, 0.7, cl);
        vec3 s = normalize(vec3(-1.0, 0.16, 0.42)); float k = max(dot(d, s), 0.0); c += vec3(1.6, 0.7, 0.25) * pow(k, 40.0) + vec3(9.0, 5.0, 2.2) * smoothstep(0.9988, 0.9992, k);
        float n = cFbm(vec3(a * 6.0, 1.0, 0.0)); float table = 0.012 + 0.01 * n; table = max(table, 0.13 * smoothstep(0.17, 0.12, abs(a - 2.95 + 0.02 * n)) ); table = max(table, 0.085 * smoothstep(0.13, 0.1, abs(a - 2.45)));
        c = mix(c, mix(vec3(0.62, 0.2, 0.07), vec3(0.3, 0.085, 0.04), clamp(e / 0.13, 0.0, 1.0)) * (0.85 + 0.3 * step(0.5, fract(e * 60.0))), step(e, table));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(180, 64, 32), m);
  s.userData.air = true;
  return s;
}
