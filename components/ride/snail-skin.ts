/**
 * What the space snail is made of (docs/specs/drive-snail.md): its wet honey skin, which bends in
 * the shader so the phone's processor never touches it, its polished copper shell, and its fire.
 */

import * as THREE from 'three';
import { NOISE } from '@/components/space/hull-skin';
import { inAir } from '@/components/space/mars-air';
import { DOOR, NAPE, STATIONS } from '@/lib/art/snail';

export interface FlexUniforms {
  uT: { value: number };
  uTuck: { value: number };
  uLook: { value: number };
  uBend: { value: number };
  uSand: { value: THREE.Vector4 };
}
export const flexUniforms = (): FlexUniforms => ({
  uT: { value: 0 },
  uTuck: { value: 0 },
  uLook: { value: 0 },
  uBend: { value: 0 },
  uSand: { value: new THREE.Vector4() },
});

const f = (n: number) => n.toFixed(4);
/** The same sums as `flexed` in lib/art/snail.ts. */
const FLEX_GLSL = /* glsl */ `
  uniform float uT, uTuck, uLook, uBend; uniform vec4 uSand;
  float sandUnder(float z){
    float u = clamp((z - ${f(STATIONS[0])}) / 2.0, 0.0, 3.0);
    return u < 1.0 ? mix(uSand.x, uSand.y, u) : u < 2.0 ? mix(uSand.y, uSand.z, u - 1.0) : mix(uSand.z, uSand.w, u - 2.0);
  }
  vec3 flexed(vec3 p){
    vec3 door = vec3(0.0, ${f(DOOR[1])}, ${f(DOOR[2])});
    float calm = 1.0 - uTuck; float high = smoothstep(1.2, 4.6, p.y);
    float a = uLook * smoothstep(1.4, 2.4, p.y) * smoothstep(0.5, 2.0, p.z) * calm;
    vec2 d = vec2(p.x, p.z - ${f(NAPE)});
    vec3 q = vec3(d.x * cos(a) + d.y * sin(a), p.y, ${f(NAPE)} + d.y * cos(a) - d.x * sin(a));
    q.y += 0.06 * sin(uT * 1.5 + 0.4) * high * calm; q.z += 0.05 * sin(uT * 1.5) * high * calm;
    float low = clamp(1.0 - p.y / 0.5, 0.0, 1.0);
    q.y += (sandUnder(p.z) + 0.035 * sin(p.z * 4.0 - uT * 5.0) * low) * calm;
    q.x += 0.5 * uBend * p.z * p.z * calm;
    float far = min(1.0, distance(p, door) / 4.4);
    float k = 1.0 - smoothstep(0.18 * (1.0 - far), 1.0, uTuck);
    float plump = 1.0 + 0.18 * sin(3.14159265 * uTuck);
    return vec3(q.x * min(1.0, k * 1.3), door.y + (q.y - door.y) * k * plump, door.z + (q.z - door.z) * k - 0.35 * uTuck);
  }`;
const FLEX_NORMAL = /* glsl */ `
  vec3 fT = normalize(abs(normal.y) < 0.9 ? cross(normal, vec3(0.0, 1.0, 0.0)) : cross(normal, vec3(1.0, 0.0, 0.0)));
  vec3 fB = cross(normal, fT);
  vec3 fP = flexed(position);
  vec3 fN = cross(flexed(position + fT * 0.03) - fP, flexed(position + fB * 0.03) - fP);
  vec3 objectNormal = dot(fN, fN) > 1e-14 ? normalize(fN) : normal;`;

/** The line of the mouth at `x`, turned well down at both ends; the body is shaped to it too. */
export const FROWN = { y: 2.63, drop: 1.32, half: 0.56 } as const;

/** Wet snail skin: small raised cells, cream below, honey above. */
export function bodySkin(
  env: THREE.Texture | null,
  flex: FlexUniforms,
): THREE.MeshPhysicalMaterial {
  const mat = new THREE.MeshPhysicalMaterial({
    roughness: 0.42,
    metalness: 0,
    envMap: env,
    envMapIntensity: 0.35,
    clearcoat: 0.55,
    clearcoatRoughness: 0.18,
  });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, flex);
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vRest; varying float vUp;\n${FLEX_GLSL}`,
      )
      .replace('#include <beginnormal_vertex>', FLEX_NORMAL)
      .replace(
        '#include <begin_vertex>',
        'vec3 transformed = fP; vRest = position; vUp = normal.y;',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vRest; varying float vUp; float bHigh;\n${NOISE}
        // How near a point is to the edge between two cells of the skin.
        float cellEdge(vec3 p){ vec3 i = floor(p); vec3 f = fract(p); float a = 9.0; float b = 9.0;
          for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
            vec3 g = vec3(x, y, z); vec3 o = vec3(cHash(i + g), cHash(i + g + 17.3), cHash(i + g + 41.7));
            float d = length(g + o - f); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
          return b - a; }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 cp = vRest * vec3(10.5, 10.5, 7.5);
        float close = 1.0 - smoothstep(0.12, 0.5, length(fwidth(cp)));
        // From far off the cells are too small to see, so they are not worked out.
        float groove = close > 0.0 ? (1.0 - smoothstep(0.0, 0.34, cellEdge(cp + 0.35 * cNoise(vRest * 3.0)))) * close : 0.0;
        float back = smoothstep(-0.35, 0.8, vUp) * 0.65 + 0.35 * smoothstep(0.5, 2.4, vRest.y);
        float broad = cFbm(vRest * 1.1);
        vec3 cream = vec3(0.92, 0.50, 0.21); vec3 honey = vec3(0.56, 0.21, 0.065); vec3 deep = vec3(0.13, 0.045, 0.022);
        vec3 c = mix(cream, honey, clamp(back * 0.9 + (broad - 0.5) * 0.9, 0.0, 1.0));
        c = mix(c, deep, 0.5 * groove * (0.3 + 0.7 * back));
        c = mix(c, deep, 0.5 * smoothstep(0.62, 0.72, cNoise(vRest * 2.3)) * back);
        float mx = vRest.x; float line = ${f(FROWN.y)} - ${f(FROWN.drop)} * mx * mx;
        float off = abs(vRest.y - line) / sqrt(1.0 + pow(2.0 * ${f(FROWN.drop)} * mx, 2.0));
        float mouth = smoothstep(0.075, 0.03, off) * smoothstep(${f(FROWN.half)}, ${f(FROWN.half - 0.06)}, abs(mx)) * step(3.0, vRest.z);
        c = mix(c, vec3(0.05, 0.015, 0.01), 0.92 * mouth);
        diffuseColor.rgb = c; bHigh = (1.0 - groove) * 0.02 * close - mouth * 0.03;`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\nnormal = bumped(normal, -vViewPosition, bHigh);',
      )
      // Light goes a little way into it, so its shady side stays warm.
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(0.16, 0.085, 0.04);',
      );
  };
  mat.customProgramCacheKey = () => 'snail-body';
  return inAir(mat, { ownSand: true });
}

/** The body's shadow bends as it does. */
export function bodyShade(flex: FlexUniforms): THREE.MeshDepthMaterial {
  const mat = new THREE.MeshDepthMaterial();
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, flex);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${FLEX_GLSL}`)
      .replace('#include <begin_vertex>', 'vec3 transformed = flexed(position);');
  };
  mat.customProgramCacheKey = () => 'snail-shade';
  return mat;
}

/**
 * Copper plates with dark seams and rivets, brighter where they rub, polished more than the lizard's.
 * `heat` (0 to 1) makes the seams glow. Pieces carry `aPlate` and `aSeed`, as forge() gives them.
 */
export function shellSkin(
  env: THREE.Texture | null,
  heat: { value: number },
): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.9,
    roughness: 0.34,
    envMap: env,
    envMapIntensity: 1.35,
    side: THREE.DoubleSide,
  });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uHeat = heat;
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute vec2 aPlate; attribute float aSeed; varying vec3 vOwn; varying vec2 vPlate;',
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvOwn = position + aSeed * 3.1; vPlate = aPlate;',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vOwn; varying vec2 vPlate; uniform float uHeat; float lRough; float lHigh; float lSeam;\n${NOISE}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec2 pw = fwidth(vPlate); float px = max(pw.x, pw.y); float near = 1.0 - smoothstep(0.1, 0.4, px);
        vec2 fr = fract(vPlate); vec2 pe = min(fr, 1.0 - fr);
        lSeam = max(1.0 - smoothstep(0.012, 0.03 + px, pe.x), 1.0 - smoothstep(0.01, 0.05 + px, 1.0 - fr.y)) * near;
        vec2 rv = vec2(fract(vPlate.x * 3.0) - 0.5, (fr.y - 0.16) * 3.2);
        float rivet = (1.0 - smoothstep(0.09, 0.15, length(rv))) * near * (1.0 - smoothstep(0.03, 0.07, px));
        float tone = cHash(vec3(floor(vPlate), 3.0));
        float broad = cFbm(vOwn * 1.3); float fine = cFbm(vOwn * 7.0);
        vec3 base = diffuseColor.rgb * mix(1.0, 0.72 + 0.5 * tone, near) * (0.8 + 0.4 * broad);
        base *= 1.0 - 0.4 * smoothstep(0.5, 0.8, fine);
        float worn = smoothstep(0.2, 0.0, fr.y) * smoothstep(0.35, 0.6, fine) * near;
        base = mix(base, vec3(1.0, 0.66, 0.36), worn * 0.75 + rivet * 0.6);
        diffuseColor.rgb = base * (1.0 - 0.8 * lSeam);
        lRough = clamp(0.24 + 0.2 * tone + 0.25 * fine - 0.1 * worn, 0.18, 0.8);
        lHigh = (fine * 0.008 + rivet * 0.014 - lSeam * 0.02) * near;`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor = lRough;',
      )
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\nnormal = bumped(normal, -vViewPosition, lHigh);',
      )
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uHeat * vec3(1.0, 0.26, 0.04) * (0.08 + 1.6 * lSeam);',
      );
  };
  mat.customProgramCacheKey = () => 'snail-shell';
  return inAir(mat, { ownSand: true });
}

const FIRE_NOISE = /* glsl */ `
  float h2(vec2 p){ p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  float n2(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
  float fbm2(vec2 p){ return n2(p) * 0.53 + n2(p * 2.1 + 3.0) * 0.3 + n2(p * 4.3 + 7.0) * 0.17; }`;

/** How long and how high the comet's tail is (m), how much of it lies ahead of the shell, and how
 * wide its crown is. */
const CARD = { long: 26, half: 4, ahead: 5.4, crown: 4.6 };
/** Laid half over and half added, so fire keeps its colour on bright sand. */
const FIRE_BLEND = {
  transparent: true,
  depthWrite: false,
  side: THREE.DoubleSide,
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneMinusSrcAlphaFactor,
} as const;
const FIRE_VIEW = /* glsl */ `varying vec2 vP; varying float vSide;
  void main(){
    vec3 hub = modelMatrix[3].xyz; vec3 back = normalize(mat3(modelMatrix) * vec3(0.0, 0.0, -1.0));
    vec3 see = normalize(cameraPosition - hub);
    vSide = sqrt(max(0.0, 1.0 - pow(dot(see, back), 2.0)));`;
const FIRE_COLOUR = /* glsl */ `
    vec3 col = mix(vec3(0.62, 0.08, 0.01), vec3(1.0, 0.36, 0.05), smoothstep(0.1, 0.55, q));
    col = mix(col, vec3(1.0, 0.76, 0.32), smoothstep(0.55, 1.15, q));
    gl_FragColor = vec4(col * min(q, 1.4), 0.75 * smoothstep(0.0, 0.8, q));`;

/**
 * The comet's fire. From the side, a tail: a card along the line of flight, turned to face you by the
 * shader. From straight behind, where a rider sees it, the tail thins out so nothing hides the way
 * ahead, and a crown of flames stands round the shell instead.
 */
export function cometFire() {
  const uniforms = { uT: { value: 0 }, uK: { value: 0 } };
  const card = (vertexShader: string, fragmentShader: string) => {
    const mat = new THREE.ShaderMaterial({
      ...FIRE_BLEND,
      uniforms,
      vertexShader: `${FIRE_VIEW}${vertexShader}}`,
      fragmentShader: `precision highp float; varying vec2 vP; varying float vSide; uniform float uT, uK;
        ${FIRE_NOISE}\nvoid main(){${fragmentShader}${FIRE_COLOUR}}`,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 4;
    return mesh;
  };
  const tail = card(
    /* glsl */ `
    vec3 up = normalize(cross(see, back) + vec3(0.0, 1e-4, 0.0));
    vP = vec2(uv.x * ${f(CARD.long)} - ${f(CARD.ahead)}, position.y * ${f(CARD.half * 2)});
    gl_Position = projectionMatrix * viewMatrix * vec4(hub + back * vP.x + up * vP.y - see * 0.5, 1.0);`,
    /* glsl */ `
    float back = max(0.0, vP.x); float r = vP.x < 0.0 ? length(vP) : abs(vP.y);
    float w = 2.35 * exp(-back * 0.05) + 0.15 * sin(back * 0.8 - uT * 16.0) * smoothstep(0.0, 3.0, back);
    float curl = fbm2(vec2(back * 0.28 - uT * 4.0, vP.y * 0.6));
    float torn = fbm2(vec2(back * 0.35 - uT * 7.0, vP.y * 1.15 + 3.0 * curl));
    float streak = fbm2(vec2(back * 0.1 - uT * 5.0, vP.y * 3.2));
    float body = smoothstep(1.2, 0.2, r / w + (0.55 - torn) * (0.4 + back * 0.06)) * (0.35 + 1.1 * streak);
    float q = body * exp(-back * 0.075) * smoothstep(20.0, 11.0, back) * smoothstep(-3.4, -1.6, vP.x) * 1.8;
    q *= uK * smoothstep(0.35, 0.8, vSide);`,
  );
  const crown = card(
    /* glsl */ `
    vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), see)); vec3 up = cross(see, right);
    vP = position.xy * ${f(CARD.crown * 2)};
    gl_Position = projectionMatrix * viewMatrix * vec4(hub + right * vP.x + up * vP.y, 1.0);`,
    /* glsl */ `
    // Rounder than the shell is wide; its tongues run outward and lean upward.
    float r = length(vP * vec2(1.25, 1.0)); vec2 way = normalize(vP + vec2(0.0, 1e-4));
    float tongue = fbm2(way * 3.2 + vec2(0.0, r * 0.7 - uT * 6.0));
    float fine = fbm2(way * 7.0 + vec2(r * 0.9 - uT * 9.0, 3.0));
    float reach = 1.75 + 2.3 * tongue * tongue * (1.0 + 0.5 * way.y);
    float q = smoothstep(reach + 0.55, reach - 0.5, r) * smoothstep(0.8, 1.6, r) * (0.45 + 1.1 * fine);
    q *= uK * 1.25 * smoothstep(0.85, 0.4, vSide);`,
  );
  const group = new THREE.Group();
  group.name = 'comet';
  group.add(tail, crown);
  group.visible = false;
  return {
    group,
    set(t: number, heat: number) {
      uniforms.uT.value = t % 600;
      uniforms.uK.value = heat;
      group.visible = heat > 0.02;
    },
    dispose() {
      for (const m of [tail, crown]) {
        m.geometry.dispose();
        m.material.dispose();
      }
    },
  };
}

/** The amber it leaves behind: `aAge` 0 is fresh, 1 is gone; `aHot` is where the shell rolled. */
export function trailSkin(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    ...FIRE_BLEND,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    vertexShader: /* glsl */ `attribute float aAge; attribute float aHot; varying vec2 vP; varying float vAge; varying float vHot;
      void main(){ vP = uv; vAge = aAge; vHot = aHot; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `precision highp float;
      varying vec2 vP; varying float vAge; varying float vHot;
      ${FIRE_NOISE}
      void main(){
        float e = abs(vP.x); float ripple = fbm2(vec2(vP.x * 2.2, vP.y * 1.4));
        float rim = 0.84 + 0.1 * n2(vec2(vP.y * 1.3, 2.0));
        float body = smoothstep(rim, rim - 0.12, e); float edge = exp(-pow((e - rim + 0.06) / 0.05, 2.0));
        float left = pow(clamp(1.0 - vAge, 0.0, 1.0), 1.5);
        vec3 slime = mix(vec3(0.42, 0.13, 0.03), vec3(1.0, 0.56, 0.18), smoothstep(0.25, 0.75, ripple));
        vec3 scorch = mix(vec3(0.5, 0.05, 0.01), vec3(1.0, 0.4, 0.07), smoothstep(0.3, 0.7, ripple));
        vec3 col = mix(slime, scorch, vHot) * body + vec3(1.0, 0.68, 0.3) * edge * 0.8 * (1.0 - vHot);
        float a = clamp(body * mix(0.5, 0.7 * smoothstep(0.3, 0.6, ripple), vHot) + edge * 0.5, 0.0, 1.0);
        gl_FragColor = vec4(col * a, a * 0.8) * left;
        if (gl_FragColor.a < 0.004) discard;
      }`,
  });
}
