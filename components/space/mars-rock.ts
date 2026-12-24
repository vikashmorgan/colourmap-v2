/**
 * The stone of Mars (docs/specs/drive-space.md, "Round 26"): the copper stations' rock, with sand
 * lying on it in the desert's own colour and moss growing over it. Asked 2026-12-24, with photos of
 * orange lichen on a grey stone: "use these mousses as vegetal life on the planet. With lighter on
 * the outer parts to give it a vibe"; and of the rocks, "how u blend it with the sand vibes".
 *
 * Moss is worked out from where a point is in the world, so a patch runs on from rock to sand.
 */

import type * as THREE from 'three';
import { MARS_GROUND } from '@/lib/art/space';
import { rockSkin } from './copper';
import { inAir } from './mars-air';

/** The desert's sand at a spot on the plain. The floor and every rock's foot are painted by it. */
export const SAND_GLSL = `
  vec3 marsSand(vec2 gp, float far){
    float big = airNoise(gp * 0.0016) * 0.6 + airNoise(gp * 0.006 + 9.0) * 0.4;
    vec3 pale = vec3(0.64, 0.34, 0.18);
    vec3 ground = mix(vec3(0.40, 0.155, 0.07), pale, smoothstep(0.35, 0.7, big));
    ground = mix(ground, vec3(0.17, 0.075, 0.05), 0.65 * smoothstep(0.58, 0.8, airNoise(gp * 0.0011 + 31.0)));
    // Wind ripples, only where they can be seen; grit close up.
    float warp = airNoise(gp * 0.02) * 9.0;
    ground *= 1.0 + 0.13 * sin(gp.x * 0.34 + gp.y * 0.09 + warp) * smoothstep(900.0, 120.0, far);
    ground *= 1.0 + 0.10 * sin(gp.x * 0.045 + gp.y * 0.014 + big * 14.0) * smoothstep(3200.0, 500.0, far);
    if (far < 260.0) ground *= 0.9 + 0.2 * mix(0.5, airNoise(gp * 0.9), smoothstep(260.0, 40.0, far));
    // Sand streaming over the floor on the wind, in long low snakes.
    float run = airNoise(vec2(gp.x * 0.006 + uAirT * 0.55, gp.y * 0.035 + big * 6.0));
    return mix(ground, pale * 1.25, smoothstep(0.62, 0.9, run) * (0.22 + 0.5 * uStorm));
  }`;

/**
 * Moss. It grows in rosettes, as in his photos: burnt orange and crumbled in the middle, bright
 * orange folds running outward, and a pale, lit rim. One rosette to a cube of space, never reaching
 * out of it, so each size costs one look.
 */
export const MOSS_GLSL = `
  float mHash(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float mNoise(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(mHash(i), mHash(i + vec3(1,0,0)), f.x), mix(mHash(i + vec3(0,1,0)), mHash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(mHash(i + vec3(0,0,1)), mHash(i + vec3(1,0,1)), f.x), mix(mHash(i + vec3(0,1,1)), mHash(i + vec3(1,1,1)), f.x), f.y), f.z); }
  // x: 0 in the middle, 1 at the rim; y: its folds; z: its own shade.
  vec3 rosette(vec3 p, float s, float want){
    vec3 q = p / s; vec3 i = floor(q);
    float own = mHash(i + s);
    if (own > want * smoothstep(0.5, 0.62, airNoise((i.xz + 0.5) * s * 0.0075 + 40.0))) return vec3(9.0, 0.0, own);
    vec3 d = fract(q) - 0.5 - 0.22 * (vec3(mHash(i + 11.3), mHash(i + 5.7), mHash(i + 23.1)) - 0.5);
    float l = max(length(d), 1e-4); vec3 w = d / l;
    float lobe = mNoise(w * 2.2 + i * 1.7); float frill = mNoise(w * 9.0 + i);
    // Its edge is scalloped: round lobes with thin gaps between.
    float R = 0.38 * (0.72 + 0.28 * mHash(i + 41.7)) * (0.55 + 0.45 * lobe + 0.13 * sqrt(abs(frill * 2.0 - 1.0)));
    return vec3(l / R, frill, own);
  }
  // rgb: its colour; a: how much of it lies here. lift: how high it stands (0..1). level: 1 on flat
  // sand, which cuts every rosette through the middle.
  vec4 moss(vec3 p, float want, float far, float level, out float lift, out float rim){
    lift = 0.0; rim = 0.0;
    if (want < 0.02) return vec4(0.0);
    // Bent a little, so patches run together and none is a plain round.
    p.xz += 9.0 * (vec2(airNoise(p.xz * 0.05), airNoise(p.zx * 0.05 + 7.0)) - 0.5);
    vec3 a = rosette(vec3(p.x, mix(p.y, 23.0, level), p.z), 46.0, want);
    vec3 b = rosette(vec3(p.x + 15.0, mix(p.y, 17.0, level), p.z + 11.0), 34.0, want);
    vec3 m = a.x < b.x ? a : b;
    // Two that meet grow into one.
    float join = max(0.35 - abs(a.x - b.x), 0.0) / 0.35;
    if (far < 1400.0) {
      vec3 c = rosette(vec3(p.x + 17.0, mix(p.y, 10.5, level), p.z + 5.0), 21.0, want);
      join = max(join * step(m.x, c.x), max(0.35 - abs(m.x - c.x), 0.0) / 0.35);
      if (c.x < m.x) m = c;
    }
    if (far < 420.0) {
      vec3 e = rosette(vec3(p.x + 3.0, mix(p.y, 5.0, level), p.z), 10.0, want * 0.8);
      if (e.x < m.x) m = e;
    }
    m.x -= join * join * 0.12;
    float soft = clamp(far * 0.0004, 0.04, 0.35);
    float on = smoothstep(1.0, 1.0 - soft, m.x);
    if (on <= 0.0) return vec4(0.0);
    float near = smoothstep(500.0, 60.0, far);
    float crumb = mix(0.5, mNoise(p * 0.8) * 0.6 + mNoise(p * 2.1) * 0.4, near);
    float fold = mix(0.5, m.y, smoothstep(900.0, 150.0, far) * smoothstep(0.1, 0.4, m.x));
    // Old middles wear away and show the stone.
    on *= 1.0 - smoothstep(0.5, 0.1, m.x) * smoothstep(0.4, 0.62, crumb + 0.35 * (m.z - 0.3)) * 0.85;
    vec3 col = mix(vec3(0.22, 0.055, 0.012), vec3(0.56, 0.125, 0.014), smoothstep(0.1, 0.7, m.x));
    col *= (0.62 + 0.76 * fold) * (0.62 + 0.76 * crumb);
    rim = smoothstep(0.62, 1.0, m.x + 0.1 * (fold - 0.5));
    // Far off the rims soften, so a hillside reads as one warm growth and not as rings.
    float clear = mix(0.35, 1.0, smoothstep(1100.0, 200.0, far));
    col = mix(col, vec3(0.86, 0.36, 0.09), rim * 0.8 * clear);
    col = mix(col, vec3(0.95, 0.66, 0.36), smoothstep(0.86, 1.0, m.x) * 0.75 * clear);
    on *= mix(0.62, 1.0, smoothstep(1500.0, 250.0, far));
    lift = on * (0.45 + 0.55 * fold) * (0.75 + 0.5 * crumb) * (0.6 + 0.4 * smoothstep(0.0, 0.7, m.x));
    return vec4(col, on);
  }`;

/**
 * Rock in the Mars air: sand banked on its foot and its ledges, thin old beds in it, and moss.
 * A geometry's uv says what kind of stone it is: x, how finely it is bedded (0..1); y, how much it
 * is dark basalt (above 0) or pale desert rose (below 0). Add 2 to x where it is a bank of sand.
 */
export function marsRock(color = 0x8f5636): THREE.MeshStandardMaterial {
  return inAir(rockSkin(color), {
    key: 'mars-rock',
    pars: `${SAND_GLSL}${MOSS_GLSL}`,
    emissive: `
      float far = length(vAirP - cameraPosition);
      float over = vAirP.y - (${MARS_GROUND.toFixed(1)});
      vec3 up = normalize(cross(dFdx(vAirP), dFdy(vAirP)));
      up *= sign(dot(up, cameraPosition - vAirP));
      float ore = smoothstep(0.02, 0.3, vBake.w);
      // The beds: thin bands of cream, rust and umber, tilted one set against the next.
      float set = floor(over / 23.0 + 1.6 * airNoise(vAirP.xz * 0.006));
      float tilt = (airHash(vec2(set, 4.0)) - 0.5) * 0.7;
      float lay = over + tilt * (vAirP.x * 0.8 + vAirP.z * 0.6) + 7.0 * airNoise(vAirP.xz * 0.017 + set);
      float band = airNoise(vec2(lay * 0.42, set * 7.0)) * 0.6 + airNoise(vec2(lay * 1.25, set)) * 0.4 * smoothstep(900.0, 200.0, far) + 0.2 * smoothstep(200.0, 900.0, far);
      vec3 beds = mix(vec3(0.27, 0.085, 0.04), vec3(0.62, 0.34, 0.18), smoothstep(0.34, 0.66, band));
      beds = mix(beds, vec3(0.76, 0.55, 0.35), 0.7 * smoothstep(0.66, 0.8, band));
      diffuseColor.rgb = mix(diffuseColor.rgb, beds * (0.72 + 0.56 * mid), 0.8 * min(vPlate.x, 1.0));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.115, 0.088, 0.075) * (0.55 + 0.9 * mid), clamp(vPlate.y, 0.0, 1.0));
      float gyp = clamp(-vPlate.y, 0.0, 1.0);
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.30, 0.14, 0.06), vec3(0.56, 0.335, 0.17), smoothstep(0.3, 0.95, vBake.x)) * (0.75 + 0.5 * fine), gyp);
      // Weathered stone round the moss is greyer, so the orange stands out against it.
      float grown = smoothstep(0.42, 0.62, airNoise(vAirP.xz * 0.0075 + 40.0)) * (1.0 - ore) * (1.0 - gyp);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.20, 0.135, 0.10) * (0.5 + mid), 0.5 * grown);
      // Sand: deep at the foot, and wherever it can lie.
      float ragged = airNoise(vAirP.xz * 0.035) * 0.6 + airNoise(vAirP.xz * 0.16 + 5.0) * 0.4;
      float bank = smoothstep(30.0, 2.0, over + 26.0 * (ragged - 0.45)) * smoothstep(0.25, 0.7, up.y);
      float shelf = smoothstep(0.72, 0.95, up.y + 0.25 * (ragged - 0.5)) * 0.8;
      float dust = clamp(max(max(bank, shelf), max(smoothstep(5.0, 0.0, over), smoothstep(1.2, 2.2, vPlate.x + 0.5 * (ragged - 0.5)))), 0.0, 1.0) * (1.0 - ore);
      diffuseColor.rgb = mix(diffuseColor.rgb, marsSand(vAirP.xz, far), dust);
      #ifndef FLAT_SHADED
        normal = normalize(mix(normal, normalize(vNormal), dust));
      #endif
      // Moss: on open rock, thickest where the light is soft, thin on deep sand and blades.
      float lift; float rim;
      vec4 grow = moss(vAirP, (1.0 - ore) * (0.95 - 0.6 * dust) * (1.0 - 0.75 * gyp) * smoothstep(0.18, 0.4, vBake.x), far, 0.0, lift, rim);
      diffuseColor.rgb = mix(diffuseColor.rgb, grow.rgb, grow.a);
      normal = bumped(normal, -vViewPosition, lift * 1.5 * smoothstep(500.0, 100.0, far));
      // The rims keep a little light of their own when the sun is off them.
      totalEmissiveRadiance += grow.rgb * grow.a * (0.05 + 0.16 * rim);`,
  });
}
