/**
 * The stone of Mars (docs/specs/drive-space.md, "Round 29"): the copper stations' rock, with sand
 * lying on it in the desert's own colour and moss growing over it. Asked 2026-12-24, with photos of
 * orange lichen on a grey stone: "use these mousses as vegetal life on the planet. With lighter on
 * the outer parts to give it a vibe"; and of the rocks, "how u blend it with the sand vibes".
 *
 * Moss is worked out from where a point is in the world, so a patch runs on from rock to sand.
 */

import * as THREE from 'three';
import { MARS_GROUND } from '@/lib/art/space';
import { rockSkin } from './copper';
import { inAir } from './mars-air';
import { SAND, SAND_GLSL } from './mars-dunes';

/** A cliff's uv.x is minus this and minus how high in the beds it lies, for the stone to
 * paint; its uv.y is how much sand lies over it there. */
export const BEDDED = 10;

/** Marks loose stones as bare: moss grows in big patches on big rock, never on a pebble. */
export function noMoss(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const uv = new Float32Array(g.attributes.position.count * 2).fill(-0.5);
  for (let i = 1; i < uv.length; i += 2) uv[i] = 0;
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

/**
 * Moss. A few big patches in some places and bare ground everywhere else (asked 2026-12-24: "I like
 * them when they're big patches in some areas … small it looks more like illness, and big it looks
 * like something interesting"). A patch is one growth, tens of metres wide: burnt orange and crumbled
 * in the middle, bright folds running outward, and a pale, lit rim round the whole of it, as in his
 * photos. One patch to a cube of space, never reaching out of it, so it costs two looks.
 */
export const MOSS_GLSL = `
  float mHash(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float mNoise(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(mHash(i), mHash(i + vec3(1,0,0)), f.x), mix(mHash(i + vec3(0,1,0)), mHash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(mHash(i + vec3(0,0,1)), mHash(i + vec3(1,0,1)), f.x), mix(mHash(i + vec3(0,1,1)), mHash(i + vec3(1,1,1)), f.x), f.y), f.z); }
  // Where moss grows at all: whole stretches of land, with wide bare country between.
  // One stretch is always on the cliff city's wall.
  float mossLand(vec2 p){ return max(smoothstep(0.50, 0.58, airNoise(p * 0.0034 + 40.0)), smoothstep(260.0, 170.0, distance(p, vec2(-2450.0, -1290.0)))); }
  // x: 0 in the middle, 1 at the rim; y: its folds; z: how far (m) it is across.
  vec3 patchAt(vec3 p, float s){
    vec3 q = p / s; vec3 i = floor(q);
    if (mHash(i + s) > 0.75 * mossLand((i.xz + 0.5) * s)) return vec3(9.0, 0.0, 1.0);
    vec3 d = fract(q) - 0.5 - 0.16 * (vec3(mHash(i + 11.3), mHash(i + 5.7), mHash(i + 23.1)) - 0.5);
    float l = max(length(d), 1e-4); vec3 w = d / l;
    float lobe = mNoise(w * 1.7 + i * 1.7); float frill = mNoise(w * 6.0 + i); float curl = mNoise(w * 17.0 + i);
    // Its edge is scalloped: broad lobes, smaller ones on them, thin gaps between.
    float R = 0.42 * (0.62 + 0.38 * lobe) * (0.84 + 0.11 * sqrt(abs(frill * 2.0 - 1.0)) + 0.05 * sqrt(abs(curl * 2.0 - 1.0)));
    return vec3(l / R, mix(frill, curl, 0.55), R * s);
  }
  // rgb: its colour; a: how much of it lies here. lift: how high it stands (0..1). level: 1 on flat
  // sand, which cuts every patch through the middle.
  vec4 moss(vec3 p, float want, float far, float level, out float lift, out float rim){
    lift = 0.0; rim = 0.0;
    if (want < 0.02) return vec4(0.0);
    vec3 at = p;
    // Bent, so patches run together and none is a plain round.
    p.xz += 34.0 * (vec2(airNoise(p.xz * 0.014), airNoise(p.zx * 0.014 + 7.0)) - 0.5);
    p.y += 20.0 * (airNoise(p.xz * 0.02 + p.y * 0.017) - 0.5);
    vec3 a = patchAt(vec3(p.x + 98.0, mix(p.y, 112.0, level), p.z), 224.0);
    vec3 b = patchAt(vec3(p.x + 8.0, mix(p.y + 31.0, 74.0, level), p.z + 71.0), 148.0);
    vec3 m = a.x < b.x ? a : b;
    // Two that meet grow into one.
    float join = max(0.35 - abs(a.x - b.x), 0.0) / 0.35;
    // Only inside both: at the end of one's cube the other must be left as it was, or it is cut straight.
    join *= 1.0 - smoothstep(0.85, 1.0, max(a.x, b.x));
    m.x -= join * join * 0.12;
    // It thins out toward ground it does not like by drawing its edge in, never by breaking up.
    m.x += 0.9 * (1.0 - clamp(want, 0.0, 1.0));
    float soft = clamp(far * 0.0002, 0.02, 0.2);
    float on = smoothstep(1.0, 1.0 - soft, m.x);
    if (on <= 0.0) return vec4(0.0);
    float near = smoothstep(600.0, 80.0, far);
    // Its body is folds within folds: small cushions, each darker at its foot.
    float cushion = mNoise(at * 0.16); float small = mNoise(at * 0.42 + 9.0);
    float crumb = mix(0.5, mNoise(at * 0.95) * 0.6 + mNoise(at * 2.3) * 0.4, near);
    float fold = mix(0.5, m.y * 0.3 + cushion * 0.4 + small * 0.3, smoothstep(1400.0, 250.0, far));
    fold = clamp((fold - 0.5) * 1.9 + 0.5, 0.0, 1.0);
    float edge = (1.0 - m.x) * m.z;
    // Old middles wear away and show a little of the stone.
    on *= 1.0 - 0.8 * smoothstep(0.42, 0.12, m.x) * smoothstep(0.50, 0.66, cushion * 0.6 + small * 0.4);
    vec3 col = mix(vec3(0.20, 0.052, 0.014), vec3(0.52, 0.118, 0.014), smoothstep(0.1, 0.75, m.x + 0.4 * (cushion - 0.5)));
    col *= (0.5 + 1.0 * fold) * (0.72 + 0.56 * crumb);
    rim = smoothstep(11.0, 2.0, edge + 5.0 * (small - 0.5));
    // Far off the rims soften, so a hillside reads as one warm growth and not as rings.
    float clear = mix(0.4, 1.0, smoothstep(1600.0, 400.0, far));
    col = mix(col, vec3(0.86, 0.36, 0.09) * (0.75 + 0.5 * fold), rim * 0.8 * clear);
    col = mix(col, vec3(0.95, 0.66, 0.36), smoothstep(3.6, 0.8, edge + 1.5 * (crumb - 0.5)) * 0.75 * clear);
    on *= mix(0.7, 1.0, smoothstep(1800.0, 300.0, far));
    lift = on * (0.35 + 0.65 * fold) * (0.75 + 0.5 * crumb) * smoothstep(0.0, 4.0, edge);
    // Underfoot (a rider comes this near, a ship never does): knots and crumbs with sand between.
    if (far < 90.0) {
      float close = smoothstep(90.0, 25.0, far);
      float knot = mNoise(at * 3.1) * 0.6 + mNoise(at * 7.3 + 3.0) * 0.4;
      float grit = mix(0.5, mNoise(at * 19.0), smoothstep(40.0, 12.0, far));
      float body = clamp((knot - 0.5) * 2.4 + 0.5 + 0.5 * (grit - 0.5), 0.0, 1.0);
      col *= mix(1.0, 0.45 + 1.0 * body, close);
      col = mix(col, vec3(0.72, 0.36, 0.15), 0.45 * close * smoothstep(0.72, 1.0, body));
      on *= mix(1.0, smoothstep(0.12, 0.4, body + 0.25 * (fold - 0.3)), close * 0.85);
      lift = mix(lift, on * body, close * 0.7);
    }
    return vec4(col, on);
  }`;

/**
 * Rock in the Mars air: sand banked on its foot and its ledges, thin old beds in it, and moss.
 * A geometry's uv says what kind of stone it is: x, how finely it is bedded (0..1); y, how much it
 * is dark basalt (above 0, and bare of moss) or pale desert rose (below 0). Add 2 to x where it is a bank of sand;
 * -0.5 is a loose stone, where no moss grows.
 * A cliff instead gives x as minus its height in the beds (BEDDED), so its stripes follow its ledges, and y
 * as how much sand is banked there.
 */
export function marsRock(color = 0x8f5636): THREE.MeshStandardMaterial {
  return inAir(rockSkin(color), {
    key: 'mars-rock',
    uniforms: { uDunes: SAND.uDunes },
    pars: `${SAND_GLSL}${MOSS_GLSL}
      float along(vec3 p){ return p.z + 0.6 * p.x; }`,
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
      diffuseColor.rgb = mix(diffuseColor.rgb, beds * (0.72 + 0.56 * mid), 0.8 * clamp(vPlate.x, 0.0, 1.0));
      // A cliff: long stripes from end to end, broad ones with fine ones inside them.
      if (vPlate.x < -1.0) {
        float bedY = -vPlate.x - ${BEDDED.toFixed(1)} + 5.0 * (airNoise(vec2(along(vAirP) * 0.009, vAirP.y * 0.012)) - 0.5);
        float run = along(vAirP) * 0.0016;
        float broad = airNoise(vec2(bedY * 0.052, run + 3.0));
        float thin = airNoise(vec2(bedY * 0.21, run * 2.0 + 11.0));
        float hair = mix(0.5, airNoise(vec2(bedY * 0.85, run * 5.0)), smoothstep(700.0, 150.0, far));
        float v = broad * 0.55 + thin * 0.3 + hair * 0.15;
        vec3 wall = mix(vec3(0.20, 0.062, 0.032), vec3(0.47, 0.19, 0.088), smoothstep(0.30, 0.52, v));
        wall = mix(wall, vec3(0.66, 0.40, 0.225), smoothstep(0.54, 0.70, v));
        diffuseColor.rgb = mix(diffuseColor.rgb, wall * (0.78 + 0.44 * mid) * (0.9 + 0.2 * fine), 0.88 * (1.0 - 0.6 * ore));
      }
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.115, 0.088, 0.075) * (0.55 + 0.9 * mid), clamp(vPlate.y, 0.0, 1.0) * step(-1.0, vPlate.x));
      float gyp = clamp(-vPlate.y, 0.0, 1.0);
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.30, 0.14, 0.06), vec3(0.56, 0.335, 0.17), smoothstep(0.3, 0.95, vBake.x)) * (0.75 + 0.5 * fine), gyp);
      // Weathered stone round the moss is greyer, so the orange stands out against it.
      float grown = mossLand(vAirP.xz) * (1.0 - ore) * (1.0 - gyp);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.20, 0.135, 0.10) * (0.5 + mid), 0.5 * grown);
      // Underfoot (a rider climbs it, a ship never comes this near): fine beds, grit and thin cracks.
      float stone = 0.0;
      if (far < 90.0) {
        float here = smoothstep(90.0, 30.0, far);
        vec3 bent = vAirP + 0.5 * mNoise(vAirP * 0.7);
        float leaf = mNoise(bent * vec3(0.25, 1.9, 0.25)) * 0.6 + mNoise(bent * vec3(0.6, 4.6, 0.6) + 5.0) * 0.4 * smoothstep(70.0, 25.0, far);
        float grit = mix(0.5, mNoise(vAirP * 5.0) * 0.6 + mNoise(vAirP * 13.0 + 2.0) * 0.4, smoothstep(35.0, 10.0, far));
        float crack = smoothstep(0.03, 0.0, abs(mNoise(bent * 0.3 + 20.0) - 0.5));
        stone = here * ((leaf - 0.5) * 0.8 + (grit - 0.5) * 0.4 - 0.12 * crack);
        diffuseColor.rgb *= clamp(1.0 + stone, 0.4, 1.5);
      }
      // Sand: deep at the foot, and wherever it can lie.
      float ragged = airNoise(vAirP.xz * 0.035) * 0.6 + airNoise(vAirP.xz * 0.16 + 5.0) * 0.4;
      float bank = smoothstep(30.0, 2.0, over + 26.0 * (ragged - 0.45)) * smoothstep(0.25, 0.7, up.y);
      float shelf = smoothstep(0.72, 0.95, up.y + 0.25 * (ragged - 0.5)) * 0.8;
      float dust = clamp(max(max(bank, shelf), max(smoothstep(5.0, 0.0, over), smoothstep(1.2, 2.2, vPlate.x + 0.5 * (ragged - 0.5)) + step(vPlate.x, -1.0) * smoothstep(0.3, 0.7, vPlate.y + 0.5 * (ragged - 0.5)))), 0.0, 1.0) * (1.0 - ore);
      diffuseColor.rgb = mix(diffuseColor.rgb, marsSand(vAirP.xz, far), dust);
      #ifndef FLAT_SHADED
        normal = normalize(mix(normal, normalize(vNormal), dust));
      #endif
      normal = bumped(normal, -vViewPosition, stone * 0.12 * (1.0 - dust) * smoothstep(45.0, 15.0, far));
      // Level sand is the desert running on: the same ripples, no shine and no rim.
      settled = dust;
      float flatly = dust * smoothstep(0.86, 0.98, up.y);
      normal = normalize(mix(normal, normalize((viewMatrix * vec4(marsDunes(vAirP.xz, 1.0), 0.0)).xyz), flatly));
      // Moss: never on basalt pillars (asked 2026-12-24); on open rock, thickest where the light is soft, thin on deep sand and blades.
      float lift; float rim;
      // On the sand at its foot it is the desert's own moss, so no patch stops where the bank begins.
      float foot = flatly * smoothstep(9.0, 2.0, over) * step(-1.0, vPlate.x);
      vec4 grow = moss(vAirP, (1.0 - ore) * (1.0 - step(-0.9, vPlate.x) * step(vPlate.x, -0.1)) * (1.0 - step(-1.0, vPlate.x) * step(0.01, vPlate.y)) * mix((1.0 - 0.25 * dust) * (1.0 - 0.75 * gyp) * smoothstep(0.02, 0.2, vBake.x), 1.0, foot), far, foot, lift, rim);
      diffuseColor.rgb = mix(diffuseColor.rgb, grow.rgb * mix(1.0, 0.72 + 0.5 * lift, foot), grow.a);
      normal = bumped(normal, -vViewPosition, lift * 1.5 * smoothstep(500.0, 100.0, far));
      // The rims keep a little light of their own when the sun is off them.
      totalEmissiveRadiance += grow.rgb * grow.a * (0.05 + 0.16 * rim);`,
  });
}
