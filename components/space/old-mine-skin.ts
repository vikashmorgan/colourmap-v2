/**
 * What the old mine is made of, and its air (docs/specs/drive-space.md, "The old mine"): rock cut by
 * hand, grey timber, rusty iron with bright worn edges, and dust that every lamp lights up. Asked
 * 2026-12-26, of the mines of Bolivia: "There's a real feeling around them." So no light here is
 * without a lamp, and past the lamps it is dark.
 */

import * as THREE from 'three';
import { NOISE } from './hull-skin';
import { TALL, trueSize } from './true-size';

/** How many lamps the air and the rock take note of at once: the nearest ones. */
export const NEAREST = 5;
/** The air of the mine, shared by everything in it. */
export const MINE_AIR = {
  uLampP: { value: Array.from({ length: NEAREST }, () => new THREE.Vector3(0, -999, 0)) },
  uLampC: { value: Array.from({ length: NEAREST }, () => new THREE.Color(0)) },
  /** A lamp on somebody's head: where, which way, its colour (black: none). */
  uHeadP: { value: new THREE.Vector3(0, -999, 0) },
  uHeadD: { value: new THREE.Vector3(0, 0, -1) },
  uHeadC: { value: new THREE.Color(0) },
  /** Light a metre of dust takes away. */
  uThick: { value: 0.052 },
  uDust: { value: new THREE.Color(0.0045, 0.0032, 0.0024) },
  /** Daylight coming in at the mouth, and the way from the world to the mine's own metres. */
  uDay: { value: new THREE.Color(0) },
  uIn: { value: new THREE.Matrix4() },
  uMineT: { value: 0 },
};

const AIR_GLSL = `
  uniform vec3 uLampP[${NEAREST}]; uniform vec3 uLampC[${NEAREST}]; uniform vec3 uHeadP; uniform vec3 uHeadD; uniform vec3 uHeadC;
  uniform float uThick; uniform vec3 uDust; uniform vec3 uDay; uniform mat4 uIn; uniform float uMineT;
  float smoke(vec3 p){ return 0.35 + 1.3 * cNoise(p * 0.9 + vec3(uMineT * 0.09, -uMineT * 0.05, uMineT * 0.12)) * (0.6 + 0.8 * cNoise(p * 2.7 - vec3(0.0, uMineT * 0.11, uMineT * 0.07))); }
  /** The dust between the eye and a point: what it hides, and what every lamp makes of it. */
  vec3 dusty(vec3 col, vec3 wp){
    vec3 ro = cameraPosition; vec3 rd = wp - ro; float L = max(length(rd), 1e-3); rd /= L;
    vec3 lit = vec3(0.0);
    for (int i = 0; i < ${NEAREST}; i++) {
      vec3 q = uLampP[i] - ro; float b = dot(q, rd); float h = sqrt(max(dot(q, q) - b * b, 0.0025));
      float a = (atan((L - b) / h) + atan(b / h)) / h;
      vec3 nearest = ro + rd * clamp(b, 0.0, L);
      lit += uLampC[i] * a * exp(-uThick * 1.1 * length(q)) * smoke(nearest);
    }
    lit *= 0.0017;
    // The beam of a lamp on a head, a step at a time.
    if (uHeadC.r > 0.0) {
      float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
      float far = min(L, 22.0); vec3 beam = vec3(0.0);
      for (int i = 0; i < 22; i++) {
        float t = far * (float(i) + grain) / 22.0; vec3 p = ro + rd * t; vec3 v = p - uHeadP; float d2 = dot(v, v); float c = dot(v, uHeadD) / sqrt(max(d2, 1e-4));
        beam += uHeadC * smoothstep(0.89, 0.992, c) / (d2 + 0.25) * smoke(p) * exp(-uThick * (t + sqrt(d2)));
      }
      lit += beam * far / 22.0 * 0.0062;
    }
    // Daylight hanging in the dust behind the mouth.
    if (uDay.r > 0.0) {
      vec3 a = (uIn * vec4(ro, 1.0)).xyz; vec3 b = (uIn * vec4(wp, 1.0)).xyz; float day = 0.0;
      for (int i = 0; i < 6; i++) { vec3 p = mix(a, b, (float(i) + 0.5) / 6.0); if (p.z < 0.0) day += exp(p.z * 0.24) * smoke(p); }
      lit += uDay * day / 6.0 * min(L, 30.0) * 0.006;
    }
    float clear = exp(-uThick * L);
    return col * clear + lit + uDust * (1.0 - clear);
  }`;

/** The sun and the open sky do not reach in here. */
const LAMPS_ONLY = THREE.ShaderChunk.lights_fragment_begin
  .replaceAll('( NUM_DIR_LIGHTS > 0 )', '( 0 > 1 )')
  .replaceAll('( NUM_HEMI_LIGHTS > 0 )', '( 0 > 1 )');

interface Look {
  key: string;
  vertex?: string;
  pars?: string;
  /** Sets diffuseColor.rgb, mRough, mMetal, mHigh (m). Reads vO (its own metres), vUv2, vK. */
  look: string;
}

/** A stuff of the mine, not yet in any light. */
function stuff({ key, pars = '', look }: Look): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0 });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute vec4 aK; varying vec4 vK; varying vec3 vO; varying vec3 vOn;',
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvK = aK; vO = position; vOn = normal;',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec4 vK; varying vec3 vO; varying vec3 vOn; float mRough; float mMetal; float mHigh; float mPx; ${NOISE}
        /** How much of a pattern this fine (times a metre) can still be seen here. */
        float seen(float f){ return smoothstep(0.55, 0.16, f * mPx); }
        ${pars}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>\n mRough = 0.95; mMetal = 0.0; mHigh = 0.0; float mFar = length(vViewPosition); mPx = max(length(dFdx(vO)), length(dFdy(vO)));\n{ ${look} }`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor = clamp(mRough, 0.05, 1.0);',
      )
      .replace(
        '#include <metalnessmap_fragment>',
        '#include <metalnessmap_fragment>\nmetalnessFactor = mMetal;',
      )
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\nnormal = bumped(normal, -vViewPosition, mHigh * smoothstep(40.0, 6.0, mFar));',
      );
  };
  mat.customProgramCacheKey = () => `old-mine-${key}`;
  return mat;
}

/** Puts any stuff in the mine's own light and dust. */
export function inside<M extends THREE.Material>(mat: M): M {
  if (mat.userData.inMine) return mat;
  mat.userData.inMine = true;
  const [paint, key] = [mat.onBeforeCompile, mat.customProgramCacheKey()];
  const lit = mat instanceof THREE.MeshStandardMaterial;
  mat.onBeforeCompile = (s, r) => {
    paint.call(mat, s, r);
    Object.assign(s.uniforms, MINE_AIR);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMineW;')
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        { vec4 q = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          q = instanceMatrix * q;
        #endif
        vMineW = (modelMatrix * q).xyz; }`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vMineW; ${s.fragmentShader.includes('float cHash') ? '' : NOISE}`,
      )
      // After the noise, wherever the stuff itself brought it in.
      .replace('void main() {', `${AIR_GLSL}\nvoid main() {`)
      .replace('#include <lights_fragment_begin>', LAMPS_ONLY)
      .replace(
        '#include <tonemapping_fragment>',
        'gl_FragColor.rgb = dusty(gl_FragColor.rgb, vMineW);\n#include <tonemapping_fragment>',
      )
      .replace('#include <fog_fragment>', '');
    if (lit)
      s.fragmentShader = s.fragmentShader.replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        #ifdef USE_ENVMAP
          reflectedLight.indirectSpecular *= 0.14;
        #endif
        reflectedLight.indirectDiffuse *= 0.03;
        if (uDay.r > 0.0) {
          // What of the sky a spot sees through the mouth.
          vec3 own = (uIn * vec4(vMineW, 1.0)).xyz; vec3 to = vec3(0.0, 1.5, 0.6) - own; float d2 = dot(to, to);
          vec3 wn = normalize((vec4(normal, 0.0) * viewMatrix).xyz); vec3 on = normalize(mat3(uIn) * wn);
          float see = max(dot(on, to) / sqrt(d2), 0.0) * 0.9 + 0.1;
          reflectedLight.indirectDiffuse += uDay * diffuseColor.rgb * see * 5.0 / (d2 + 6.0) * step(own.z, 1.0);
        }`,
      );
  };
  mat.customProgramCacheKey = () => `${key}|in-mine`;
  return mat;
}

/**
 * Rock. aK: x, how much of it is trodden floor; y, how shut in it lies (0 open, 1 deep in a corner);
 * z, 1 on the pit's own wall outside, where it takes the pit's colours.
 */
export const stone = () =>
  stuff({
    key: 'stone',
    look: `
      vec3 p = vO; float broad = cFbm(p * 0.33 + 3.0); float mid = cFbm(p * 1.25 + 9.0); float fine = mix(0.5, cFbm(p * 6.0), seen(9.0));
      float close = seen(26.0); float grit = mix(0.5, cNoise(p * 38.0), seen(38.0));
      // Grey-brown rock, with the ochre and sulphur yellow the ore leaves where water ran.
      vec3 col = mix(vec3(0.082, 0.062, 0.050), vec3(0.265, 0.205, 0.155), smoothstep(0.28, 0.72, mid * 0.6 + broad * 0.4));
      float seam = abs(cFbm(vec3(p.x * 0.5 + p.y * 0.8, p.y * 0.7 - p.x * 0.3, p.z * 0.28) + 20.0) - 0.5);
      float vein = smoothstep(0.05, 0.0, seam) * smoothstep(0.35, 0.6, broad);
      col = mix(col, vec3(0.36, 0.185, 0.070) * (0.6 + 0.8 * fine), 0.75 * smoothstep(0.09, 0.02, seam) * smoothstep(0.3, 0.6, mid));
      col = mix(col, vec3(0.50, 0.36, 0.15) * (0.6 + 0.7 * fine), 0.6 * vein * smoothstep(0.45, 0.7, fine));
      // Long stains down the walls.
      float run = cNoise(vec3(p.x * 2.6, p.y * 0.22, p.z * 2.6)); col = mix(col, col * vec3(0.55, 0.47, 0.42), smoothstep(0.55, 0.8, run) * (1.0 - vK.x));
      // The marks of the pick: short strokes, each patch of them its own way.
      vec3 cq = p * 1.6 + 0.7 * mid; vec3 c = floor(cq); vec3 ce = abs(fract(cq) - 0.5); float inCell = smoothstep(0.5, 0.36, max(ce.x, max(ce.y, ce.z))); float a = cHash(c) * 3.1; vec2 q = vec2(p.y, p.x + p.z); q = mat2(cos(a), -sin(a), sin(a), cos(a)) * q;
      float pick = smoothstep(0.5, 0.95, cNoise(vec3(q.x * 26.0, q.y * 3.4, cHash(c + 5.0) * 20.0))) * close * inCell * (1.0 - vK.x);
      col = mix(col, col * 1.55 + 0.012, 0.55 * pick);
      mHigh = 0.10 * mid + 0.035 * fine - 0.006 * pick + 0.003 * grit;
      col *= 0.78 + 0.44 * grit;
      // The floor: trodden mud and crumbs of ore, wet where it lies lowest.
      float mud = clamp(vK.x, 0.0, 1.0);
      vec3 floorC = mix(vec3(0.070, 0.050, 0.037), vec3(0.200, 0.140, 0.095), smoothstep(0.3, 0.75, mid * 0.5 + fine * 0.5));
      float crumb = smoothstep(0.55, 0.85, cNoise(p * 15.0)) * seen(15.0); floorC = mix(floorC, vec3(0.29, 0.22, 0.16), 0.55 * crumb);
      col = mix(col, floorC * (0.75 + 0.5 * grit), mud); mHigh = mix(mHigh, 0.03 * fine + 0.004 * crumb + 0.002 * grit, mud);
      float wet = mud * vK.w * smoothstep(0.54, 0.62, cFbm(vec3(p.xz * 0.55, 2.0)) + 0.12 * (0.5 - fine));
      col *= 1.0 - 0.62 * wet; mHigh *= 1.0 - 0.97 * wet; mRough = mix(0.96, 0.07, wet); mRough = mix(mRough, 0.6, 0.5 * smoothstep(0.55, 0.8, run) * (1.0 - mud));
      // Outside it is the pit's own wall: long beds of red and pale stone under dust.
      if (vK.z > 0.0) {
        // What was tipped out here has dried pale and grey.
        col = mix(col, vec3(0.30, 0.225, 0.165) * (0.55 + 0.6 * fine + 0.3 * grit), 0.75 * mud);
        float bed = p.y + 1.4 * (broad - 0.5) + 0.05 * p.x; float v = 0.5 * cNoise(vec3(bed * 0.35, 3.0, 1.0)) + 0.3 * cNoise(vec3(bed * 1.5, 11.0, broad)) + 0.2 * cNoise(vec3(bed * 5.0, p.x * 0.3, 2.0));
        vec3 wall = mix(vec3(0.27, 0.112, 0.058), vec3(0.57, 0.33, 0.185), smoothstep(0.3, 0.68, v));
        wall = mix(wall, vec3(0.66, 0.43, 0.26), 0.6 * smoothstep(0.62, 0.8, v)) * (0.7 + 0.35 * mid + 0.25 * grit);
        vec3 sand = vec3(0.44, 0.225, 0.115) * (0.78 + 0.3 * mid + 0.14 * grit);
        wall = mix(wall, sand, clamp(mud + smoothstep(0.62, 0.9, vOn.y), 0.0, 1.0));
        col = mix(col, wall, vK.z);
      }
      col *= 1.0 - 0.72 * vK.y; diffuseColor.rgb = col;`,
  });

/** Old timber. uv: round it (0..1) and along it (m). aK: x its own tone, y how shut in, z sawn, w sun. */
export const timber = () =>
  stuff({
    key: 'timber',
    pars: 'varying vec2 vRun;',
    look: `
      vec2 g = vRun; float id = vK.x * 37.0; float close = seen(60.0);
      float wave = cNoise(vec3(g.x * 5.0, g.y * 1.1, id)) - 0.5;
      float grain = mix(0.5, cNoise(vec3((g.x + 0.05 * wave) * 60.0, g.y * 1.6, id)), seen(45.0)); float fibre = mix(0.5, cNoise(vec3(g.x * 210.0, g.y * 5.0, id + 3.0)), close);
      float split = smoothstep(0.045, 0.0, abs(cNoise(vec3(g.x * 13.0 + 0.8 * wave, g.y * 0.55, id + 8.0)) - 0.5)) * smoothstep(0.35, 0.6, cNoise(vec3(g.x * 3.0, g.y * 1.3, id + 1.0)));
      vec3 col = mix(vec3(0.105, 0.075, 0.053), vec3(0.330, 0.258, 0.190), smoothstep(0.2, 0.85, grain * 0.7 + fibre * 0.3));
      col = mix(col, col * vec3(1.15, 0.92, 0.72), vK.x) * (0.65 + 0.6 * vK.x);
      float knot = smoothstep(0.80, 0.86, cNoise(vec3(g.x * 9.0, g.y * 2.6, id + 14.0))); col = mix(col, vec3(0.055, 0.035, 0.024), 0.7 * knot);
      // Dust lies on top of it, damp blackens its foot.
      col = mix(col, vec3(0.29, 0.215, 0.150), 0.55 * smoothstep(0.55, 0.95, vOn.y));
      col *= 1.0 - 0.85 * split; mHigh = 0.005 * grain + 0.0016 * fibre - 0.007 * split * seen(20.0) - 0.004 * knot;
      mRough = 0.9; diffuseColor.rgb = col * (1.0 - 0.7 * vK.y);`,
  });

/** Iron. aK: x how much it is rubbed bright (a rail's head, a rim, a wheel), y shut in, z its tone. */
export const iron = () =>
  stuff({
    key: 'iron',
    look: `
      vec3 p = vO; float id = vK.z * 9.0; float broad = cFbm(p * 2.2 + id); float mid = cFbm(p * 8.0 + id); 
      float grit = mix(0.5, cNoise(p * 95.0), seen(95.0)); float pit = mix(0.5, cNoise(p * 34.0 + 4.0), seen(34.0));
      vec3 dark = vec3(0.058, 0.040, 0.032); vec3 rust = mix(vec3(0.125, 0.047, 0.022), vec3(0.365, 0.150, 0.058), smoothstep(0.3, 0.75, mid)); vec3 orange = vec3(0.47, 0.225, 0.085);
      vec3 col = mix(dark, rust, smoothstep(0.30, 0.52, broad)); col = mix(col, orange, 0.65 * smoothstep(0.60, 0.78, mid * 0.6 + broad * 0.4) );
      float drip = cNoise(vec3(p.x * 11.0, p.y * 1.3, p.z * 11.0)); col = mix(col, vec3(0.30, 0.115, 0.045), 0.5 * smoothstep(0.58, 0.8, drip) * (1.0 - abs(vOn.y)));
      col *= 0.7 + 0.6 * grit; mMetal = 0.35 * smoothstep(0.5, 0.3, broad); mRough = 0.82 - 0.2 * mMetal;
      mHigh = 0.0035 * mid + 0.0014 * pit + 0.0006 * grit;
      float bright = clamp(vK.x * 1.25 - 0.75 * smoothstep(0.45, 0.75, mid) * (1.0 - vK.x * 0.6), 0.0, 1.0);
      col = mix(col, vec3(0.56, 0.50, 0.44) * (0.75 + 0.35 * pit), bright); mMetal = mix(mMetal, 0.95, bright); mRough = mix(mRough, 0.30 + 0.12 * pit, bright);
      // Dust settles on what lies level and nobody touches.
      col = mix(col, vec3(0.25, 0.18, 0.125), 0.6 * smoothstep(0.75, 1.0, vOn.y) * (1.0 - bright) * smoothstep(0.3, 0.6, broad)); 
      diffuseColor.rgb = col * (1.0 - 0.7 * vK.y);`,
  });

/** Timber reads how its grain runs from its uv. */
export function withRun(m: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
  const [paint, key] = [m.onBeforeCompile, m.customProgramCacheKey()];
  m.onBeforeCompile = (s, r) => {
    paint.call(m, s, r);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vRun;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRun = uv;');
  };
  m.customProgramCacheKey = () => `${key}-run`;
  return m;
}

/** Dust in front of the eye: specks in a box that goes where the eye goes, seen only in the light. */
export function motes(n = 1400, box = 9): THREE.Points {
  const seed = new Float32Array(n * 3).map((_, i) => {
    const v = Math.sin(i * 78.233 + 1.3) * 43758.5453;
    return v - Math.floor(v);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(seed, 3));
  const m = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      uniforms: { ...MINE_AIR },
      vertexShader: `${TALL} uniform vec3 uLampP[${NEAREST}]; uniform vec3 uLampC[${NEAREST}]; uniform vec3 uHeadP; uniform vec3 uHeadD; uniform vec3 uHeadC; uniform float uMineT; varying vec3 vC;
        void main(){ float B = ${box.toFixed(1)}; vec3 s = position; vec3 drift = vec3(sin(uMineT * 0.13 + s.y * 40.0) * 0.3, -uMineT * (0.02 + 0.05 * s.x), uMineT * 0.05 + 0.2 * sin(uMineT * 0.2 + s.x * 30.0));
          vec3 p = mod(s * B + drift - cameraPosition, B) - 0.5 * B + cameraPosition;
          vC = vec3(0.0); for (int i = 0; i < ${NEAREST}; i++) { vec3 d = uLampP[i] - p; vC += uLampC[i] / (dot(d, d) + 0.15); }
          vec3 v = p - uHeadP; float d2 = dot(v, v); vC += uHeadC * smoothstep(0.86, 0.98, dot(v, uHeadD) / sqrt(max(d2, 1e-4))) / (d2 + 0.4);
          vC *= 0.035 * (0.3 + s.z); vec4 e = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * e; vC *= smoothstep(0.35, 1.2, -e.z) * smoothstep(0.5 * B, 0.3 * B, -e.z);
          gl_PointSize = clamp(0.0052 * (0.4 + s.z * s.z) * projectionMatrix[1][1] * 0.5 / max(-e.z, 0.4), 0.0008, 0.0045) * uTall; }`,
      fragmentShader: `varying vec3 vC; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(min(vC, vec3(0.8)) * smoothstep(1.0, 0.1, d), 1.0); }`,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 8;
  return trueSize(m);
}
