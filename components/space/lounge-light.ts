/**
 * The light in the robot lounge (docs/specs/drive-towns.md, "The lounge"; asked 2026-12-27: "the
 * lights is the most important thing … a proper atmosphere of dust and lights, atmosphere of mystery").
 *
 * The low sun falls through the torn tent, and one pierced lamp throws its pattern on everything. Both
 * are worked out once as two small pictures (lib/art/lounge.ts), and every surface in the room, and
 * whoever walks into it, reads them: how much light lies on it, and how much hangs in the dusty air
 * between it and the eye. So a beam always ends exactly where its light lies, and people cut it.
 */

import * as THREE from 'three';
import { LAMP, ROOM, SUN, SUN_MAP, TENT } from '@/lib/art/lounge';
import { AIR } from './mars-air';

const blank = () => {
  const t = new THREE.DataTexture(new Uint8Array(4), 1, 1);
  t.needsUpdate = true;
  return t as THREE.Texture;
};

/** Shared by everything the room's light can fall on. `uIn` is 0 until a lounge stands. */
export const LOUNGE = {
  uRoom: { value: new THREE.Matrix4() },
  uIn: { value: 0 },
  uSunMap: { value: blank() },
  uLampMap: { value: blank() },
  /** The tent's tears from above, over 24 m. */
  uTorn: { value: blank() },
  /** How often each line of sight is looked at for dust: fewer on a phone. */
  uSteps: { value: 32 },
};

/** What a phone can carry: fewer looks for dust, and only the robots you see first. */
export const loungeFor = (phone: boolean) => {
  LOUNGE.uSteps.value = phone ? 12 : 32;
  LOUNGING.most = phone ? 3 : 5;
};
export const LOUNGING = { most: 5 };

const vec = (v: readonly number[]) => `vec3(${v.map((x) => x.toFixed(4)).join(', ')})`;
/** The colours of the light: the sun through dust, and a flame behind brass. */
const SUNNY = [1.0, 0.56, 0.24] as const;
const FLAME = [1.0, 0.42, 0.13] as const;
/** Small lights low in the alcoves and the water pipe: where, and how far each reaches (m). */
export const EMBERS: readonly (readonly [number, number, number, number])[] = [
  [-1.9, 0.9, 2.1, 2.6],
  [-9.6, 1.5, 3.9, 3.4],
  [-1.6, 1.5, -10.3, 3.4],
];

export const LOUNGE_GLSL = `
  uniform mat4 uRoom; uniform float uIn; uniform sampler2D uSunMap; uniform sampler2D uLampMap; uniform float uSteps;
  const vec3 L_SUN = ${vec(SUN)}; const vec3 L_LAMP = ${vec(LAMP)};
  const vec3 L_SUNNY = ${vec(SUNNY)}; const vec3 L_FLAME = ${vec(FLAME)};
  bool inLounge(vec3 p){ return uIn > 0.5 && dot(p.xz, p.xz) < ${(ROOM.r + 0.7).toFixed(1)} * ${(ROOM.r + 0.7).toFixed(1)} && p.y > -1.0 && p.y < ${(TENT.high + 0.4).toFixed(1)}; }
  float sunAt(vec3 p){
    vec2 q = (p.xz - L_SUN.xz / L_SUN.y * p.y) / ${SUN_MAP.wide.toFixed(1)} + 0.5;
    vec2 m = textureLod(uSunMap, q, 0.0).rg;
    return m.r * smoothstep(-0.22, -0.08, p.y - m.g);
  }
  // The holes cut in the lamp: two rows of eight-pointed stars, and slits between them. It turns a
  // little on its chain.
  float lace(vec3 d, float soft){
    float a = atan(d.z, d.x) + 0.10 * sin(uAirT * 0.21);
    float e = asin(clamp(d.y, -1.0, 1.0));
    float row = floor(e / 0.46); float b = fract(e / 0.46) - 0.5;
    float n = 14.0; float c = fract(a / 6.28319 * n + 0.5 * mod(row, 2.0)) - 0.5;
    vec2 f = vec2(c * 6.28319 / n * cos(e), b * 0.46) / 0.23;
    float r = length(f); float k = atan(f.y, f.x);
    float star = r / (0.62 + 0.20 * cos(k * 8.0));
    float slit = max(abs(c) > 0.5 ? 1.0 : abs(abs(c) - 0.5) * 16.0, abs(b) * 2.6);
    float open = max(smoothstep(1.0 + soft, 1.0 - soft, star), smoothstep(1.0 + soft, 1.0 - soft, slit));
    open *= smoothstep(1.12, 0.98, e) ;
    // Open underneath: a pool of light on the table.
    return max(open, smoothstep(-0.93, -0.965, d.y));
  }
  float lampAt(vec3 p, float soft){
    vec3 v = p - L_LAMP; float r = length(v); vec3 d = v / max(r, 0.001);
    vec2 uv = vec2(atan(d.z, d.x) / 6.28319 + 0.5, asin(clamp(d.y, -1.0, 1.0)) / 3.14159 + 0.5);
    float reach = textureLod(uLampMap, uv, 0.0).r;
    return smoothstep(0.3, 0.1, r - reach) * (0.13 + 0.87 * lace(d, soft)) / (1.0 + 0.055 * r * r);
  }
  // Dust hangs in slow veils, thicker toward the floor.
  float dustAt(vec3 p){
    vec2 q = p.xz * 0.42 + vec2(p.y * 0.35 - uAirT * 0.035, p.y * 0.22 + uAirT * 0.02);
    float n = airNoise(q) * 0.62 + airNoise(q * 2.7 + 3.1) * 0.38;
    return (0.35 + 1.5 * n * n) * (1.25 - 0.07 * p.y);
  }
  // Light falling on a surface, before its own colour.
  vec3 loungeLight(vec3 p, vec3 n, float thin){
    float s = sunAt(p + n * 0.05);
    float facing = dot(n, L_SUN);
    vec3 e = L_SUNNY * 7.5 * s * mix(max(facing, 0.0), abs(facing) * 0.6 + 0.2, thin);
    vec3 l = L_LAMP - p; float r = length(l);
    e += L_FLAME * 2.9 * lampAt(p, 0.16) * mix(max(dot(n, l) / r, 0.0), 0.6, thin);
    ${EMBERS.map(
      ([x, y, z, far]) =>
        `{ vec3 k = vec3(${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)}) - p; float d = length(k); e += vec3(1.0, 0.32, 0.07) * 0.85 * pow(max(0.0, 1.0 - d / ${far.toFixed(2)}), 2.0) * (0.35 + 0.65 * max(dot(n, k) / max(d, 0.01), 0.0)); }`,
    ).join('\n    ')}
    // What the lit sand gives back, and the tent glowing overhead with the evening on it.
    vec3 b = vec3(1.4, 0.2, -1.6) - p; float bd = length(b);
    e += L_SUNNY * 0.26 * (0.45 + 0.55 * max(dot(n, b) / bd, 0.0)) / (1.0 + 0.10 * bd * bd);
    float high = clamp(p.y / 5.0, 0.0, 1.0);
    e += mix(vec3(0.034, 0.018, 0.013), vec3(0.080, 0.044, 0.026), 0.5 + 0.5 * n.y) * (0.6 + 0.5 * high);
    return e;
  }
  // The dusty air between the eye and p: what it adds, and in w how much of p still shows.
  vec4 loungeAir(vec3 from, vec3 p, vec2 px){
    vec3 d = p - from; float far = length(d); d /= far;
    float near = 0.0;
    if (!inLounge(from)) {
      // Seen from the door: the dust begins at the wall.
      float a = dot(d.xz, d.xz); float b = dot(from.xz, d.xz); float c = dot(from.xz, from.xz) - ${(ROOM.r * ROOM.r).toFixed(2)};
      float q = b * b - a * c;
      if (q > 0.0) near = clamp((-b - sqrt(q)) / a, 0.0, far);
    }
    float dt = (far - near) / uSteps;
    // Each line starts a little further on than the next: what is missed between two looks turns to grain.
    vec3 g = fract(vec3(px.xyx) * 0.1031); g += dot(g, g.yzx + 33.33);
    float t = near + dt * fract((g.x + g.y) * g.z);
    float ahead = dot(d, L_SUN);
    // Dust shines most when you look into the light.
    float sunny = 0.30 + 0.62 * pow(max(0.5 + 0.5 * ahead, 0.0), 4.0);
    vec3 sum = vec3(0.0); float thick = 0.0;
    for (int i = 0; i < 32; i++) {
      if (float(i) >= uSteps) break;
      vec3 q = from + d * t;
      float k = dustAt(q) * dt;
      thick += k;
      sum += k * (L_SUNNY * 0.24 * sunny * sunAt(q) + L_FLAME * 0.036 * lampAt(q, 0.22) + vec3(0.0022, 0.0012, 0.0008)) * exp(-0.03 * thick);
      t += dt;
    }
    return vec4(sum, exp(-0.03 * thick));
  }
`;

/**
 * Lets the lounge's light fall on a material that is in the Mars air (inAir): outside the room nothing
 * changes. `thin` 1 is cloth, lit through; `torn` leaves the tent's tears open.
 */
export function inLounge<M extends THREE.Material>(
  mat: M,
  { thin = 0, torn = false }: { thin?: number; torn?: boolean } = {},
): M {
  if (!(mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshLambertMaterial))
    return mat;
  if (mat.userData.lounge) return mat;
  mat.userData.lounge = true;
  const own = mat.onBeforeCompile;
  const key = mat.customProgramCacheKey();
  mat.customProgramCacheKey = () => `${key}-lounge${thin}${torn}`;
  mat.onBeforeCompile = (s, renderer) => {
    own.call(mat, s, renderer);
    Object.assign(s.uniforms, LOUNGE);
    if (!s.uniforms.uAirT) Object.assign(s.uniforms, AIR);
    s.fragmentShader = s.fragmentShader
      .replace('void main() {', `${LOUNGE_GLSL}\nvoid main() {`)
      .replace(
        '#include <opaque_fragment>',
        `vec3 lP = (uRoom * vec4(vAirP, 1.0)).xyz; bool lIn = inLounge(lP);
        if (lIn) {
          ${torn ? 'float lHole = smoothstep(0.35, 0.6, textureLod(uTorn, lP.xz / 24.0 + 0.5, 0.0).r); if (lHole > 0.5 && cameraPosition.y > vAirP.y) discard;' : ''}
          mat3 lTurn = mat3(uRoom);
          vec3 lN = normalize(lTurn * inverseTransformDirection(normal, viewMatrix));
          vec3 lEye = (uRoom * vec4(cameraPosition, 1.0)).xyz;
          vec3 lE = loungeLight(lP, lN, ${thin.toFixed(2)});
          vec3 lOwn = diffuseColor.rgb;
          #ifdef STANDARD
            // Metal: what it has of colour is in its shine.
            float lM = metalnessFactor; float lR = clamp(roughnessFactor, 0.12, 1.0);
            vec3 lV = normalize(lEye - lP); vec3 lF = mix(vec3(0.04), lOwn, lM);
            float lG = 2.0 / (lR * lR * lR * lR) ; lG = clamp(lG, 2.0, 420.0);
            vec3 lH1 = normalize(normalize(L_LAMP - lP) + lV); vec3 lH2 = normalize(L_SUN + lV);
            vec3 lS = L_FLAME * 2.6 * lampAt(lP, 0.3) * pow(max(dot(lN, lH1), 0.0), lG) * (lG + 8.0) * 0.045
              + L_SUNNY * 7.0 * sunAt(lP + lN * 0.05) * pow(max(dot(lN, lH2), 0.0), lG) * (lG + 8.0) * 0.045 * step(0.0, dot(lN, L_SUN));
            // The room mirrored: the lit tent above, the dark below.
            vec3 lW = reflect(-lV, lN);
            vec3 lSky = mix(vec3(0.035, 0.018, 0.012), vec3(0.30, 0.155, 0.075), smoothstep(-0.2, 0.9, lW.y)) + L_FLAME * 0.5 * pow(max(dot(lW, normalize(L_LAMP - lP)), 0.0), 6.0);
            outgoingLight = lOwn * (1.0 - lM) * lE + lF * (lS + lSky * (1.0 - 0.45 * lR) + lE * 0.35 * lM) + totalEmissiveRadiance;
          #else
            outgoingLight = lOwn * lE + totalEmissiveRadiance;
          #endif
          ${thin ? '// The evening outside shines through the cloth overhead.\n          outgoingLight += lOwn * vec3(1.0, 0.56, 0.28) * 0.3 * smoothstep(3.6, 7.5, lP.y) * smoothstep(0.1, 0.6, abs(lN.y));' : ''}
          ${torn ? '// Through a tear you look into the evening, brighter than anything in here.\n          outgoingLight = mix(outgoingLight, vec3(2.3, 1.3, 0.62), lHole);' : ''}
          vec4 lA = loungeAir(lEye, lP, gl_FragCoord.xy);
          outgoingLight = outgoingLight * lA.w + lA.rgb;
        }
        #include <opaque_fragment>`,
      );
    if (torn) s.fragmentShader = `uniform sampler2D uTorn;\n${s.fragmentShader}`;
  };
  return mat;
}
