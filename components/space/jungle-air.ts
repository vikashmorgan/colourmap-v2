/**
 * The air on the jungle side of Mars (docs/specs/drive-space.md, "The jungle side"): one sky that
 * everything fades into, mist pooled in the valley, one old warm light, and the shade the whole
 * valley throws on itself. Asked 2026-12-24: "red lakes in the middle of the green, but it has to
 * look coherent and aesthetic … a bit more vintage feel". So every colour here goes through the same
 * old film at the end: greens lean to olive, whites to cream, blacks to umber.
 */

import * as THREE from 'three';
import {
  CAVE_DEEP,
  CAVE_LIP,
  CAVE_WIDE,
  JUNGLE_LIGHT,
  JUNGLE_SUN,
  MINE,
} from '@/lib/art/jungle-land';
import { BREATH_GLSL, BREATH_SPEED } from '@/lib/art/mars-breath';
import { MARS_GROUND } from '@/lib/art/space';
import { worldTime } from '@/lib/art/super-clock';
import { PULSE } from './copper';
import { superClock } from './super-clock';

/** Meshes on this layer throw shade. */
export const SHADE_LAYER = 3;
/** The square the shade is worked out for: half its side (m). */
const SHADE_HALF = 1560;

const num = (v: number) => v.toFixed(3);

export const MIST = {
  uSun: { value: new THREE.Vector3(...JUNGLE_SUN) },
  uAirT: PULSE,
  uShade: { value: null as THREE.Texture | null },
  uShadeAt: { value: new THREE.Matrix4() },
  uTops: { value: null as THREE.Texture | null },
  uShaded: { value: 0 },
};

export const MIST_GLSL = `
  uniform vec3 uSun; uniform float uAirT;
  float airHash(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  float airNoise(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(airHash(i), airHash(i + vec2(1.0, 0.0)), f.x), mix(airHash(i + vec2(0.0, 1.0)), airHash(i + vec2(1.0)), f.x), f.y); }
  vec3 jungleSky(vec3 d){
    float h = max(d.y, 0.0);
    float s = max(dot(d, uSun), 0.0);
    float az = 0.5 + 0.5 * dot(d.xz, normalize(uSun.xz));
    az *= az;
    vec3 hor = mix(vec3(0.585, 0.605, 0.475), vec3(0.955, 0.815, 0.535), az);
    vec3 mid = mix(vec3(0.365, 0.455, 0.395), vec3(0.735, 0.665, 0.455), az);
    vec3 zen = mix(vec3(0.125, 0.215, 0.215), vec3(0.235, 0.300, 0.265), az);
    vec3 c = mix(hor, mid, smoothstep(0.0, 0.24, h));
    c = mix(c, zen, smoothstep(0.12, 0.85, h));
    c += vec3(0.42, 0.29, 0.13) * pow(s, 8.0) * 0.42;
    return mix(c, vec3(1.0, 0.92, 0.70), 0.7 * pow(s, 80.0));
  }
  float mistOver(vec3 wp){
    vec3 v = wp - cameraPosition;
    float l = length(v);
    float H = 58.0;
    float dy = v.y / max(l, 1e-3);
    float y0 = max(cameraPosition.y - (${num(MARS_GROUND)}), 0.0);
    float k = l * dy / H;
    float pool = abs(k) < 1e-3 ? l : l * (1.0 - exp(-k)) / k;
    float far = l * l / (l + 620.0);
    // From high up you look down through less of it.
    float od = far * 0.00031 * mix(1.0, 0.4, smoothstep(250.0, 1400.0, y0)) + 0.00092 * exp(-y0 / H) * pool * far / max(l, 1.0);
    // Mist lies in banks between the trees, not in one even sheet.
    float bank = airNoise(wp.xz * 0.0046 + uAirT * 0.006) * 0.6 + airNoise(wp.xz * 0.013 - uAirT * 0.01) * 0.4;
    od += smoothstep(0.42, 0.8, bank) * exp(-max(wp.y - (${num(MARS_GROUND)}), 0.0) / 42.0) * min(l / 900.0, 1.0) * 0.62 * mix(1.0, 0.35, smoothstep(250.0, 1200.0, y0));
    return 1.0 - exp(-od);
  }
  // Old film: greens to olive, whites to cream, nothing quite black.
  vec3 film(vec3 c){
    float l = dot(c, vec3(0.30, 0.59, 0.11));
    c = mix(vec3(l), c, 0.93);
    c = mix(c, c * vec3(1.05, 0.985, 0.86), 0.85);
    return c + vec3(0.026, 0.019, 0.012) * (1.0 - l);
  }
  ${BREATH_GLSL}
  const vec3 CAVE = vec3(${num(MINE.x)}, ${num(MARS_GROUND + CAVE_LIP)}, ${num(MINE.z)});
  const vec3 BEAM = vec3(${JUNGLE_LIGHT.map(num).join(', ')});
  /** How deep under the mine's lip a point lies (m), or 0 when it is not in the mine. */
  float caveDeep(vec3 p){ return length(p.xz - CAVE.xz) < ${num(CAVE_WIDE)} ? max(CAVE.y - p.y, 0.0) : 0.0; }
  // The planet's breath, down there: it starts in the red lake and climbs the walls, band after band.
  float caveBreath(vec3 p){ return marsBreath(uAirT, length(p - CAVE + vec3(0.0, ${num(CAVE_DEEP)}, 0.0)) / ${num(BREATH_SPEED)}); }
  /** The light in the mine at a point facing n: red off the lake, gold off the sun's patch, sky from the mouth. */
  vec3 caveLight(vec3 p, vec3 n){
    float up = p.y - CAVE.y + ${num(CAVE_DEEP)}; float b = caveBreath(p);
    vec3 red = vec3(1.0, 0.17, 0.045) * (0.05 + 1.15 * exp(-up / 105.0)) * (0.55 - 0.45 * n.y) * (0.22 + 1.45 * b);
    float open = exp(-length((p - CAVE) * vec3(1.0, 0.55, 1.0)) / 300.0);
    vec3 sky = vec3(0.60, 0.68, 0.50) * open * (0.6 + 0.4 * n.y) * 0.95;
    vec3 spot = CAVE - BEAM * 640.0; vec3 to = spot - p; float d = length(to);
    vec3 gold = vec3(1.0, 0.62, 0.27) * (0.45 + 0.55 * max(dot(n, to / d), 0.0)) * 0.62 * exp(-d / 300.0);
    return red + sky + gold + vec3(0.026, 0.021, 0.020);
  }
  /** The air in the mine between you and a point: smoke lit from below, and the great sunbeam. */
  vec3 caveAir(vec3 col, vec3 wp){
    vec3 v = wp - cameraPosition; float l = length(v); vec3 d = v / l; float t0 = 0.0;
    if (cameraPosition.y > CAVE.y) t0 = (cameraPosition.y - CAVE.y) / max(-d.y, 1e-3);
    float seg = max(l - t0, 0.0); vec3 mid = cameraPosition + d * mix(t0, l, 0.6);
    float up = mid.y - CAVE.y + ${num(CAVE_DEEP)}; float thick = 1.0 - exp(-seg * 0.00105);
    float smoke = 0.65 + 0.7 * airNoise(vec2(d.x * 3.0 + d.z * 2.0, d.y * 5.0 - uAirT * 0.04) + mid.xy * 0.004);
    vec3 fog = vec3(0.050, 0.040, 0.034) + vec3(0.62, 0.115, 0.028) * exp(-max(up, 0.0) / 105.0) * (0.25 + 1.0 * caveBreath(mid)) * smoke;
    col = mix(col, fog, thick * min(smoke, 1.0));
    // Where your line of sight goes through the beam that falls in by the mouth.
    vec3 o = cameraPosition - CAVE; vec3 a = o - BEAM * dot(o, BEAM); vec3 b = d - BEAM * dot(d, BEAM);
    float A = dot(b, b); float B = dot(a, b); float R = ${num(MINE.r - 22)}; float D = B * B - A * (dot(a, a) - R * R);
    if (D > 0.0 && A > 1e-5) {
      float q = sqrt(D); float t1 = max((-B - q) / A, t0); float t2 = min((-B + q) / A, l);
      if (t2 > t1) {
        float lit = 0.0;
        for (int i = 0; i < 4; i++) { vec3 at = cameraPosition + d * mix(t1, t2, (float(i) + 0.5) / 4.0); vec3 k = at - CAVE; float down = -dot(k, BEAM);
          vec3 off = k + BEAM * down; vec2 w = vec2(off.x * 0.5 + off.z, off.y - off.x * 0.3);
          // Shafts in the shaft: what stands on the rim combs it.
          float comb = 0.12 + 1.5 * smoothstep(0.36, 0.66, airNoise(w * 0.026 + 3.0) * 0.65 + airNoise(w * 0.07) * 0.35);
          float dust = 0.7 + 0.6 * airNoise(at.xz * 0.012 + vec2(at.y * 0.01 - uAirT * 0.05, uAirT * 0.03));
          lit += comb * dust * step(0.0, down) * exp(-down / 900.0) * smoothstep(R, R * 0.93, length(off)); }
        float toward = 0.55 + 1.3 * pow(max(dot(d, BEAM), 0.0), 3.0);
        col += vec3(1.0, 0.76, 0.42) * (1.0 - exp(-(t2 - t1) * 0.0030 * lit * 0.25)) * toward * 0.80;
      }
    }
    return film(col);
  }
  vec3 jungleAir(vec3 col, vec3 wp){
    if (caveDeep(wp) > 0.5 || caveDeep(cameraPosition) > 0.5) {
      col = caveAir(col, wp);
      if (cameraPosition.y < CAVE.y) return col;
      vec3 d = normalize(wp - cameraPosition); vec3 lip = cameraPosition + d * (cameraPosition.y - CAVE.y) / max(-d.y, 1e-3);
      return mix(col, jungleSky(normalize(vec3(d.x, 0.015, d.z))), mistOver(lip) * 0.8);
    }
    vec3 d = normalize(wp - cameraPosition);
    d.y = max(d.y, 0.015);
    return mix(film(col), jungleSky(normalize(d)), mistOver(wp));
  }
`;

/** How much sun gets to a point, and how open it lies to the sky, from the valley's own shade. */
export const SHADE_GLSL = `
  uniform highp sampler2D uShade; uniform highp sampler2D uTops; uniform mat4 uShadeAt; uniform float uShaded;
  float sunAt(vec3 wp, vec3 n){
    if (uShaded < 0.5) return 1.0;
    vec3 q = (uShadeAt * vec4(wp + n * 1.6, 1.0)).xyz;
    if (abs(q.x - 0.5) > 0.495 || abs(q.y - 0.5) > 0.495) return 0.9;
    float t = airHash(gl_FragCoord.xy) * 6.283; vec2 r = vec2(cos(t), sin(t)) * 1.35 / float(textureSize(uShade, 0).x);
    vec2 o = vec2(-r.y, r.x); float b = q.z - 0.0011; float lit = 0.0;
    lit += step(b, texture2D(uShade, q.xy + r).r); lit += step(b, texture2D(uShade, q.xy - r).r);
    lit += step(b, texture2D(uShade, q.xy + o).r); lit += step(b, texture2D(uShade, q.xy - o).r);
    return lit * 0.25;
  }
  // What stands higher close by shuts out the sky.
  float skyAt(vec3 wp){
    if (uShaded < 0.5) return 1.0;
    vec2 q = wp.xz / ${num(SHADE_HALF * 2)} + 0.5;
    if (abs(q.x - 0.5) > 0.49 || abs(q.y - 0.5) > 0.49) return 0.8;
    float y = wp.y - (${num(MARS_GROUND)}); float t = airHash(gl_FragCoord.yx + 3.0) * 6.283; float shut = 0.0;
    for (int i = 0; i < 6; i++) {
      float a = t + float(i) * 2.399963; float d = 3.0 + 4.2 * float(i);
      vec2 at = q + vec2(cos(a), sin(a)) * d / ${num(SHADE_HALF * 2)}; at.y = 1.0 - at.y;
      float top = 700.0 - texture2D(uTops, at).r * 1400.0;
      shut += clamp((top - y - 1.0) / (d * 1.8), 0.0, 1.0);
    }
    return 1.0 - 0.80 * shut / 6.0;
  }`;

const WORLD_POS = `
  vec4 mistP = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    mistP = instanceMatrix * mistP;
  #endif
  vAirP = (modelMatrix * mistP).xyz;`;

export interface MistExtra {
  key: string;
  attributes?: string;
  vertex?: string;
  pars?: string;
  colour?: string;
  emissive?: string;
  light?: string;
  /** How much of the warm rim it takes (0..1). */
  rim?: number;
  /** Metal takes its light in the mine as a sheen. */
  metal?: boolean;
  uniforms?: Record<string, THREE.IUniform>;
}

/** Puts a lit material in the valley: its shade, its mist and its film. */
export function inMist<M extends THREE.Material>(mat: M, x: MistExtra): M {
  mat.userData.mist = true;
  const own = Object.hasOwn(mat, 'onBeforeCompile') ? mat.onBeforeCompile : null;
  const ownKey = own ? mat.customProgramCacheKey() : '';
  const lit = mat instanceof THREE.MeshLambertMaterial || mat instanceof THREE.MeshStandardMaterial;
  mat.customProgramCacheKey = () => `jungle-${x.key}${ownKey}`;
  mat.onBeforeCompile = (s, renderer) => {
    own?.(s, renderer);
    Object.assign(s.uniforms, MIST, x.uniforms);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vAirP;\n${x.attributes ?? ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${x.vertex ?? ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n${WORLD_POS}`);
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vAirP;\n${MIST_GLSL}\n${lit ? SHADE_GLSL : ''}\nfloat gSky = 1.0; float gSun = 1.0;\n${x.pars ?? ''}`,
      )
      .replace('#include <color_fragment>', `#include <color_fragment>\n${x.colour ?? ''}`)
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>\n${x.emissive ?? ''}`,
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        {
          vec3 wn = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
          gSun = sunAt(vAirP, wn); gSky = skyAt(vAirP);
          vec3 toEye = normalize(vViewPosition); vec3 sunV = normalize((viewMatrix * vec4(uSun, 0.0)).xyz);
          float edge = pow(1.0 - clamp(dot(normalize(normal), toEye), 0.0, 1.0), 3.0);
          float behind = 0.2 + 0.8 * pow(max(dot(-toEye, sunV), 0.0), 1.5);
          reflectedLight.directDiffuse += vec3(1.0, 0.74, 0.40) * edge * behind * smoothstep(-0.35, 0.5, dot(normalize(normal), sunV)) * ${num(x.rim ?? 0.6)};
          ${x.light ?? ''}
          reflectedLight.directDiffuse *= gSun; reflectedLight.directSpecular *= gSun;
          reflectedLight.indirectDiffuse *= gSky; reflectedLight.indirectSpecular *= gSky * gSky;
          if (caveDeep(vAirP) > 0.5) {
            reflectedLight.directDiffuse *= 1.7;
            vec3 glow = caveLight(vAirP, wn);
            reflectedLight.indirectDiffuse += diffuseColor.rgb * glow * ${num(x.metal ? 0.35 : 0.8)};
            ${x.metal ? 'reflectedLight.indirectSpecular += diffuseColor.rgb * glow * (0.25 + 1.1 * pow(1.0 - abs(dot(normalize(normal), toEye)), 2.0));' : ''}
          }
        }`,
      )
      .replace('#include <fog_fragment>', 'gl_FragColor.rgb = jungleAir(gl_FragColor.rgb, vAirP);');
  };
  return mat;
}

/**
 * Works out the shade once: how far each ray of the sun gets, and how high things stand. It is done
 * the first time the valley is drawn, by the mesh this gives back.
 */
export function shadeMaker(size: number): THREE.Mesh {
  const m = new THREE.Mesh(
    new THREE.BufferGeometry().setAttribute(
      'position',
      new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0], 3),
    ),
    new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
  );
  m.frustumCulled = false;
  m.renderOrder = -1000;
  m.userData.wantsAll = true;
  let done = false;
  m.onBeforeRender = (renderer, scene) => {
    if (done || !(scene instanceof THREE.Scene)) return;
    done = true;
    m.userData.letGo = bakeShade(renderer as THREE.WebGLRenderer, scene, size);
  };
  return m;
}

function depthOf(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  cam: THREE.OrthographicCamera,
  size: number,
): THREE.WebGLRenderTarget {
  // Only its depth is used: the colours beside it are kept as small as they can be.
  const t = new THREE.WebGLRenderTarget(size, size, {
    generateMipmaps: false,
    format: THREE.RedFormat,
  });
  t.depthTexture = new THREE.DepthTexture(size, size, THREE.UnsignedIntType);
  cam.layers.set(SHADE_LAYER);
  cam.updateMatrixWorld();
  const was = {
    target: renderer.getRenderTarget(),
    over: scene.overrideMaterial,
    back: scene.background,
  };
  // Alpha-cut leaves throw the shade of whole cards: a jungle's shade is thick.
  scene.overrideMaterial = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  scene.background = null;
  // Every square of the forest throws its shade, near or far: the plain copy of it.
  const lods: THREE.LOD[] = [];
  scene.traverse((o) => {
    if (o instanceof THREE.LOD) lods.push(o);
  });
  const seen = lods.map((l) => l.levels.map((v) => v.object.visible));
  for (const l of lods) {
    l.autoUpdate = false;
    l.levels.forEach((v, i) => {
      v.object.visible = i === Math.min(1, l.levels.length - 1);
    });
  }
  renderer.setRenderTarget(t);
  renderer.clear();
  renderer.render(scene, cam);
  lods.forEach((l, k) => {
    l.autoUpdate = true;
    l.levels.forEach((v, i) => {
      v.object.visible = seen[k][i];
    });
  });
  scene.overrideMaterial = was.over;
  scene.background = was.back;
  renderer.setRenderTarget(was.target);
  return t;
}

/** Works out the shade, and gives the way to let go of it again. */
export function bakeShade(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  size: number,
): () => void {
  const mid = new THREE.Vector3(0, MARS_GROUND + 60, 0);
  const h = SHADE_HALF;
  const sun = new THREE.OrthographicCamera(-h, h, h * 0.78, -h * 0.78, 10, 4800);
  sun.position
    .set(...JUNGLE_LIGHT)
    .multiplyScalar(2400)
    .add(mid);
  sun.lookAt(mid);
  const top = new THREE.OrthographicCamera(-h, h, h, -h, 0, 1400);
  top.position.set(0, MARS_GROUND + 700, 0);
  // Looking straight down with x to the right and z down the picture.
  top.up.set(0, 0, -1);
  top.lookAt(0, MARS_GROUND, 0);
  const shade = depthOf(renderer, scene, sun, size);
  const tops = depthOf(renderer, scene, top, Math.min(size, 2048));

  MIST.uShade.value = shade.depthTexture;
  MIST.uTops.value = tops.depthTexture;
  MIST.uShadeAt.value
    .makeScale(0.5, 0.5, 0.5)
    .setPosition(0.5, 0.5, 0.5)
    .multiply(sun.projectionMatrix)
    .multiply(sun.matrixWorldInverse);
  MIST.uShaded.value = 1;
  return () => {
    MIST.uShaded.value = 0;
    MIST.uShade.value = null;
    MIST.uTops.value = null;
    shade.dispose();
    tops.dispose();
  };
}

/** The sky: gold low by the sun, sage and old teal above, long thin cloud, and rank behind rank of
 * drowned hills. */
export function jungleSkyDome(): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...MIST },
    vertexShader: `varying vec3 vD; void main(){ vD = position;
      vec4 p = projectionMatrix * viewMatrix * vec4(position * 100.0 + cameraPosition, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: `varying vec3 vD; ${MIST_GLSL}
      float skyline(vec2 way, float f, float seed){
        vec2 q = way * f + seed;
        float n = airNoise(q) * 0.55 + airNoise(q * 2.9) * 0.3 + airNoise(q * 8.0) * 0.15;
        // Needles of stone here and there among round hills.
        float needle = smoothstep(0.62, 0.72, airNoise(q * 5.3 + 40.0));
        return n * 0.75 + 0.5 * needle * n;
      }
      void main(){
        vec3 d = normalize(vD); vec3 c = jungleSky(d); float h = max(d.y, 0.0);
        // Cloud in long bands, lit from under.
        vec2 q = d.xz / (h + 0.18);
        float n = airNoise(q * vec2(1.6, 0.7) + uAirT * 0.004) * 0.55 + airNoise(q * vec2(4.6, 1.9) - uAirT * 0.006) * 0.3 + airNoise(q * vec2(12.0, 5.0)) * 0.15;
        float s = max(dot(d, uSun), 0.0);
        float band = smoothstep(0.47, 0.80, n) * smoothstep(0.03, 0.18, h) * smoothstep(1.0, 0.4, h);
        c = mix(c, mix(c * 1.1 + 0.05, vec3(0.99, 0.87, 0.64), 0.35 + 0.6 * pow(s, 2.0)), band * 0.75);
        c = mix(c, vec3(1.0, 0.96, 0.80), smoothstep(0.99915, 0.9994, dot(d, uSun)));
        if (d.y < 0.2) {
          vec2 way = normalize(d.xz); vec3 low = jungleSky(normalize(vec3(d.x, 0.02, d.z))); float py = fwidth(d.y) + 0.0006;
          for (int i = 0; i < 3; i++) { float k = float(i);
            float top = 0.022 + (0.105 - 0.028 * k) * skyline(way, 3.4 + 2.7 * k, 11.0 + 17.0 * k);
            top *= mix(1.0, 0.45, smoothstep(0.93, 0.99, dot(way, normalize(uSun.xz))));
            vec3 hill = mix(low * vec3(0.50, 0.60, 0.53), low, 0.76 - 0.17 * k + 0.3 * smoothstep(top, 0.0, d.y));
            c = mix(c, hill, smoothstep(py, -py, d.y - top)); }
        }
        gl_FragColor = vec4(c + (airHash(gl_FragCoord.xy) - 0.5) / 160.0, 1.0);
      }`,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), mat);
  m.frustumCulled = false;
  m.renderOrder = 3;
  m.userData.sky = true;
  return m;
}

/** The colour the ships' own fog takes: the low sky where the camera looks. */
export function mistToward(d: THREE.Vector3, out: THREE.Color): THREE.Color {
  const s = MIST.uSun.value;
  const flat = Math.hypot(d.x, d.z) || 1;
  const az = (0.5 + (0.5 * (d.x * s.x + d.z * s.z)) / (flat * Math.hypot(s.x, s.z))) ** 2;
  const at = (a: number, b: number) => a + (b - a) * az;
  return out.setRGB(
    at(0.585, 0.955),
    at(0.605, 0.815),
    at(0.475, 0.535),
    THREE.LinearSRGBColorSpace,
  );
}

/** Where the ring planet stands: over the great temple, on its own line. */
export const PLANET_WAY = new THREE.Vector3(0, 0.6, -0.8);
const PLANET_FAR = 6400;

/** The ring planet (super-clock.ts), pale with this valley's air. `follow` keeps it far off from an
 * eye given in the group it hangs in. */
export function ringPlanet(light = false) {
  const clock = superClock({
    cut: 'planet',
    coarse: light,
    crowd: 0.35,
    sun: MIST.uSun.value.clone(),
    sunColour: '#ffdca4',
    sunPower: 3,
    sky: [0.3, 0.31, 0.22],
    air: {
      pars: MIST_GLSL,
      apply:
        'gl_FragColor.rgb = mix(gl_FragColor.rgb, jungleSky(airDir), clamp(0.16 + 0.8 * exp(-max(airDir.y, 0.0) * 6.0), 0.0, 1.0));',
      uniforms: MIST,
    },
  });
  clock.group.scale.setScalar(PLANET_FAR * 0.25);
  // It faces the valley, a little turned away, so its rings are never only flat circles.
  clock.group.lookAt(PLANET_WAY.clone().negate());
  clock.group.rotateX(0.24);
  clock.group.rotateY(0.3);
  return {
    group: clock.group,
    follow(eye: THREE.Vector3, camera: THREE.Camera) {
      clock.group.position.copy(PLANET_WAY).multiplyScalar(PLANET_FAR).add(eye);
      clock.update(worldTime(), camera);
    },
  };
}
